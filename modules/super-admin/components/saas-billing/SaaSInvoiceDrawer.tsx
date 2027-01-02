"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, Info, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { Select, SelectOption } from "@/shared_components/Commons/Select";
import { useInfiniteSelectOptions } from "@/hooks/useInfiniteSelectOptions";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";

export interface ManualInvoicePayload {
    invoiceId: string;
    instituteId: number;
    schoolName: string;
    schoolSlug: string;
    amount: number;
    paymentMethod: string;
    status: string;
    invoiceDate: string;
    dueDate: string;
}

interface SchoolInvoiceOption {
    schoolId: number;
    schoolName: string;
    schoolSlug: string;
    schoolStatus?: string;
    planName?: string | null;
    planPrice?: string | number | null;
    billingCycle?: string | null;
    subscriptionStatus?: string | null;
}

interface SaaSInvoiceDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (newInvoice: ManualInvoicePayload) => Promise<unknown>;
    isPending?: boolean;
}

const SUB_STATUS_LABELS: Record<string, string> = {
    ACTIVE: "Active",
    PAST_DUE: "Past Due",
    TRIAL: "Trial",
    EXPIRED: "Expired",
    CANCELED: "Canceled",
    CANCELLED: "Canceled",
    UNPAID: "Unpaid",
    SUSPENDED: "Suspended"
};

function isInvoiceableStatus(status?: string | null): boolean {
    const normalized = (status || "").toUpperCase();
    return normalized === "ACTIVE" || normalized === "PAST_DUE";
}

function formatSubscriptionBadge(status?: string | null): string {
    const normalized = (status || "").toUpperCase();
    if (!normalized) return "No Plan";
    return SUB_STATUS_LABELS[normalized] || normalized.replace(/_/g, " ");
}

function getDefaultDueDate(): string {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek.toISOString().split("T")[0] || "";
}

