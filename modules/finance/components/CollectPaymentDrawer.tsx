"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, IndianRupee, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { PAYMENT_MODE_OPTIONS } from "../constants/finance.constants";
import { collectPaymentFormSchema, formatFinanceDate, formatINR } from "../lib/finance.utils";
import type { InvoiceRecord, PaymentMode } from "../types/finance.types";
import { useFinanceMutations } from "../hooks/useFinance";

interface CollectPaymentDrawerProps {
    open: boolean;
    invoice: InvoiceRecord | null;
    instituteId?: number;
    onClose: () => void;
    onSuccessReceipt: (receiptNo: string) => void;
}

export default function CollectPaymentDrawer({
    open,
    invoice,
    instituteId,
    onClose,
    onSuccessReceipt
}: CollectPaymentDrawerProps) {
    const { collectPayment } = useFinanceMutations();

    const [paymentMode, setPaymentMode] = useState<PaymentMode>("CASH");
    const [lateFineInput, setLateFineInput] = useState("0");
    const [waiveFine, setWaiveFine] = useState(false);
    const [amountInput, setAmountInput] = useState("");
    const [referenceNo, setReferenceNo] = useState("");
    const [notes, setNotes] = useState("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open || !invoice) return;
        const suggested = Number(invoice.suggestedLateFine || invoice.lateFine || 0);
        const existingFine = Number(invoice.lateFine || 0);
        const baseDue = Math.max(
            0,
            Number(invoice.totalAmount || 0) + suggested - Number(invoice.paidAmount || 0)
        );
        setPaymentMode("CASH");
        setWaiveFine(false);
        setLateFineInput(String(suggested));
        setAmountInput(baseDue.toFixed(2).replace(/\.00$/, ""));
        setReferenceNo("");
        setNotes(
            invoice.overdueDays > 0 && suggested > existingFine
                ? `Auto fine @ ₹${invoice.ratePerDay}/day × ${invoice.overdueDays} overdue day(s)`
                : ""
        );
        setError(null);
    }, [open, invoice]);

    const effectiveFine = useMemo(() => {
        if (waiveFine) return 0;
        const num = Number(lateFineInput);
        return isNaN(num) || num < 0 ? 0 : Math.round(num * 100) / 100;
    }, [lateFineInput, waiveFine]);

    const totalPayable = useMemo(() => {
        if (!invoice) return 0;
        return Math.max(
            0,
            Math.round(
                (Number(invoice.totalAmount || 0) +
                    effectiveFine -
                    Number(invoice.paidAmount || 0)) *
                    100
            ) / 100
        );
    }, [invoice, effectiveFine]);

    const remainingAfterPayment = useMemo(() => {
        const pay = Number(amountInput);
        if (isNaN(pay) || pay < 0) return totalPayable;
        return Math.max(0, Math.round((totalPayable - pay) * 100) / 100);
    }, [amountInput, totalPayable]);

    if (!open || !invoice) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const parsed = collectPaymentFormSchema.safeParse({
            amount: amountInput,
            paymentMode,
            lateFine: effectiveFine,
            referenceNo: referenceNo.trim() || undefined,
            notes: notes.trim() || undefined
        });

        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message || "Please check payment fields");
            return;
        }

        if (parsed.data.amount > totalPayable) {
            setError(
                `Payment cannot exceed the remaining payable balance of ${formatINR(totalPayable)}`
            );
            return;
        }

        try {
            const res = await collectPayment.mutateAsync({
                invoiceId: invoice.id,
                amount: parsed.data.amount,
                paymentMode: parsed.data.paymentMode,
                lateFine: parsed.data.lateFine,
                paymentDetails: parsed.data.referenceNo
                    ? { referenceNo: parsed.data.referenceNo }
                    : null,
                notes: parsed.data.notes || null,
                instituteId
            });

            const receiptNo = res?.data?.transaction?.receiptNo;
            onClose();
            if (receiptNo) {
                onSuccessReceipt(receiptNo);
            }
        } catch {
            // Handled via mutation toast
        }
    };

    const showRefField = paymentMode !== "CASH";

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
            <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-light-border">
                {/* Header */}
                <div className="px-6 py-4 border-b border-light-border flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-bold text-black">Collect Fee Payment</h2>
                        <p className="text-xs text-black/50 tabular-nums mt-0.5">
                            {invoice.invoiceNo} • {invoice.installmentName}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg hover:bg-neutral-100 text-black/50 hover:text-black transition cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
                    {/* Balance Snapshot */}
                    <div className="rounded-xl border border-light-border bg-neutral-50/70 p-4 space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-black/55">Base Invoice Amount</span>
                            <span className="font-semibold text-black tabular-nums">
                                {formatINR(invoice.totalAmount)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-black/55">Already Paid</span>
                            <span className="font-semibold text-emerald-700 tabular-nums">
                                {formatINR(invoice.paidAmount)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-black/55">Due Date</span>
                            <span className="font-medium text-black tabular-nums">
                                {formatFinanceDate(invoice.dueDate)}
                            </span>
                        </div>
                        <div className="border-t border-light-border pt-2 flex justify-between text-sm">
                            <span className="font-bold text-black">Total Payable Now</span>
                            <span className="font-bold text-black tabular-nums">
                                {formatINR(totalPayable)}
                            </span>
                        </div>
                    </div>

                    {/* Late Fine Box */}
                    <div className="rounded-xl border border-light-border p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="text-xs font-bold text-black">Late Fine</p>
                                <p className="text-[11px] text-black/50 tabular-nums mt-0.5">
                                    {invoice.overdueDays > 0
                                        ? `Overdue ${invoice.overdueDays} day(s) @ ${formatINR(invoice.ratePerDay)}/day`
                                        : "Not overdue — default rate " + formatINR(invoice.ratePerDay) + "/day"}
                                </p>
                            </div>
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-black/75 cursor-pointer shrink-0">
                                <input
                                    type="checkbox"
                                    checked={waiveFine}
                                    onChange={(e) => {
                                        const checked = e.target.checked;
                                        setWaiveFine(checked);
                                        if (checked) {
                                            setLateFineInput("0");
                                            const newDue = Math.max(
                                                0,
                                                Number(invoice.totalAmount) -
                                                    Number(invoice.paidAmount)
                                            );
                                            setAmountInput(String(Math.round(newDue * 100) / 100));
                                        } else {
                                            const suggested = Number(invoice.suggestedLateFine || 0);
                                            setLateFineInput(String(suggested));
                                            const newDue = Math.max(
                                                0,
                                                Number(invoice.totalAmount) +
                                                    suggested -
                                                    Number(invoice.paidAmount)
                                            );
                                            setAmountInput(String(Math.round(newDue * 100) / 100));
                                        }
                                    }}
                                    className="rounded border-light-border accent-black"
                                />
                                Waive Fine
                            </label>
                        </div>

                        <div className="relative">
                            <IndianRupee
                                size={13}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
                            />
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                disabled={waiveFine}
                                value={waiveFine ? "0" : lateFineInput}
                                onChange={(e) => setLateFineInput(e.target.value)}
                                className="w-full h-9 pl-8 pr-3 rounded-lg border border-light-border text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10 disabled:bg-neutral-50 disabled:text-black/40"
                            />
                        </div>
                        <p className="text-[10px] text-black/45">
                            Accountants can waive or override the calculated late fine before collecting.
                        </p>
                    </div>

                    {/* Amount Input (Supports Partial & Full) */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-black">
                                Amount to Collect (₹) *
                            </label>
                            <button
                                type="button"
                                onClick={() => setAmountInput(String(totalPayable))}
                                className="text-[11px] font-semibold text-black/70 hover:text-black underline cursor-pointer"
                            >
                                Fill Full ({formatINR(totalPayable)})
                            </button>
                        </div>
                        <div className="relative">
                            <IndianRupee
                                size={14}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
                            />
                            <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={amountInput}
                                onChange={(e) => setAmountInput(e.target.value)}
                                placeholder="Enter partial or full amount"
                                className="w-full h-10 pl-8 pr-3 rounded-lg border border-light-border text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] pt-0.5">
                            {remainingAfterPayment === 0 ? (
                                <>
                                    <CheckCircle2 size={13} className="text-emerald-600" />
                                    <span className="text-emerald-700 font-medium">
                                        Invoice will be marked Paid (fully cleared).
                                    </span>
                                </>
                            ) : (
                                <>
                                    <AlertCircle size={13} className="text-amber-600" />
                                    <span className="text-amber-800 font-medium tabular-nums">
                                        Partial payment — balance remaining: {formatINR(remainingAfterPayment)}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Payment Mode */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-black">Payment Mode *</label>
                        <select
                            value={paymentMode}
                            onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                            className="w-full h-10 px-3 rounded-lg border border-light-border bg-white text-xs text-black focus:outline-none focus:ring-2 focus:ring-black/10"
                        >
                            {PAYMENT_MODE_OPTIONS.map((m) => (
                                <option key={m.value} value={m.value}>
                                    {m.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Reference No */}
                    {showRefField && (
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-black">
                                Transaction / Cheque / UTR Ref
                            </label>
                            <input
                                type="text"
                                value={referenceNo}
                                onChange={(e) => setReferenceNo(e.target.value)}
                                placeholder="Optional reference number"
                                className="w-full h-10 px-3 rounded-lg border border-light-border text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    )}

                    {/* Notes */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-black">Remarks / Notes</label>
                        <textarea
                            rows={2}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Optional remarks for receipt..."
                            className="w-full p-3 rounded-lg border border-light-border text-xs resize-none focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>

                    {error && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                            {error}
                        </div>
                    )}
                </form>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-light-border bg-neutral-50/50 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 transition cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={collectPayment.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                        {collectPayment.isPending && <Loader2 size={13} className="animate-spin" />}
                        Confirm Payment
                    </button>
                </div>
            </div>
        </div>
    );
}
