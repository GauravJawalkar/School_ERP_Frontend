"use client";

import React, { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import { formatINR, waiverFormSchema } from "../lib/finance.utils";
import type { InvoiceRecord } from "../types/finance.types";
import { useFinanceMutations } from "../hooks/useFinance";

interface ApplyWaiverDrawerProps {
    open: boolean;
    invoice: InvoiceRecord | null;
    instituteId?: number;
    onClose: () => void;
}

export default function ApplyWaiverDrawer({
    open,
    invoice,
    instituteId,
    onClose
}: ApplyWaiverDrawerProps) {
    const { applyWaiver } = useFinanceMutations();
    const [waiveFull, setWaiveFull] = useState(false);
    const [amount, setAmount] = useState("");
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setWaiveFull(false);
        setAmount("");
        setReason("");
        setError(null);
    }, [open, invoice]);

    if (!open || !invoice) return null;

    const currentBalance = Number(invoice.balanceAmount || 0);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const parsed = waiverFormSchema.safeParse({
            waiveFull,
            amount: waiveFull ? currentBalance : amount,
            reason
        });

        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message || "Invalid waiver input");
            return;
        }

        if (!waiveFull && (parsed.data.amount || 0) > currentBalance) {
            setError(`Waiver cannot exceed balance of ${formatINR(currentBalance)}`);
            return;
        }

        try {
            await applyWaiver.mutateAsync({
                invoiceId: invoice.id,
                waiveFull,
                amount: waiveFull ? undefined : parsed.data.amount,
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
                        <h2 className="text-base font-semibold tracking-tight text-black">Apply Fee Waiver</h2>
                        <p className="text-xs text-black/50 tabular-nums mt-0.5">
                            {invoice.invoiceNo} • Balance {formatINR(currentBalance)}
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
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-light-border bg-neutral-50/70 cursor-pointer text-xs font-semibold text-black">
                        <input
                            type="checkbox"
                            checked={waiveFull}
                            onChange={(e) => setWaiveFull(e.target.checked)}
                            className="accent-black"
                        />
                        Waive full remaining balance ({formatINR(currentBalance)})
                    </label>

                    {!waiveFull && (
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-black">
                                Waiver Amount (₹) *
                            </label>
                            <input
                                type="number"
                                min="0.01"
                                max={currentBalance}
                                step="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder={`Max ${currentBalance}`}
                                className="w-full h-10 px-3 rounded-lg border border-light-border text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-black">
                            Reason for Waiver *
                        </label>
                        <textarea
                            rows={3}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. Principal approved scholarship / financial hardship..."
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
                        disabled={applyWaiver.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                        {applyWaiver.isPending && <Loader2 size={13} className="animate-spin" />}
                        Apply Waiver
                    </button>
                </div>
            </div>
        </div>
    );
}