export default function SaaSInvoiceDrawer({
    isOpen,
    onClose,
    onGenerate,
    isPending = false
}: SaaSInvoiceDrawerProps) {
    const [selectedSchoolId, setSelectedSchoolId] = useState("");
    const [selectedSchool, setSelectedSchool] = useState<SchoolInvoiceOption | null>(null);
    const [pinnedSchoolOption, setPinnedSchoolOption] = useState<SelectOption | null>(null);
    const [amount, setAmount] = useState<string>("15000");
    const [paymentMethod, setPaymentMethod] = useState("STRIPE");
    const [dueDate, setDueDate] = useState<string>("");

    const schoolMapRef = useRef<Map<string, SchoolInvoiceOption>>(new Map());

    useEffect(() => {
        if (!isOpen) return;
        setSelectedSchoolId("");
        setSelectedSchool(null);
        setPinnedSchoolOption(null);
        setAmount("15000");
        setPaymentMethod("STRIPE");
        setDueDate(getDefaultDueDate());
    }, [isOpen]);

    const fetchSchoolsPage = useCallback(
        async ({ search, page, limit }: { search: string; page: number; limit: number }) => {
            const res = await ApiClient.get(`${BASE_URL}/institute/allSchools`, {
                params: {
                    page,
                    limit,
                    ...(search ? { search } : {})
                }
            });
            const rows = (res.data?.data || []) as SchoolInvoiceOption[];
            for (const row of rows) {
                if (row?.schoolId !== undefined && row?.schoolId !== null) {
                    schoolMapRef.current.set(String(row.schoolId), row);
                }
            }
            return {
                data: rows,
                pagination: res.data?.pagination || {
                    total: rows.length,
                    page,
                    limit,
                    totalPages: 1
                }
            };
        },
        []
    );

    const mapSchoolOption = useCallback(
        (school: SchoolInvoiceOption): SelectOption => ({
            value: school.schoolId,
            label: school.schoolName,
            description: `${school.schoolSlug} • ${school.planName || "No active plan"}`,
            badge: formatSubscriptionBadge(school.subscriptionStatus),
            disabled: !isInvoiceableStatus(school.subscriptionStatus)
        }),
        []
    );

    const schoolSelect = useInfiniteSelectOptions<SchoolInvoiceOption>({
        queryKey: ["saasInvoiceSchoolSearch"],
        fetchPage: fetchSchoolsPage,
        mapOption: mapSchoolOption,
        limit: 20,
        enabled: isOpen,
        pinnedOption: pinnedSchoolOption
    });

    const handleSchoolChange = (value: string) => {
        setSelectedSchoolId(value);
        if (!value) {
            setSelectedSchool(null);
            setPinnedSchoolOption(null);
            return;
        }
        const school = schoolMapRef.current.get(value) || null;
        setSelectedSchool(school);
        if (school) {
            setPinnedSchoolOption(mapSchoolOption(school));
            const planAmount = Number(school.planPrice);
            if (Number.isFinite(planAmount) && planAmount > 0) {
                setAmount(String(planAmount));
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedSchool) {
            toast.error("Please select a client school.");
            return;
        }
        if (!isInvoiceableStatus(selectedSchool.subscriptionStatus)) {
            toast.error("Invoices can only be issued for schools with an Active or Past Due subscription.");
            return;
        }
        const numericAmount = Number(amount);
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            toast.error("Please enter a valid invoice amount greater than 0.");
            return;
        }
        if (!dueDate) {
            toast.error("Please choose a payment due date.");
            return;
        }

        try {
            await onGenerate({
                invoiceId: `INV-${Date.now().toString().slice(-5)}`,
                instituteId: selectedSchool.schoolId,
                schoolName: selectedSchool.schoolName,
                schoolSlug: selectedSchool.schoolSlug,
                amount: numericAmount,
                paymentMethod,
                status: "UNPAID",
                invoiceDate: new Date().toISOString().split("T")[0] || "",
                dueDate
            });
            onClose();
        } catch {
            // Error toast is handled by the mutation; keep drawer open so inputs are preserved
        }
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Generate SaaS Invoice"
            subtitle="Issue manual one-off client statements"
            icon={<FileText size={15} />}
            size="md"
            onSubmit={handleSubmit}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="w-1/2 py-2.5 rounded-lg border border-light-border bg-white text-xs font-semibold text-black hover:bg-neutral-50 transition cursor-pointer disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isPending || !selectedSchool}
                        className="w-1/2 py-2.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-black/90 transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                    >
                        {isPending && <Loader2 size={13} className="animate-spin" />}
                        {isPending ? "Issuing..." : "Issue Statement"}
                    </button>
                </>
            }
        >
            <div className="space-y-5">
                <div className="p-3 bg-neutral-50 border border-light-border rounded-lg flex gap-2.5 text-xs text-black/60 leading-relaxed">
                    <Info size={15} className="shrink-0 text-black/70 mt-0.5" />
                    <span>
                        Issuing a manual invoice adds a debit entry to the target school balance. Only schools with an{" "}
                        <span className="font-semibold text-black/80">Active</span> or{" "}
                        <span className="font-semibold text-black/80">Past Due</span> subscription can be billed.
                    </span>
                </div>

                {/* Client School Dropdown */}
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                        Client School <span className="text-rose-500">*</span>
                    </label>
                    <Select
                        size="md"
                        value={selectedSchoolId}
                        onChange={handleSchoolChange}
                        options={schoolSelect.options}
                        selectedOption={schoolSelect.selectedOption}
                        placeholder="Search & select a school..."
                        searchPlaceholder="Search by school name or slug..."
                        onSearchChange={schoolSelect.onSearchChange}
                        searchValue={schoolSelect.searchQuery}
                        isSearching={schoolSelect.isFetching && !schoolSelect.isLoadingMore}
                        hasMore={schoolSelect.hasMore}
                        isLoadingMore={schoolSelect.isLoadingMore}
                        onLoadMore={schoolSelect.onLoadMore}
                        clearable
                        className="w-full"
                        emptyText="No matching schools found"
                    />

                    {selectedSchool && (
                        <div className="mt-2 rounded-lg border border-light-border bg-neutral-50/70 px-3 py-2 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[11px] font-medium text-black/50">
                                    Subdomain Slug
                                </p>
                                <p className="text-xs font-mono font-semibold text-black truncate">
                                    {selectedSchool.schoolSlug}
                                </p>
                            </div>
                            <div className="text-right shrink-0">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-light-border bg-white text-[11px] font-medium text-black/75">
                                    {formatSubscriptionBadge(selectedSchool.subscriptionStatus)}
                                </span>
                                {selectedSchool.planName && (
                                    <p className="text-[11px] text-black/45 mt-0.5">
                                        {selectedSchool.planName}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Amount */}
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                        Invoice Statement Amount (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="number"
                        min="1"
                        step="any"
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="e.g. 15000"
                        className="w-full h-10 border border-input-border text-xs px-3 outline-none rounded-lg font-semibold tabular-nums focus:ring-2 focus:ring-black/10 transition"
                    />
                </div>

                {/* Payment Method */}
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                        Proposed Gateway Method
                    </label>
                    <Select
                        size="md"
                        value={paymentMethod}
                        onChange={setPaymentMethod}
                        className="w-full"
                        options={[
                            { value: "STRIPE", label: "Stripe Link" },
                            { value: "RAZORPAY", label: "Razorpay UPI" },
                            { value: "BANK_TRANSFER", label: "Direct Bank Settlement" },
                            { value: "MANUAL", label: "Manual Cash/Offline" }
                        ]}
                    />
                </div>

                {/* Due Date */}
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                        Payment Due Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="date"
                        required
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full h-10 border border-input-border text-xs px-3 outline-none rounded-lg font-medium tabular-nums focus:ring-2 focus:ring-black/10 transition"
                    />
                </div>
            </div>
        </SlideOverDrawer>
    );
}
