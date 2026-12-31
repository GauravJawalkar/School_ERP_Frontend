"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    Globe,
    Sliders,
    Ban,
    CheckCircle2,
    Building2,
    ExternalLink,
    RefreshCw,
    CreditCard
} from "lucide-react";
import { School, Action } from "@/interfaces/interface";
import SaaSContractDrawer from "../saas-subscriptions/SaaSContractDrawer";
import SaaSQuotaOverrideDrawer from "../drawers/SaaSQuotaOverrideDrawer";
import { DataTable, DataTableColumn, FilterTabOption, ServerSideTableConfig } from "@/shared_components/Commons/DataTable";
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

interface SaaSInstitutesTableProps {
    schools: School[];
    plans: NormalizedSaaSPlan[];
    onAssignSubscription: (payload: {
        instituteId: number;
        planId: number;
        priceId: number;
        billingPeriod: string;
        amount: number;
        paymentGateway: string;
        gatewayTransactionId: string;
    }) => Promise<any>;
    onUpdatePlanLimits: (payload: {
        dbPlanId: number;
        maxStudents: number;
        maxStaff: number;
    }) => Promise<any>;
    isUpdatingPlanLimits?: boolean;
    onUpdateStatus: (schoolSlug: string, newStatus: string) => void;
    activeStatus?: string;
    serverSide?: ServerSideTableConfig;
}

const STATUS_TABS: FilterTabOption<School>[] = [
    { label: "All", value: "ALL" },
    {
        label: "Active",
        value: "ACTIVE",
        countFilter: (s) => (s.schoolStatus || s.status || "").toUpperCase() === "ACTIVE"
    },
    {
        label: "Suspended",
        value: "SUSPENDED",
        countFilter: (s) => (s.schoolStatus || s.status || "").toUpperCase() === "SUSPENDED"
    },
    {
        label: "Sub Expiring / Due",
        value: "SUB_ATTENTION",
        countFilter: (s) => {
            const sub = (s.subscriptionStatus || "").toUpperCase();
            if (["PAST_DUE", "UNPAID", "EXPIRED", "CANCELED", ""].includes(sub)) return true;
            const days = getDaysRemainingMeta(s.renewalDate, s.subscriptionStatus);
            return Boolean(days?.isUrgent);
        }
    }
];

function schoolToContract(school: School) {
    return {
        contractId: String(school.schoolId),
        instituteId: school.schoolId,
        schoolName: school.schoolName,
        schoolSlug: school.schoolSlug || "",
        tierName: school.planName || "",
        billingCycle: school.billingCycle || "MONTHLY",
        price: Number(school.planPrice || 0),
        billingStatus: school.subscriptionStatus || "EXPIRED",
        startDate: school.subscriptionStartDate
            ? String(school.subscriptionStartDate)
            : new Date().toISOString(),
        renewalDate: school.renewalDate
            ? String(school.renewalDate)
            : new Date().toISOString()
    };
}

