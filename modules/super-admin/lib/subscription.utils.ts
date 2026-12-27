import type { StatusVariant } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";

export interface SubscriptionBadgeMeta {
    label: string;
    variant: StatusVariant;
}

export function getSubscriptionStatusMeta(status?: string | null): SubscriptionBadgeMeta {
    const normalized = (status || "").toUpperCase().trim();
    switch (normalized) {
        case "ACTIVE":
            return { label: "Active", variant: "active" };
        case "TRIALING":
            return { label: "Trial", variant: "inquiry" };
        case "PAST_DUE":
            return { label: "Past Due", variant: "warning" };
        case "UNPAID":
            return { label: "Unpaid", variant: "warning" };
        case "CANCELED":
        case "CANCELLED":
            return { label: "Canceled", variant: "inactive" };
        case "EXPIRED":
            return { label: "Expired", variant: "expired" };
        case "SUSPENDED":
            return { label: "Suspended", variant: "suspended" };
        default:
            return { label: "No Plan", variant: "neutral" };
    }
}

export function getSchoolStatusMeta(status?: string | null): SubscriptionBadgeMeta {
    const normalized = (status || "").toUpperCase().trim();
    switch (normalized) {
        case "ACTIVE":
            return { label: "Active", variant: "active" };
        case "SUSPENDED":
            return { label: "Suspended", variant: "suspended" };
        case "INACTIVE":
            return { label: "Inactive", variant: "inactive" };
        case "EXPIRED":
            return { label: "Expired", variant: "expired" };
        case "PENDING_APPROVAL":
            return { label: "Pending", variant: "pending" };
        default:
            return { label: normalized || "Unknown", variant: "neutral" };
    }
}

export function formatBillingCycle(cycle?: string | null): { label: string; short: string } {
    const normalized = (cycle || "").toUpperCase().trim();
    switch (normalized) {
        case "MONTHLY":
            return { label: "Monthly", short: "/ mo" };
        case "HALF_YEARLY":
            return { label: "Half-Yearly", short: "/ 6 mo" };
        case "ANNUALLY":
            return { label: "Annual", short: "/ yr" };
        default:
            return { label: "—", short: "" };
    }
}

export function formatSubscriptionDate(value?: string | Date | null): string {
    if (!value) return "—";
    const date = new Date(value);
    if (isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

export function getDaysRemainingMeta(
    endDate?: string | Date | null,
    status?: string | null
): { text: string; isUrgent: boolean; isOverdue: boolean } | null {
    if (!endDate) return null;
    const end = new Date(endDate);
    if (isNaN(end.getTime())) return null;

    const now = new Date();
    const diffMs = end.getTime() - now.getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const normalized = (status || "").toUpperCase().trim();

    if (normalized === "CANCELED" || normalized === "CANCELLED") {
        return days > 0
            ? { text: `Ends in ${days}d`, isUrgent: days <= 14, isOverdue: false }
            : { text: "Ended", isUrgent: true, isOverdue: true };
    }

    if (days < 0) {
        const overdue = Math.abs(days);
        return {
            text: `Expired ${overdue}d ago`,
            isUrgent: true,
            isOverdue: true
        };
    }

    if (days === 0) {
        return { text: "Renews today", isUrgent: true, isOverdue: false };
    }

    return {
        text: `${days}d left`,
        isUrgent: days <= 14,
        isOverdue: false
    };
}

export function formatCurrencyAmount(
    amount?: string | number | null,
    currency: string = "INR"
): string {
    if (amount === undefined || amount === null || amount === "") return "—";
    const num = typeof amount === "string" ? parseFloat(amount) : amount;
    if (isNaN(num)) return "—";
    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: currency || "INR",
            maximumFractionDigits: 0
        }).format(num);
    } catch {
        return `₹${num.toLocaleString("en-IN")}`;
    }
}

export function getPlanBadgeStyle(planName?: string | null): string {
    if (!planName) {
        return "bg-neutral-50 text-black/55 border-light-border";
    }
    const lower = planName.toLowerCase();
    if (lower.includes("enterprise")) {
        return "bg-black text-white border-black";
    }
    if (lower.includes("premium") || lower.includes("growth") || lower.includes("pro")) {
        return "bg-neutral-900 text-white border-neutral-900";
    }
    if (lower.includes("standard")) {
        return "bg-neutral-100 text-black border-neutral-300";
    }
    return "bg-gray-50 text-black/75 border-light-border";
}

export interface NormalizedSaaSPlan {
    planId: string;
    name: string;
    studentLimit: number;
    staffLimit: number;
    features: string[];
    isActive: boolean;
    dbPlanId: number;
    prices: Array<{
        id: number;
        billingPeriod: string;
        amount: string;
    }>;
}

export function normalizeSaaSPlans(rawData: any): NormalizedSaaSPlan[] {
    const backendPlans = Array.isArray(rawData) ? rawData : rawData?.plans ?? [];
    return backendPlans.map((p: any) => ({
        planId: p.slug || p.name?.toLowerCase().replace(/\s+/g, "-") || `plan-${p.id}`,
        name: p.name,
        studentLimit: p.maxStudents ?? p.studentLimit ?? -1,
        staffLimit: p.maxStaff ?? p.staffLimit ?? -1,
        features: Array.isArray(p.features) ? p.features : p.features?.modules || [],
        isActive: p.isActive ?? true,
        dbPlanId: p.id,
        prices: Array.isArray(p.prices) ? p.prices : []
    }));
}
