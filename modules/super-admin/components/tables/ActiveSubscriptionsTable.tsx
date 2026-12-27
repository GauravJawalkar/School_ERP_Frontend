"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { MapPin, Users, GraduationCap, ChevronRight, CreditCard } from "lucide-react";
import { ActiveSubscriptionsTableProps } from "@/interfaces/interface";
import { DataTable, DataTableColumn, FilterTabOption } from "@/shared_components/Commons/DataTable";

type SubSchool = ActiveSubscriptionsTableProps["schools"][number];

const getPlanBadgeStyle = (planName: string) => {
    if (!planName || planName === "No Active Plan") {
        return "bg-neutral-100 text-black border-neutral-200";
    }
    if (
        planName.toLowerCase().includes("premium") ||
        planName.toLowerCase().includes("enterprise")
    ) {
        return "bg-black text-white border-black/90";
    }
    return "bg-gray-50 text-black/60 border-light-border";
};

const getNextBillingDate = (
    renewalDateStr: string | Date | null | undefined,
    createdAtStr: string
) => {
    if (renewalDateStr) {
        try {
            const date = new Date(renewalDateStr);
            return date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric"
            });
        } catch {}
    }
    try {
        const date = new Date(createdAtStr);
        date.setFullYear(date.getFullYear() + 1);
        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });
    } catch {
        return "N/A";
    }
};

const SUB_STATUS_TABS: FilterTabOption<SubSchool>[] = [
    { label: "All", value: "ALL" },
    {
        label: "Active",
        value: "ACTIVE",
        countFilter: (s) =>
            ["ACTIVE", "TRIALING"].includes(s.subscriptionStatus || "INACTIVE")
    },
    {
        label: "Past Due",
        value: "PAST_DUE",
        countFilter: (s) => s.subscriptionStatus === "PAST_DUE"
    },
    {
        label: "Inactive",
        value: "INACTIVE",
        countFilter: (s) =>
            !["ACTIVE", "TRIALING", "PAST_DUE"].includes(
                s.subscriptionStatus || "INACTIVE"
            )
    }
];

