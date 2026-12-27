import type { FeeFrequency, FeeType, PaymentMode } from "../types/finance.types";

export const DEFAULT_LATE_FINE_PER_DAY = 50;

export const FEE_TYPE_OPTIONS: Array<{ value: FeeType; label: string }> = [
    { value: "ACADEMIC", label: "Academic" },
    { value: "TRANSPORT", label: "Transport" },
    { value: "LIBRARY", label: "Library" },
    { value: "EXAM", label: "Exam" },
    { value: "OTHER", label: "Other" }
];

export const FEE_FREQUENCY_OPTIONS: Array<{ value: FeeFrequency; label: string }> = [
    { value: "ONE_TIME", label: "One-Time" },
    { value: "MONTHLY", label: "Monthly" },
    { value: "QUARTERLY", label: "Quarterly" },
    { value: "HALF_YEARLY", label: "Half-Yearly" },
    { value: "ANNUALLY", label: "Annually" }
];

export const PAYMENT_MODE_OPTIONS: Array<{ value: PaymentMode; label: string }> = [
    { value: "CASH", label: "Cash" },
    { value: "UPI", label: "UPI" },
    { value: "CHEQUE", label: "Cheque" },
    { value: "BANK_TRANSFER", label: "Bank Transfer" },
    { value: "CARD", label: "Card" },
    { value: "ONLINE", label: "Online" }
];

export const INVOICE_STATUS_FILTER_OPTIONS = [
    { value: "ALL", label: "All Statuses" },
    { value: "UNPAID", label: "Unpaid" },
    { value: "PARTIAL", label: "Partial" },
    { value: "OVERDUE", label: "Overdue" },
    { value: "PAID", label: "Paid" },
    { value: "CANCELLED", label: "Cancelled" }
] as const;

export const FINANCE_CHART_COLORS = [
    "#111827",
    "#0f766e",
    "#2563eb",
    "#d97706",
    "#7c3aed",
    "#dc2626"
];