export default function SaaSInstitutesTable({
    schools = [],
    plans = [],
    onAssignSubscription,
    onUpdatePlanLimits,
    isUpdatingPlanLimits = false,
    onUpdateStatus,
    activeStatus,
    serverSide
}: SaaSInstitutesTableProps) {
    const router = useRouter();
    const [contractTarget, setContractTarget] = useState<School | null>(null);
    const [contractMode, setContractMode] = useState<"assign" | "renew">("assign");
    const [limitTargetSchool, setLimitTargetSchool] = useState<School | null>(null);
    const [limitTargetPlan, setLimitTargetPlan] = useState<NormalizedSaaSPlan | null>(null);

    const findMatchingPlan = (school: School): NormalizedSaaSPlan | null => {
        if (!school.planSlug && !school.planName) return null;
        return (
            plans.find(
                (p) =>
                    (school.planSlug && p.planId === school.planSlug) ||
                    (school.planName &&
                        p.name.toLowerCase() === school.planName.toLowerCase())
            ) || null
        );
    };

    const columns: DataTableColumn<School>[] = useMemo(
        () => [
            {
                id: "institute",
                header: "Institute & Domain",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "schoolName",
                cell: ({ row: school }) => (
                    <div>
                        <Link
                            href={`/schools/${school.schoolSlug ?? ""}`}
                            className="font-semibold text-black text-xs block tracking-tight hover:underline whitespace-nowrap"
                        >
                            {school.schoolName}
                        </Link>
                        <span className="text-[11px] text-black/45 font-medium flex items-center gap-1 mt-0.5 lowercase whitespace-nowrap">
                            <Globe size={11} className="text-black/30 shrink-0" />
                            {school.schoolSlug ?? "school"}.layernlooms.com
                        </span>
                    </div>
                )
            },
            {
                id: "plan",
                header: "Plan & Cycle",
                align: "center",
                sortable: true,
                accessorFn: (school) => school.planName || "No Plan",
                cell: ({ row: school }) => {
                    const cycle = formatBillingCycle(school.billingCycle);
                    const price = formatCurrencyAmount(
                        school.planPrice,
                        school.planCurrency || "INR"
                    );
                    const hasPlan = Boolean(school.planName);
                    return (
                        <div className="inline-flex flex-col items-center gap-1">
                            <span
                                className={`inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPlanBadgeStyle(
                                    school.planName
                                )}`}
                            >
                                {school.planName || "No Plan Assigned"}
                            </span>
                            {hasPlan && (
                                <span className="text-[10px] text-black/50 font-medium tabular-nums whitespace-nowrap">
                                    {price} {cycle.short}
                                    {cycle.label !== "—" ? ` • ${cycle.label}` : ""}
                                </span>
                            )}
                        </div>
                    );
                }
            },
            {
                id: "subscription",
                header: "Subscription",
                align: "center",
                sortable: true,
                accessorFn: (school) => school.subscriptionStatus || "NONE",
                cell: ({ row: school }) => {
                    const subMeta = getSubscriptionStatusMeta(school.subscriptionStatus);
                    const daysMeta = getDaysRemainingMeta(
                        school.renewalDate,
                        school.subscriptionStatus
                    );
                    return (
                        <div className="inline-flex flex-col items-center gap-1 whitespace-nowrap">
                            <DataTable.StatusBadge
                                status={subMeta.label}
                                variant={subMeta.variant}
                            />
                            {school.renewalDate ? (
                                <div className="text-[10px] text-black/50 font-medium tabular-nums leading-tight text-center">
                                    <span>
                                        {school.cancelAtPeriodEnd ? "Ends " : "Renews "}
                                        {formatSubscriptionDate(school.renewalDate)}
                                    </span>
                                    {daysMeta && (
                                        <span
                                            className={`block font-semibold ${
                                                daysMeta.isOverdue
                                                    ? "text-rose-600"
                                                    : daysMeta.isUrgent
                                                    ? "text-amber-700"
                                                    : "text-black/45"
                                            }`}
                                        >
                                            {daysMeta.text}
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <span className="text-[10px] text-black/35">—</span>
                            )}
                        </div>
                    );
                }
            },
            {
                id: "quota",
                header: "Seats & Limits",
                sortable: true,
                accessorFn: (school) => Number(school.totalStudents || school.students || 0),
                cell: ({ row: school }) => {
                    const students = Number(school.totalStudents || school.students || 0);
                    const staff = Number(school.totalStaff || school.staff || 0);
                    const maxStudents =
                        typeof school.maxStudents === "number" ? school.maxStudents : null;
                    const maxStaff =
                        typeof school.maxStaff === "number" ? school.maxStaff : null;
                    const isUnlimited = maxStudents === -1 || maxStudents === null;
                    const quotaPercent =
                        !isUnlimited && maxStudents > 0
                            ? Math.min(Math.round((students / maxStudents) * 100), 100)
                            : 0;

                    return (
                        <div className="space-y-1.5 min-w-36 max-w-44">
                            <div className="flex justify-between text-[10px] font-semibold text-black/65 tabular-nums">
                                <span>{students.toLocaleString()} students</span>
                                <span>
                                    {isUnlimited ? "Unlimited" : `${quotaPercent}%`}
                                </span>
                            </div>
                            {!isUnlimited && (
                                <div className="w-full bg-neutral-100 rounded-full h-1.5 overflow-hidden">
                                    <div
                                        className={`h-1.5 rounded-full transition-all duration-300 ${
                                            quotaPercent >= 90 ? "bg-rose-500" : "bg-black"
                                        }`}
                                        style={{ width: `${quotaPercent}%` }}
                                    />
                                </div>
                            )}
                            <div className="text-[10px] text-black/45 font-medium tabular-nums">
                                Cap: {isUnlimited ? "Unlimited" : maxStudents.toLocaleString()}
                                {maxStaff !== null
                                    ? ` • ${staff}/${maxStaff === -1 ? "∞" : maxStaff} staff`
                                    : ` • ${staff} staff`}
                            </div>
                        </div>
                    );
                }
            },
            {
                id: "health",
                header: "System Health",
                align: "center",
                sortable: true,
                accessorFn: (school) => school.schoolStatus || school.status || "INACTIVE",
                cell: ({ row: school }) => {
                    const meta = getSchoolStatusMeta(school.schoolStatus || school.status);
                    return (
                        <DataTable.StatusBadge
                            status={meta.label}
                            variant={meta.variant}
                        />
                    );
                }
            }
        ],
        []
    );

    const getRowActions = (school: School): Action[] => {
        const status = (school.schoolStatus || school.status || "INACTIVE").toUpperCase();
        const subStatus = (school.subscriptionStatus || "").toUpperCase();
        const matchedPlan = findMatchingPlan(school);
        const needsRenewal =
            !school.planName ||
            ["EXPIRED", "PAST_DUE", "UNPAID", "CANCELED"].includes(subStatus) ||
            Boolean(getDaysRemainingMeta(school.renewalDate, school.subscriptionStatus)?.isUrgent);

        const actions: Action[] = [
            {
                label: "View School Details",
                icon: <ExternalLink size={14} />,
                onClick: () => router.push(`/schools/${school.schoolSlug ?? ""}`)
            },
            {
                label: needsRenewal ? "Renew / Activate Plan" : "Renew Subscription",
                icon: <RefreshCw size={14} />,
                onClick: () => {
                    setContractMode("renew");
                    setContractTarget(school);
                }
            },
            {
                label: "Assign / Change Plan",
                icon: <CreditCard size={14} />,
                onClick: () => {
                    setContractMode("assign");
                    setContractTarget(school);
                }
            }
        ];

        if (matchedPlan) {
            actions.push({
                label: `Edit ${matchedPlan.name} Limits`,
                icon: <Sliders size={14} />,
                onClick: () => {
                    setLimitTargetSchool(school);
                    setLimitTargetPlan(matchedPlan);
                }
            });
        }

        actions.push({
            label: status === "ACTIVE" ? "Suspend Access" : "Activate Access",
            icon: status === "ACTIVE" ? <Ban size={14} /> : <CheckCircle2 size={14} />,
            danger: status === "ACTIVE",
            onClick: () =>
                onUpdateStatus(
                    school.schoolSlug ?? "",
                    status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"
                )
        });

        return actions;
    };

    return (
        <>
            <DataTable<School>
                title="SaaS Platform Institutes"
                subtitle="Manage school plans, renew expired billing, adjust plan seat limits, and audit access health"
                data={schools}
                columns={columns}
                tableId="saas-institutes-table"
                getRowId={(row) => row.schoolId}
                searchPlaceholder="Search schools, subdomains or plans..."
                searchKeys={["schoolName", "schoolSlug", "planName"]}
                filterTabs={STATUS_TABS}
                activeFilter={activeStatus}
                serverSide={serverSide}
                filterFn={(row, activeFilter) => {
                    const status = (row.schoolStatus || row.status || "").toUpperCase();
                    if (activeFilter === "ACTIVE") return status === "ACTIVE";
                    if (activeFilter === "SUSPENDED") return status === "SUSPENDED";
                    if (activeFilter === "SUB_ATTENTION") {
                        const sub = (row.subscriptionStatus || "").toUpperCase();
                        if (["PAST_DUE", "UNPAID", "EXPIRED", "CANCELED", ""].includes(sub)) {
                            return true;
                        }
                        return Boolean(
                            getDaysRemainingMeta(row.renewalDate, row.subscriptionStatus)
                                ?.isUrgent
                        );
                    }
                    return true;
                }}
                actions={getRowActions}
                actionColumnHeader="Controls"
                footerText="SaaS Platform Registry"
                emptyState={{
                    icon: <Building2 size={24} className="text-black/20" />,
                    title: "No institutes match your query.",
                    description: "Try clearing your search or status filter."
                }}
                pagination={{ pageSize: 15 }}
            />

            <SaaSContractDrawer
                contract={contractTarget ? schoolToContract(contractTarget) : null}
                plans={plans}
                isOpen={Boolean(contractTarget)}
                mode={contractMode}
                onClose={() => setContractTarget(null)}
                onSave={onAssignSubscription}
            />

            <SaaSQuotaOverrideDrawer
                plan={limitTargetPlan}
                schoolName={limitTargetSchool?.schoolName}
                isOpen={Boolean(limitTargetPlan)}
                isSaving={isUpdatingPlanLimits}
                onClose={() => {
                    setLimitTargetPlan(null);
                    setLimitTargetSchool(null);
                }}
                onSave={onUpdatePlanLimits}
            />
        </>
    );
}
