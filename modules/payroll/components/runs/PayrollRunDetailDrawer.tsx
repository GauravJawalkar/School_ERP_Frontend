"use client";

import React, { useState } from "react";
import { Loader2, CalendarCheck, Printer, CheckCircle2, Download } from "lucide-react";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { DataTableStatusBadge } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";
import { usePermission } from "@/hooks/usePermission";
import { payrollService } from "../../api/payroll.service";
import { usePayrollMutations, usePayrollRunDetails } from "../../hooks/usePayroll";
import type { PayrollPaymentMode, PayslipRow } from "../../types/payroll.types";
import { Select } from "@/shared_components/Commons/Select";

interface PayrollRunDetailDrawerProps {
    runId?: number;
    onClose: () => void;
    onPrintPayslip: (payslipId: number) => void;
}

export default function PayrollRunDetailDrawer({
    runId,
    onClose,
    onPrintPayslip
}: PayrollRunDetailDrawerProps) {
    const { can } = usePermission();
    const canProcess = can("staff.salary.process");
    const { data, isLoading } = usePayrollRunDetails(runId);
    const { markPayslipPaid, markRunAllPaid } = usePayrollMutations();
    const [mode, setMode] = useState<PayrollPaymentMode>("BANK_TRANSFER");
    const [reference, setReference] = useState("");
    const [payingSlip, setPayingSlip] = useState<PayslipRow | null>(null);

    const handlePaySingle = async () => {
        if (!payingSlip) return;
        await markPayslipPaid.mutateAsync({
            id: payingSlip.id,
            payload: { paymentMode: mode, paymentReference: reference || null }
        });
        setPayingSlip(null);
        setReference("");
    };

    const handleExport = async () => {
        if (!runId || !data) return;
        const blob = await payrollService.exportRunCsv(runId);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `payroll-${data.run.month}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Payroll CSV exported");
    };

    return (
        <SlideOverDrawer
            isOpen={Boolean(runId)}
            onClose={onClose}
            title={data ? `Payroll Run — ${data.run.month}` : "Payroll Run Details"}
            subtitle={
                data
                    ? `${data.run.staffCount} staff • Net ₹${Number(data.run.totalNet).toLocaleString("en-IN")}`
                    : undefined
            }
            icon={<CalendarCheck size={15} />}
            size="xl"
            headerActions={
                data && (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleExport}
                            className="h-8 px-2.5 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                            <Download size={12} /> CSV
                        </button>
                        {canProcess && data.run.status !== "PAID" && (
                            <button
                                type="button"
                                disabled={markRunAllPaid.isPending}
                                onClick={() => {
                                    if (window.confirm("Mark all pending payslips as PAID via Bank Transfer?")) {
                                        markRunAllPaid.mutate({
                                            runId: data.run.id,
                                            payload: { paymentMode: "BANK_TRANSFER" }
                                        });
                                    }
                                }}
                                className="h-8 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                            >
                                Mark All Paid
                            </button>
                        )}
                    </div>
                )
            }
        >
            {isLoading || !data ? (
                <div className="py-12 flex justify-center">
                    <Loader2 size={20} className="animate-spin text-black/40" />
                </div>
            ) : (
                <div className="space-y-4 text-xs">
                    {payingSlip && (
                        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 space-y-3">
                            <p className="font-bold text-emerald-900">
                                Mark Paid — {payingSlip.staffName} (₹
                                {Number(payingSlip.netSalary).toLocaleString("en-IN")})
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                                <Select
                                    size="sm"
                                    value={mode}
                                    onChange={(val) => setMode(val as PayrollPaymentMode)}
                                    options={[
                                        { value: "BANK_TRANSFER", label: "Bank Transfer" },
                                        { value: "UPI", label: "UPI" },
                                        { value: "CHEQUE", label: "Cheque" },
                                        { value: "CASH", label: "Cash" }
                                    ]}
                                />
                                <input
                                    type="text"
                                    value={reference}
                                    onChange={(e) => setReference(e.target.value)}
                                    placeholder="UTR / Ref (optional)"
                                    className="h-9 px-3 rounded-lg border border-emerald-200 bg-white"
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setPayingSlip(null)}
                                    className="h-8 px-3 rounded-lg border border-light-border bg-white font-semibold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={markPayslipPaid.isPending}
                                    onClick={handlePaySingle}
                                    className="h-8 px-3 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                                >
                                    Confirm Paid
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="border border-light-border rounded-xl overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-neutral-50 border-b border-light-border text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                    <th className="px-3.5 py-2.5 whitespace-nowrap">Staff</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Gross</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Ded.</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Net Pay</th>
                                    <th className="px-3 py-2.5 text-center whitespace-nowrap">Status</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-light-border">
                                {data.payslips.map((slip) => (
                                    <tr key={slip.id}>
                                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                                            <span className="font-bold text-black block">
                                                {slip.staffName}
                                            </span>
                                            <span className="text-[10px] text-black/45 tabular-nums block">
                                                {slip.payslipNo} • {slip.designation}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2.5 text-right tabular-nums">
                                            ₹{Number(slip.grossSalary).toLocaleString("en-IN")}
                                        </td>
                                        <td className="px-3 py-2.5 text-right tabular-nums text-rose-700">
                                            -₹{Number(slip.totalDeductions).toLocaleString("en-IN")}
                                        </td>
                                        <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                                            ₹{Number(slip.netSalary).toLocaleString("en-IN")}
                                        </td>
                                        <td className="px-3 py-2.5 text-center">
                                            <DataTableStatusBadge
                                                status={slip.status}
                                                variant={slip.status === "PAID" ? "active" : "warning"}
                                            />
                                        </td>
                                        <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5">
                                            <button
                                                type="button"
                                                onClick={() => onPrintPayslip(slip.id)}
                                                className="px-2 py-1 rounded border border-light-border hover:bg-neutral-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Printer size={11} /> Slip
                                            </button>
                                            {canProcess && slip.status === "PENDING" && (
                                                <button
                                                    type="button"
                                                    onClick={() => setPayingSlip(slip)}
                                                    className="px-2 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    <CheckCircle2 size={11} /> Pay
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </SlideOverDrawer>
    );
}