export function ActiveSubscriptionsTable({
    schools = []
}: ActiveSubscriptionsTableProps) {
    const columns: DataTableColumn<SubSchool>[] = useMemo(
        () => [
            {
                id: "school",
                header: "School Name",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "schoolName",
                cell: ({ row: school }) => {
                    const city = school.schoolInfo?.address_details?.city || school.city || "N/A";
                    return (
                        <div>
                            <Link
                                href={`/schools/${school?.schoolSlug ?? "/"}`}
                                className="font-semibold text-black text-xs block tracking-tight hover:underline"
                            >
                                {school.schoolName}
                            </Link>
                            <span className="text-[10px] text-black/45 font-medium uppercase tracking-wider flex items-center gap-0.5 mt-0.5">
                                <MapPin size={9} /> {city}
                            </span>
                        </div>
                    );
                }
            },
            {
                id: "plan",
                header: "Assigned Plan",
                sortable: true,
                accessorFn: (school) => school.planName || "No Active Plan",
                cell: ({ row: school }) => {
                    const planName = school.planName || "No Active Plan";
                    return (
                        <span
                            className={`inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getPlanBadgeStyle(
                                planName
                            )}`}
                        >
                            {planName}
                        </span>
                    );
                }
            },
            {
                id: "students",
                header: "Student Quota",
                align: "center",
                sortable: true,
                accessorFn: (school) => Number(school.totalStudents || school.students || 0),
                cell: ({ value }) => (
                    <div className="inline-flex items-center justify-center gap-1 font-semibold text-black text-xs tabular-nums">
                        <GraduationCap size={14} className="text-black/50" />
                        {Number(value).toLocaleString()}
                    </div>
                )
            },
            {
                id: "staff",
                header: "Staff Quota",
                align: "center",
                sortable: true,
                accessorFn: (school) => Number(school.totalStaff || school.staff || 0),
                cell: ({ value }) => (
                    <div className="inline-flex items-center justify-center gap-1 font-semibold text-black text-xs tabular-nums">
                        <Users size={14} className="text-black/50" />
                        {value}
                    </div>
                )
            },
            {
                id: "price",
                header: "Recurring Price",
                sortable: true,
                accessorFn: (school) => Number(school.planPrice || 0),
                cell: ({ row: school }) => {
                    const price = school.planPrice
                        ? `₹${Number(school.planPrice).toLocaleString("en-IN")}`
                        : "₹0";
                    const cycleLabel =
                        school.billingCycle === "ANNUALLY"
                            ? "/ yr"
                            : school.billingCycle === "MONTHLY"
                            ? "/ mo"
                            : "";
                    return (
                        <span className="tabular-nums">
                            <span className="font-semibold text-xs text-black">{price}</span>
                            {cycleLabel && (
                                <span className="text-[11px] text-black/45 font-medium ml-1">
                                    {cycleLabel}
                                </span>
                            )}
                        </span>
                    );
                }
            },
            {
                id: "renewal",
                header: "Next Renewal",
                sortable: true,
                accessorFn: (school) =>
                    getNextBillingDate(school.renewalDate, school.createdAt),
                cell: ({ value }) => (
                    <span className="font-medium text-black/80 tabular-nums">{value}</span>
                )
            },
            {
                id: "status",
                header: "Billing Status",
                align: "center",
                sortable: true,
                accessorFn: (school) => school.subscriptionStatus || "INACTIVE",
                cell: ({ row: school }) => {
                    const subStatus = school.subscriptionStatus || "INACTIVE";
                    if (["ACTIVE", "TRIALING"].includes(subStatus)) {
                        return (
                            <DataTable.StatusBadge
                                status="Good Standing"
                                variant="active"
                            />
                        );
                    }
                    if (subStatus === "PAST_DUE") {
                        return (
                            <DataTable.StatusBadge
                                status="Grace Period"
                                variant="warning"
                            />
                        );
                    }
                    return (
                        <DataTable.StatusBadge
                            status="Suspended"
                            variant="suspended"
                        />
                    );
                }
            },
            {
                id: "visit",
                header: "Visit",
                align: "right",
                isAlwaysVisible: true,
                cell: ({ row: school }) => (
                    <Link
                        href={`/schools/${school?.schoolSlug ?? "/"}`}
                        className="inline-flex h-7 w-7 rounded-md border border-light-border bg-white items-center justify-center text-black/60 hover:text-black hover:bg-neutral-50 shadow-xs transition"
                    >
                        <ChevronRight size={14} />
                    </Link>
                )
            }
        ],
        []
    );

    return (
        <DataTable<SubSchool>
            title="School Billing Registry"
            subtitle={`Listing details, quotas, and licensing for ${schools.length} institutions`}
            data={schools}
            columns={columns}
            tableId="active-subscriptions-table"
            getRowId={(row, index) =>
                row.schoolId
                    ? `sub-school-${row.schoolId}`
                    : row.schoolSlug
                    ? `sub-school-${row.schoolSlug}`
                    : `sub-school-idx-${index}`
            }
            searchPlaceholder="Search schools by name or city..."
            searchFn={(school, query) =>
                school.schoolName.toLowerCase().includes(query) ||
                (school.schoolInfo?.address_details?.city || school.city || "")
                    .toLowerCase()
                    .includes(query) ||
                (school.planName || "").toLowerCase().includes(query)
            }
            filterTabs={SUB_STATUS_TABS}
            filterFn={(school, activeFilter) => {
                const subStatus = school.subscriptionStatus || "INACTIVE";
                if (activeFilter === "ACTIVE") {
                    return ["ACTIVE", "TRIALING"].includes(subStatus);
                }
                if (activeFilter === "PAST_DUE") {
                    return subStatus === "PAST_DUE";
                }
                return !["ACTIVE", "TRIALING", "PAST_DUE"].includes(subStatus);
            }}
            footerText="Subscription Billing Registry"
            emptyState={{
                icon: <CreditCard size={24} className="text-black/20" />,
                title: "No active school subscriptions found matching query.",
                description: "Try clearing your search or status filter."
            }}
            pagination={{ pageSize: 15 }}
        />
    );
}

export default ActiveSubscriptionsTable;
