import { z } from "zod";
import type { InvoiceStatus, TransactionStatus } from "../types/finance.types";
import { DEFAULT_LATE_FINE_PER_DAY } from "../constants/finance.constants";

export function formatINR(value: number | string | null | undefined): string {
    const num = Number(value ?? 0);
    if (isNaN(num)) return "₹0";
    return `₹${num.toLocaleString("en-IN", {
        minimumFractionDigits: num % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2
    })}`;
}

export function formatFinanceDate(value: string | Date | null | undefined): string {
    if (!value) return "—";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

import type { StatusVariant } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";

export function getInvoiceStatusMeta(status: InvoiceStatus): {
    label: string;
    variant: StatusVariant;
} {
    switch (status) {
        case "PAID":
            return { label: "Paid", variant: "active" };
        case "PARTIAL":
            return { label: "Partial", variant: "warning" };
        case "OVERDUE":
            return { label: "Overdue", variant: "expired" };
        case "CANCELLED":
            return { label: "Cancelled", variant: "neutral" };
        case "UNPAID":
        default:
            return { label: "Unpaid", variant: "pending" };
    }
}

export function getTransactionStatusMeta(status: TransactionStatus): {
    label: string;
    variant: StatusVariant;
} {
    switch (status) {
        case "SUCCESS":
            return { label: "Success", variant: "active" };
        case "REFUNDED":
            return { label: "Refunded", variant: "rejected" };
        case "PENDING":
            return { label: "Pending", variant: "warning" };
        case "FAILED":
        default:
            return { label: "Failed", variant: "inactive" };
    }
}

export function formatFrequencyLabel(freq: string): string {
    return freq
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

// Mirrored Zod schemas matching Backend/src/validators/finance.validator.ts
export const feeHeadFormSchema = z.object({
    feeName: z.string().trim().min(1, "Fee name is required").max(100),
    feeType: z.enum(["ACADEMIC", "TRANSPORT", "LIBRARY", "EXAM", "OTHER"]),
    ledgerName: z.string().trim().max(100).optional(),
    description: z.string().trim().max(500).optional(),
    taxPercentage: z.coerce.number().min(0, "Min 0%").max(100, "Max 100%").default(0),
    isRefundable: z.boolean().default(false)
});

export const feeStructureFormSchema = z.object({
    academicYearId: z.coerce.number().int().positive("Select academic year"),
    classId: z.coerce.number().int().positive("Select class"),
    feeHeadId: z.coerce.number().int().positive("Select fee head"),
    amount: z.coerce.number().positive("Amount must be greater than 0"),
    frequency: z.enum(["ONE_TIME", "MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUALLY"]),
    isCompulsory: z.boolean().default(true),
    dueDay: z.union([z.literal(""), z.coerce.number().int().min(1).max(31)]).optional()
});

export const installmentFormSchema = z.object({
    academicYearId: z.coerce.number().int().positive("Select academic year"),
    name: z.string().trim().min(1, "Installment name is required").max(100),
    installmentNumber: z.coerce.number().int().positive("Must be 1 or greater"),
    dueDate: z.string().trim().min(4, "Due date is required"),
    lateFeeStartDate: z.string().trim().optional(),
    finePerDay: z.coerce.number().min(0, "Fine cannot be negative").default(DEFAULT_LATE_FINE_PER_DAY),
    maxFine: z.union([z.literal(""), z.coerce.number().min(0, "Cannot be negative")]).optional(),
    description: z.string().trim().max(400).optional()
});

export const collectPaymentFormSchema = z.object({
    amount: z.coerce.number().positive("Payment amount must be greater than 0"),
    paymentMode: z.enum(["CASH", "UPI", "CHEQUE", "BANK_TRANSFER", "CARD", "ONLINE"]),
    lateFine: z.coerce.number().min(0, "Fine cannot be negative"),
    referenceNo: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(400).optional()
});

export const waiverFormSchema = z
    .object({
        waiveFull: z.boolean().default(false),
        amount: z.coerce.number().min(0).optional(),
        reason: z.string().trim().min(3, "Reason must be at least 3 characters").max(400)
    })
    .refine((d) => d.waiveFull || (d.amount !== undefined && d.amount > 0), {
        message: "Enter a waiver amount > 0 or select full waiver",
        path: ["amount"]
    });

export const refundFormSchema = z.object({
    reason: z.string().trim().min(3, "Refund reason must be at least 3 characters").max(400)
});
