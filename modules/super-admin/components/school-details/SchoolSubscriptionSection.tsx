"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CreditCard, ArrowUpRight, CalendarClock, AlertCircle, ShieldCheck, RefreshCw } from "lucide-react";
import {
    SchoolSubscriptionDetails,
    SchoolSubscriptionPayment
} from "@/interfaces/interface";
import { DataTableStatusBadge } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";
import SaaSContractDrawer from "../saas-subscriptions/SaaSContractDrawer";
import {
    formatBillingCycle,
    formatCurrencyAmount,
    formatSubscriptionDate,
    getDaysRemainingMeta,
    getPlanBadgeStyle,
    getSchoolStatusMeta,
    getSubscriptionStatusMeta,
    NormalizedSaaSPlan
} from "../../lib/subscription.utils";

interface SchoolSubscriptionSectionProps {
    schoolId?: number;
    schoolName?: string;
    schoolSlug?: string;
    totalStudents: number;
    totalStaff: number;
    schoolStatus?: string;
    subscription?: SchoolSubscriptionDetails | null;
    payments?: SchoolSubscriptionPayment[];
    plans?: NormalizedSaaSPlan[];
    onAssignSubscription?: (payload: {
        instituteId: number;
        planId: number;
        priceId: number;
        billingPeriod: string;
        amount: number;
        paymentGateway: string;
        gatewayTransactionId: string;
    }) => Promise<any>;
}

