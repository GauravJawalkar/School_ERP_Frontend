"use client";

import React, { useEffect, useState } from "react";
import { X, AlertTriangle, Loader2 } from "lucide-react";
import { formatINR, refundFormSchema } from "../lib/finance.utils";
import type { FeeTransaction } from "../types/finance.types";
import { useFinanceMutations } from "../hooks/useFinance";

interface RefundPaymentDrawerProps {
    open: boolean;
    transaction: FeeTransaction | null;
    instituteId?: number;
    onClose: () => void;
}

export default function RefundPaymentDrawer({
    open,
    transaction,
    instituteId,
    onClose
}: RefundPaymentDrawerProps) {
    const { refundTransaction } = useFinanceMutations();
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setReason("");
        setError(null);
    }, [open, transaction]);

    if (!open || !transaction) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const parsed = refundFormSchema.safeParse({ reason });
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message || "Please enter a valid refund reason");
            return;
        }

        try {
            await refundTransaction.mutateAsync({
                transactionId: transaction.id,
                reason: parsed.data.reason,
                instituteId
            });
            onClose();
        } catch {
            // Toast handled in mutation
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
            <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-light-border">
                <div className="px-6 py-4 border-b border-light-border flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-semibold tracking-tight text-black">Refund Payment</h2>
                        <p className="text-xs text-black/50 tabular-nums mt-0.5">
                            {transaction.receiptNo || transaction.transactionId}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg hover:bg-neutral-100 text-black/50 hover:text-black cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex-1 p-6 space-y-4 overflow-y-auto">
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                        <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <p className="font-bold">Reversing {formatINR(transaction.amount)}</p>
                            <p className="mt-0.5 text-amber-800/90 leading-relaxed">
                                This transaction will be marked as Refunded and the amount will be added back to the invoice&apos;s remaining balance.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-black">
                            Refund Reason *
                        </label>
                        <textarea
                            rows={3}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. Duplicate UPI transfer, cheque bounced..."
                            className="w-full p-3 rounded-lg border border-light-border text-xs resize-none focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>

                    {error && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                            {error}
                        </div>
                    )}
                </form>

                <div className="px-6 py-4 border-t border-light-border bg-neutral-50/50 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={refundTransaction.isPending}
                        className="h-9 px-4 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                        {refundTransaction.isPending && (
                            <Loader2 size={13} className="animate-spin" />
                        )}
                        Confirm Refund
                    </button>
                </div>
            </div>
        </div>
    );
}
