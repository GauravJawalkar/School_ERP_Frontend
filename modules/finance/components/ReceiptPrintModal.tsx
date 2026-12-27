"use client";

import React from "react";
import { X, Printer, Loader2 } from "lucide-react";
import { useReceipt } from "../hooks/useFinance";
import { formatFinanceDate, formatINR } from "../lib/finance.utils";

interface ReceiptPrintModalProps {
    receiptNo: string | null;
    instituteId?: number;
    onClose: () => void;
}

export default function ReceiptPrintModal({
    receiptNo,
    instituteId,
    onClose
}: ReceiptPrintModalProps) {
    const { data: receipt, isLoading, error } = useReceipt(
        receiptNo || undefined,
        instituteId
    );

    if (!receiptNo) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 print:bg-white print:p-0">
            <div className="bg-white w-full max-w-2xl rounded-2xl border border-light-border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] print:border-0 print:shadow-none print:max-h-none">
                {/* Action Bar (hidden on print) */}
                <div className="px-5 py-3.5 border-b border-light-border flex items-center justify-between bg-neutral-50 print:hidden">
                    <span className="text-xs font-bold text-black tabular-nums">
                        Fee Receipt • {receiptNo}
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            disabled={!receipt}
                            className="h-8 px-3 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                            <Printer size={13} /> Print Receipt
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-lg hover:bg-neutral-200/70 text-black/60 hover:text-black cursor-pointer"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>

                {/* Printable Receipt Body */}
                <div className="p-8 overflow-y-auto print:overflow-visible print:p-6">
                    {isLoading ? (
                        <div className="py-16 flex flex-col items-center gap-2 text-xs text-black/50">
                            <Loader2 size={20} className="animate-spin" />
                            Loading receipt...
                        </div>
                    ) : error || !receipt ? (
                        <div className="py-12 text-center text-xs text-rose-600">
                            Could not load receipt details.
                        </div>
                    ) : (
                        <div className="space-y-6 text-xs text-black">
                            {/* School Header */}
                            <div className="flex items-start justify-between border-b border-black/15 pb-5">
                                <div>
                                    <h1 className="text-lg font-bold text-black">
                                        {receipt.school.name}
                                    </h1>
                                    <p className="text-black/60 mt-1 max-w-sm leading-relaxed">
                                        {receipt.school.address}
                                    </p>
                                    {(receipt.school.phone || receipt.school.email) && (
                                        <p className="text-black/55 mt-0.5 tabular-nums">
                                            {[receipt.school.phone, receipt.school.email]
                                                .filter(Boolean)
                                                .join(" • ")}
                                        </p>
                                    )}
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-black/45">
                                        Official Fee Receipt
                                    </p>
                                    <p className="text-sm font-bold tabular-nums mt-1">
                                        {receipt.receiptNo}
                                    </p>
                                    <p className="text-black/55 tabular-nums mt-0.5">
                                        {formatFinanceDate(receipt.transactionDate)}
                                    </p>
                                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border border-emerald-200 bg-emerald-50 text-emerald-700 whitespace-nowrap">
                                        {receipt.status}
                                    </span>
                                </div>
                            </div>

                            {/* Student & Invoice Details */}
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                        Received From
                                    </p>
                                    <p className="font-bold text-sm">{receipt.student.name}</p>
                                    <p className="text-black/65 tabular-nums">
                                        Class {receipt.student.className || "—"}
                                        {receipt.student.sectionName
                                            ? ` • Sec ${receipt.student.sectionName}`
                                            : ""}
                                        {receipt.student.admissionNo
                                            ? ` • Adm #${receipt.student.admissionNo}`
                                            : ""}
                                    </p>
                                    {receipt.student.fatherName && (
                                        <p className="text-black/55">
                                            Guardian: {receipt.student.fatherName}
                                            {receipt.student.primaryPhone
                                                ? ` (${receipt.student.primaryPhone})`
                                                : ""}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1 text-right">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                        Invoice Reference
                                    </p>
                                    <p className="font-bold tabular-nums">
                                        {receipt.invoice.invoiceNo}
                                    </p>
                                    <p className="text-black/65">
                                        {receipt.invoice.installmentName} •{" "}
                                        {receipt.invoice.academicYearName}
                                    </p>
                                    <p className="text-black/55 tabular-nums">
                                        Mode: {receipt.paymentMode.replace(/_/g, " ")}
                                    </p>
                                </div>
                            </div>

                            {/* Line Items */}
                            <div className="border border-light-border rounded-lg overflow-hidden">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="bg-neutral-50 border-b border-light-border text-left text-[10px] font-bold uppercase tracking-wider text-black/55">
                                            <th className="px-4 py-2.5">Description</th>
                                            <th className="px-4 py-2.5 text-right">Amount</th>
                                            <th className="px-4 py-2.5 text-right">Tax</th>
                                            <th className="px-4 py-2.5 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-light-border">
                                        {receipt.lineItems.map((li) => (
                                            <tr key={li.id}>
                                                <td className="px-4 py-2.5 font-medium">
                                                    {li.description || "Fee Item"}
                                                </td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">
                                                    {formatINR(li.amount)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right tabular-nums text-black/60">
                                                    {formatINR(li.taxAmount)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                                                    {formatINR(li.totalAmount)}
                                                </td>
                                            </tr>
                                        ))}
                                        {Number(receipt.invoice.lateFine || 0) > 0 && (
                                            <tr>
                                                <td className="px-4 py-2.5 font-medium text-amber-800">
                                                    Late Fine
                                                </td>
                                                <td className="px-4 py-2.5 text-right tabular-nums">
                                                    {formatINR(receipt.invoice.lateFine)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right tabular-nums text-black/60">
                                                    ₹0
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                                                    {formatINR(receipt.invoice.lateFine)}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Payment Summary */}
                            <div className="flex justify-end">
                                <div className="w-full max-w-xs space-y-1.5 text-xs">
                                    <div className="flex justify-between text-black/60">
                                        <span>Invoice Total (incl. fine)</span>
                                        <span className="tabular-nums font-medium text-black">
                                            {formatINR(
                                                Number(receipt.invoice.totalAmount) +
                                                    Number(receipt.invoice.lateFine || 0)
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-black/60">
                                        <span>Total Paid To Date</span>
                                        <span className="tabular-nums font-medium text-emerald-700">
                                            {formatINR(receipt.invoice.paidAmount)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-black/60">
                                        <span>Remaining Balance</span>
                                        <span className="tabular-nums font-semibold text-black">
                                            {formatINR(receipt.invoice.balanceAmount)}
                                        </span>
                                    </div>
                                    <div className="border-t border-black/20 pt-2 mt-2 flex justify-between text-sm font-bold">
                                        <span>Paid in This Receipt</span>
                                        <span className="tabular-nums">
                                            {formatINR(receipt.amount)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="pt-5 border-t border-light-border flex items-end justify-between text-[11px] text-black/55">
                                <div className="space-y-0.5">
                                    <p className="tabular-nums">
                                        Transaction ID: {receipt.transactionId}
                                    </p>
                                    {receipt.notes && <p>Notes: {receipt.notes}</p>}
                                </div>
                                <div className="text-right">
                                    <p className="font-semibold text-black">
                                        {receipt.collectedByName}
                                    </p>
                                    <p>Collected By (Authorized Signatory)</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