export function SchoolSubscriptionSection({
    schoolId,
    schoolName = "",
    schoolSlug = "",
    totalStudents = 0,
    totalStaff = 0,
    schoolStatus,
    subscription = null,
    payments = [],
    plans = [],
    onAssignSubscription
}: SchoolSubscriptionSectionProps) {
    const [isContractDrawerOpen, setIsContractDrawerOpen] = useState(false);
    const [contractMode, setContractMode] = useState<"assign" | "renew">("renew");
    const subMeta = getSubscriptionStatusMeta(subscription?.status);
    const schoolMeta = getSchoolStatusMeta(schoolStatus);
    const cycle = formatBillingCycle(subscription?.billingCycle);
    const price = formatCurrencyAmount(
        subscription?.amount,
        subscription?.currency || "INR"
    );
    const daysMeta = getDaysRemainingMeta(
        subscription?.endDate,
        subscription?.status
    );

    const maxStudents =
        typeof subscription?.maxStudents === "number" ? subscription.maxStudents : -1;
    const maxStaff =
        typeof subscription?.maxStaff === "number" ? subscription.maxStaff : -1;

    const studentUnlimited = maxStudents === -1;
    const staffUnlimited = maxStaff === -1;

    const studentPercent =
        !studentUnlimited && maxStudents > 0
            ? Math.min(Math.round((totalStudents / maxStudents) * 100), 100)
            : 0;
    const staffPercent =
        !staffUnlimited && maxStaff > 0
            ? Math.min(Math.round((totalStaff / maxStaff) * 100), 100)
            : 0;

    return (
        <div className="border border-light-border bg-white rounded-xl p-5 shadow-xs">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-light-border mb-5">
                <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-md bg-black flex items-center justify-center text-white shrink-0">
                        <CreditCard size={18} />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-black">
                            Subscription & Billing
                        </h3>
                        <p className="text-xs text-black/50">
                            Active plan, billing cycle, seat limits, and invoice history
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className={`inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getPlanBadgeStyle(
                            subscription?.planName
                        )}`}
                    >
                        {subscription?.planName || "No Plan Assigned"}
                    </span>
                    <DataTableStatusBadge
                        status={subMeta.label}
                        variant={subMeta.variant}
                    />
                    {onAssignSubscription && schoolId && (
                        <button
                            type="button"
                            onClick={() => {
                                setContractMode(subscription ? "renew" : "assign");
                                setIsContractDrawerOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black text-white text-[11px] font-semibold hover:bg-neutral-800 transition cursor-pointer whitespace-nowrap"
                        >
                            <RefreshCw size={12} />
                            {subscription ? "Renew / Change Plan" : "Assign Plan"}
                        </button>
                    )}
                </div>
            </div>

            {!subscription ? (
                <div className="mb-6 border border-dashed border-light-border rounded-lg p-5 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                        <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-xs font-semibold text-black">
                                No subscription assigned to this school
                            </p>
                            <p className="text-[11px] text-black/50 mt-0.5">
                                Assign a plan from SaaS Subscriptions to enable automated billing and seat quotas.
                            </p>
                        </div>
                    </div>
                    {onAssignSubscription && schoolId ? (
                        <button
                            type="button"
                            onClick={() => {
                                setContractMode("assign");
                                setIsContractDrawerOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition shrink-0 cursor-pointer"
                        >
                            Assign Plan <ArrowUpRight size={13} />
                        </button>
                    ) : (
                        <Link
                            href="/saas/subscriptions"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition shrink-0"
                        >
                            Manage Plans <ArrowUpRight size={13} />
                        </Link>
                    )}
                </div>
            ) : (
                <>
                    {/* Summary KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                        <div className="border border-light-border rounded-lg p-3 bg-gray-50/50">
                            <p className="text-[10px] font-bold text-black/45 uppercase tracking-wider">
                                Pricing Tier
                            </p>
                            <p className="text-base font-semibold text-black mt-1 tabular-nums">
                                {price}
                                {cycle.short && (
                                    <span className="text-xs font-normal text-black/50 ml-1">
                                        {cycle.short}
                                    </span>
                                )}
                            </p>
                            <p className="text-[11px] text-black/50 mt-0.5">
                                {cycle.label !== "—" ? `${cycle.label} billing` : "Custom cycle"}
                            </p>
                        </div>

                        <div className="border border-light-border rounded-lg p-3 bg-gray-50/50">
                            <p className="text-[10px] font-bold text-black/45 uppercase tracking-wider">
                                Started On
                            </p>
                            <p className="text-base font-semibold text-black mt-1 tabular-nums">
                                {formatSubscriptionDate(subscription.startDate)}
                            </p>
                            <p className="text-[11px] text-black/50 mt-0.5 flex items-center gap-1">
                                <CalendarClock size={11} className="text-black/40" />
                                Current term start
                            </p>
                        </div>

                        <div className="border border-light-border rounded-lg p-3 bg-gray-50/50">
                            <p className="text-[10px] font-bold text-black/45 uppercase tracking-wider">
                                {subscription.cancelAtPeriodEnd ? "Ends On" : "Next Renewal"}
                            </p>
                            <p className="text-base font-semibold text-black mt-1 tabular-nums">
                                {formatSubscriptionDate(subscription.endDate)}
                            </p>
                            {daysMeta ? (
                                <p
                                    className={`text-[11px] mt-0.5 font-semibold tabular-nums ${
                                        daysMeta.isOverdue
                                            ? "text-rose-600"
                                            : daysMeta.isUrgent
                                            ? "text-amber-700"
                                            : "text-emerald-700"
                                    }`}
                                >
                                    {daysMeta.text}
                                </p>
                            ) : (
                                <p className="text-[11px] text-black/45 mt-0.5">—</p>
                            )}
                        </div>

                        <div className="border border-light-border rounded-lg p-3 bg-gray-50/50">
                            <p className="text-[10px] font-bold text-black/45 uppercase tracking-wider">
                                Access Health
                            </p>
                            <div className="mt-1.5 flex items-center gap-1.5">
                                <DataTableStatusBadge
                                    status={schoolMeta.label}
                                    variant={schoolMeta.variant}
                                />
                            </div>
                            <p className="text-[11px] text-black/50 mt-1 flex items-center gap-1">
                                <ShieldCheck size={11} className="text-black/40" />
                                {subscription.cancelAtPeriodEnd
                                    ? "Cancels at period end"
                                    : subscription.trialEndDate
                                    ? `Trial till ${formatSubscriptionDate(subscription.trialEndDate)}`
                                    : "School account status"}
                            </p>
                        </div>
                    </div>

                    {/* Quota Progress Bars */}
                    <div className="mb-6 space-y-4">
                        <h4 className="text-xs font-semibold text-black/80 uppercase tracking-wider">
                            Resource Allocation Quotas
                        </h4>

                        <div className="space-y-1.5">
                            <div className="flex justify-between text-xs text-black/65 font-semibold tabular-nums">
                                <span>Student Licenses</span>
                                <span>
                                    {totalStudents.toLocaleString()} /{" "}
                                    {studentUnlimited
                                        ? "Unlimited"
                                        : `${maxStudents.toLocaleString()} (${studentPercent}%)`}
                                </span>
                            </div>
                            {!studentUnlimited && (
                                <div className="w-full bg-neutral-100 rounded-full h-1.5 overflow-hidden">
                                    <div
                                        className={`h-1.5 rounded-full transition-all duration-500 ${
                                            studentPercent >= 90 ? "bg-rose-500" : "bg-black"
                                        }`}
                                        style={{ width: `${studentPercent}%` }}
                                    />
                                </div>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex justify-between text-xs text-black/65 font-semibold tabular-nums">
                                <span>Staff / Teacher Accounts</span>
                                <span>
                                    {totalStaff.toLocaleString()} /{" "}
                                    {staffUnlimited
                                        ? "Unlimited"
                                        : `${maxStaff.toLocaleString()} (${staffPercent}%)`}
                                </span>
                            </div>
                            {!staffUnlimited && (
                                <div className="w-full bg-neutral-100 rounded-full h-1.5 overflow-hidden">
                                    <div
                                        className={`h-1.5 rounded-full transition-all duration-500 ${
                                            staffPercent >= 90 ? "bg-rose-500" : "bg-black"
                                        }`}
                                        style={{ width: `${staffPercent}%` }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* Payment History */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-black/80 uppercase tracking-wider">
                        Payment Transaction History
                    </h4>
                    <Link
                        href="/saas/billing"
                        className="text-[11px] font-medium text-black/55 flex items-center gap-0.5 hover:text-black transition"
                    >
                        View All Invoices <ArrowUpRight size={12} />
                    </Link>
                </div>

                {payments.length === 0 ? (
                    <div className="border border-dashed border-light-border rounded-lg p-6 text-center bg-gray-50/40">
                        <p className="text-xs font-medium text-black/55">
                            No billing transactions recorded yet
                        </p>
                        <p className="text-[11px] text-black/40 mt-0.5">
                            Invoices and payments for this school will appear here automatically.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto border border-light-border rounded-lg">
                        <table className="text-xs w-full min-w-max">
                            <thead>
                                <tr className="bg-neutral-50 border-b border-light-border text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                    <th className="px-3.5 py-2.5">Invoice ID</th>
                                    <th className="px-3.5 py-2.5">Gateway</th>
                                    <th className="px-3.5 py-2.5">Date</th>
                                    <th className="px-3.5 py-2.5">Amount</th>
                                    <th className="px-3.5 py-2.5 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-light-border bg-white text-black/75">
                                {payments.map((inv) => {
                                    const normalized = (inv.status || "").toUpperCase();
                                    const variant =
                                        normalized === "SUCCESS" || normalized === "PAID"
                                            ? "active"
                                            : normalized === "PENDING"
                                            ? "warning"
                                            : normalized === "OVERDUE"
                                            ? "expired"
                                            : "inactive";
                                    return (
                                        <tr
                                            key={inv.id}
                                            className="hover:bg-gray-50/60 transition"
                                        >
                                            <td className="px-3.5 py-2.5 font-semibold text-black/85 tabular-nums">
                                                {inv.invoiceNumber || inv.gatewayTransactionId}
                                            </td>
                                            <td className="px-3.5 py-2.5 capitalize text-black/55">
                                                {(inv.paymentGateway || "MANUAL").toLowerCase()}
                                            </td>
                                            <td className="px-3.5 py-2.5 tabular-nums">
                                                {formatSubscriptionDate(
                                                    inv.paidAt || inv.createdAt
                                                )}
                                            </td>
                                            <td className="px-3.5 py-2.5 font-semibold text-black tabular-nums">
                                                {formatCurrencyAmount(
                                                    inv.amount,
                                                    inv.currency
                                                )}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-right">
                                                <DataTableStatusBadge
                                                    status={inv.status}
                                                    variant={variant}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {onAssignSubscription && schoolId && (
                <SaaSContractDrawer
                    contract={{
                        contractId: String(subscription?.id || schoolId),
                        instituteId: schoolId,
                        schoolName,
                        schoolSlug,
                        tierName: subscription?.planName || "",
                        billingCycle: subscription?.billingCycle || "MONTHLY",
                        price: Number(subscription?.amount || 0),
                        billingStatus: subscription?.status || "EXPIRED",
                        startDate: subscription?.startDate
                            ? String(subscription.startDate)
                            : new Date().toISOString(),
                        renewalDate: subscription?.endDate
                            ? String(subscription.endDate)
                            : new Date().toISOString()
                    }}
                    plans={plans}
                    isOpen={isContractDrawerOpen}
                    mode={contractMode}
                    onClose={() => setIsContractDrawerOpen(false)}
                    onSave={onAssignSubscription}
                />
            )}
        </div>
    );
}

export default SchoolSubscriptionSection;
