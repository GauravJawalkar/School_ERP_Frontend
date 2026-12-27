"use client";

import React from "react";
import { Printer, Loader2, Receipt } from "lucide-react";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { usePayslip } from "../../hooks/usePayroll";

interface PayslipPrintDrawerProps {
    payslipId?: number;
    onClose: () => void;
}

export default function PayslipPrintDrawer({ payslipId, onClose }: PayslipPrintDrawerProps) {
    const { data: slip, isLoading } = usePayslip(payslipId);

    return (
        <SlideOverDrawer
            isOpen={Boolean(payslipId)}
            onClose={onClose}
            title="Salary Payslip"
            subtitle={slip?.payslipNo}
            icon={<Receipt size={15} />}
            size="xl"
            isPrintFriendly
            headerActions={
                <button
                    type="button"
                    disabled={!slip}
                    onClick={() => window.print()}
                    className="h-8 px-3 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                    <Printer size={13} /> Print Payslip
                </button>
            }
        >
            {isLoading || !slip ? (
                <div className="py-12 flex justify-center">
                    <Loader2 size={20} className="animate-spin text-black/40" />
                </div>
            ) : (
                <div className="space-y-6 text-xs text-black">
                    <div className="flex items-start justify-between border-b border-black/20 pb-4">
                        <div>
                            <h1 className="text-lg font-bold">{slip.schoolName}</h1>
                            <p className="text-black/60">{slip.schoolAddress}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-black/45">
                                Salary Slip — {slip.month}
                            </p>
                            <p className="font-bold tabular-nums mt-0.5">{slip.payslipNo}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-neutral-50 border border-light-border rounded-xl p-4">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">Employee</span>
                            <span className="font-bold">{slip.staffName}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">Code</span>
                            <span className="tabular-nums font-semibold">{slip.employeeCode}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">Designation</span>
                            <span className="font-medium">{slip.designation}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">Status</span>
                            <span className="font-bold">{slip.status}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">Payment Mode</span>
                            <span>{slip.paymentMode?.replace(/_/g, " ") || "—"}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">Reference</span>
                            <span className="tabular-nums">{slip.paymentReference || "—"}</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="border border-light-border rounded-xl p-4 space-y-2 tabular-nums">
                            <p className="font-bold uppercase text-[10px] tracking-wider text-black/45">Earnings</p>
                            <div className="flex justify-between"><span>Basic Salary</span><span>₹{Number(slip.basicSalary).toLocaleString("en-IN")}</span></div>
                            <div className="flex justify-between"><span>HRA</span><span>₹{Number(slip.hra).toLocaleString("en-IN")}</span></div>
                            <div className="flex justify-between"><span>DA</span><span>₹{Number(slip.da).toLocaleString("en-IN")}</span></div>
                            <div className="flex justify-between"><span>Other Allowances</span><span>₹{Number(slip.otherAllowances).toLocaleString("en-IN")}</span></div>
                            <div className="flex justify-between font-bold border-t border-light-border pt-2">
                                <span>Gross Salary</span>
                                <span>₹{Number(slip.grossSalary).toLocaleString("en-IN")}</span>
                            </div>
                        </div>
                        <div className="border border-light-border rounded-xl p-4 space-y-2 tabular-nums">
                            <p className="font-bold uppercase text-[10px] tracking-wider text-black/45">Deductions</p>
                            <div className="flex justify-between"><span>PF</span><span>₹{Number(slip.pfDeduction).toLocaleString("en-IN")}</span></div>
                            <div className="flex justify-between"><span>Tax / TDS</span><span>₹{Number(slip.taxDeduction).toLocaleString("en-IN")}</span></div>
                            <div className="flex justify-between"><span>Other Deductions</span><span>₹{Number(slip.otherDeductions).toLocaleString("en-IN")}</span></div>
                            <div className="flex justify-between font-bold border-t border-light-border pt-2 mt-6">
                                <span>Total Deductions</span>
                                <span>₹{Number(slip.totalDeductions).toLocaleString("en-IN")}</span>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 rounded-xl bg-black text-white flex items-center justify-between text-sm font-bold tabular-nums">
                        <span>Net Payable Salary</span>
                        <span>₹{Number(slip.netSalary).toLocaleString("en-IN")}</span>
                    </div>
                </div>
            )}
        </SlideOverDrawer>
    );
}
