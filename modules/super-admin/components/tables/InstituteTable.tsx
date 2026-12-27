"use client";

import React, { useMemo } from "react";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { Ban, Pencil, Trash2, UserCog, CirclePlus, Eye } from "lucide-react";
import Link from "next/link";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useQuery } from "@tanstack/react-query";
import { schoolDataApi } from "@/interfaces/interface";
import { formatDate } from "@/lib/helpers/formatDate";
import { useRouter } from "next/navigation";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import {
    formatBillingCycle,
    formatSubscriptionDate,
    getDaysRemainingMeta,
    getPlanBadgeStyle,
    getSchoolStatusMeta,
    getSubscriptionStatusMeta
} from "../../lib/subscription.utils";

export function InstituteTable() {
    const router = useRouter();

    const getAllSchools = async () => {
        const response = await ApiClient.get(`${BASE_URL}/institute/allSchools`);
        return response.data.data;
    };

    const { data: allSchools = [], isFetching, isError, error, refetch } = useQuery({
        queryKey: ["getAllSchools"],
        queryFn: getAllSchools,
        refetchOnWindowFocus: false
    });

    const columns: DataTableColumn<schoolDataApi>[] = useMemo(
        () => [
            {
                id: "schoolName",
                header: "School Name",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "schoolName",
                cell: ({ row }) => (
                    <div className="min-w-max">
                        <Link
                            className="hover:text-black transition-all hover:underline text-black/90 font-semibold block whitespace-nowrap"
                            href={`/schools/${row.schoolSlug}`}
                        >
                            {row.schoolName}
                        </Link>
                        {row.schoolInfo?.address_details?.city && (
                            <span className="text-[10px] text-black/45 font-medium block mt-0.5 whitespace-nowrap">
                                {row.schoolInfo.address_details.city}
                            </span>
                        )}
                    </div>
                )
            },
            {
                id: "email",
                header: "Email",
                accessorFn: (row) => row?.schoolInfo?.emails?.primary,
                defaultVisible: false,
                cell: ({ row }) =>
                    row?.schoolInfo?.emails?.primary ? (
                        <Link
                            className="hover:text-black transition-all hover:font-medium text-black/70"
                            href={`mailto:${row?.schoolInfo?.emails?.primary}`}
                        >
                            {row?.schoolInfo?.emails?.primary}
                        </Link>
                    ) : (
                        <span className="text-black/30">—</span>
                    )
            },
            {
                id: "phone",
                header: "Phone",
                accessorFn: (row) => row?.schoolInfo?.main_phone,
                defaultVisible: false,
                cell: ({ row }) =>
                    row?.schoolInfo?.main_phone ? (
                        <Link
                            className="hover:text-black transition-all hover:font-medium text-black/70 tabular-nums"
                            href={`tel:${row?.schoolInfo?.main_phone}`}
                        >
                            {row?.schoolInfo?.main_phone}
                        </Link>
                    ) : (
                        <span className="text-black/30">—</span>
                    )
            },
            {
                id: "plan",
                header: "Plan & Billing",
                align: "center",
                sortable: true,
                accessorFn: (row) => row.planName || "No Plan",
                cell: ({ row }) => {
                    const cycle = formatBillingCycle(row.billingCycle);
                    return (
                        <div className="inline-flex flex-col items-center gap-1">
                            <span
                                className={`inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPlanBadgeStyle(
                                    row.planName
                                )}`}
                            >
                                {row.planName || "No Plan"}
                            </span>
                            {row.planName && cycle.label !== "—" && (
                                <span className="text-[10px] text-black/45 font-medium whitespace-nowrap">
                                    {cycle.label}
                                </span>
                            )}
                        </div>
                    );
                }
            },
            {
                id: "subscription",
                header: "Subscription",
                sortable: true,
                accessorFn: (row) => row.subscriptionStatus || "NONE",
                align: "center",
                cell: ({ row }) => {
                    const subMeta = getSubscriptionStatusMeta(row.subscriptionStatus);
                    const daysMeta = getDaysRemainingMeta(
                        row.renewalDate,
                        row.subscriptionStatus
                    );
                    return (
                        <div className="inline-flex flex-col items-center gap-1 whitespace-nowrap">
                            <DataTable.StatusBadge
                                status={subMeta.label}
                                variant={subMeta.variant}
                            />
                            {row.renewalDate && (
                                <div className="text-[10px] text-black/45 font-medium tabular-nums leading-tight text-center">
                                    <span>
                                        {row.cancelAtPeriodEnd ? "Ends " : "Till "}
                                        {formatSubscriptionDate(row.renewalDate)}
                                    </span>
                                    {daysMeta && (
                                        <span
                                            className={`block font-semibold ${
                                                daysMeta.isOverdue
                                                    ? "text-rose-600"
                                                    : daysMeta.isUrgent
                                                    ? "text-amber-700"
                                                    : "text-black/40"
                                            }`}
                                        >
                                            {daysMeta.text}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                }
            },
            {
                id: "students",
                header: "Students",
                sortable: true,
                accessorKey: "totalStudents",
                align: "center",
                cell: ({ row }) => (
                    <span className="text-black/75 font-semibold tabular-nums">
                        {row.totalStudents ?? 0}
                    </span>
                )
            },
            {
                id: "staff",
                header: "Staff",
                sortable: true,
                accessorKey: "totalStaff",
                align: "center",
                cell: ({ row }) => (
                    <span className="text-black/75 font-semibold tabular-nums">
                        {row.totalStaff ?? 0}
                    </span>
                )
            },
            {
                id: "status",
                header: "System Health",
                sortable: true,
                accessorKey: "schoolStatus",
                align: "center",
                cell: ({ row }) => {
                    const meta = getSchoolStatusMeta(row.schoolStatus);
                    return (
                        <DataTable.StatusBadge
                            status={meta.label}
                            variant={meta.variant}
                        />
                    );
                }
            },
            {
                id: "createdAt",
                header: "Created At",
                sortable: true,
                accessorKey: "createdAt",
                defaultVisible: false,
                cell: ({ row }) => (
                    <span className="text-black/70 tabular-nums whitespace-nowrap">
                        {formatDate(row?.createdAt)}
                    </span>
                )
            }
        ],
        []
    );

    return (
        <CanAccess permission="saas.institute.create">
            <DataTable<schoolDataApi>
                title="Enrolled Schools"
                subtitle="Overview of school accounts, active plans, subscription health, and rosters"
                data={allSchools}
                columns={columns}
                tableId="enrolled-schools"
                isLoading={isFetching}
                error={isError ? (error as Error) : null}
                onRetry={refetch}
                getRowId={(row) => row.schoolId}
                searchPlaceholder="Filter schools by name, city or plan..."
                searchKeys={["schoolName", "schoolSlug", "planName"]}
                searchFn={(row, query) =>
                    row.schoolName.toLowerCase().includes(query) ||
                    (row.planName || "").toLowerCase().includes(query) ||
                    (row.schoolInfo?.address_details?.city || "")
                        .toLowerCase()
                        .includes(query) ||
                    (row.schoolInfo?.emails?.primary || "").toLowerCase().includes(query) ||
                    (row.schoolInfo?.main_phone || "").includes(query)
                }
                primaryAction={{
                    label: "Add School",
                    icon: <CirclePlus size={15} />,
                    variant: "dashed",
                    onClick: () => router.push("/schools/new"),
                    disabled: isFetching || isError
                }}
                selectable
                actions={(school) => [
                    {
                        label: "View Details",
                        icon: <Eye size={15} />,
                        onClick: () => router.push(`/schools/${school.schoolSlug}`)
                    },
                    {
                        label: "Edit",
                        icon: <Pencil size={15} />,
                        onClick: () => router.push(`/schools/edit/${school.schoolSlug}`)
                    },
                    {
                        label: "Admins",
                        icon: <UserCog size={15} />,
                        onClick: () => router.push(`/schools/admins`)
                    },
                    {
                        label: "Suspend",
                        icon: <Ban size={15} />,
                        onClick: () => console.log("Suspend School")
                    },
                    {
                        label: "Delete",
                        icon: <Trash2 size={15} />,
                        danger: true,
                        onClick: () => console.log("Delete School")
                    }
                ]}
                pagination={{ pageSize: 15 }}
            />
        </CanAccess>
    );
}

export default InstituteTable;
