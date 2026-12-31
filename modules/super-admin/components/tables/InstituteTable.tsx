"use client";

import React, { useMemo, useState } from "react";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { Ban, Pencil, Trash2, UserCog, CirclePlus, Eye, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { schoolDataApi } from "@/interfaces/interface";
import { formatDate } from "@/lib/helpers/formatDate";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import DeleteInstituteDrawer from "../drawers/DeleteInstituteDrawer";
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
    const queryClient = useQueryClient();
    const [schoolToDelete, setSchoolToDelete] = useState<schoolDataApi | null>(null);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), 300);

    const { data: schoolsRes, isLoading, isFetching, isError, error, refetch } = useQuery({
        queryKey: ["getAllSchools", "directory", page, pageSize, debouncedSearch],
        queryFn: async () => {
            const params: Record<string, any> = { page, limit: pageSize };
            if (debouncedSearch) params.search = debouncedSearch;
            const response = await ApiClient.get(`${BASE_URL}/institute/allSchools`, { params });
            return {
                data: (response.data?.data || []) as schoolDataApi[],
                pagination: response.data?.pagination || {
                    total: (response.data?.data || []).length,
                    page,
                    limit: pageSize,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
    const allSchools = schoolsRes?.data || [];
    const schoolsPagination = schoolsRes?.pagination || { total: 0, page, limit: pageSize, totalPages: 1 };

    const invalidateAll = () => {
        queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
        queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
        queryClient.invalidateQueries({ queryKey: ["dashboardCharts"] });
        queryClient.invalidateQueries({ queryKey: ["getSchoolAdmis"] });
    };

    const toggleStatusMutation = useMutation({
        mutationFn: async ({ slug, status }: { slug: string; status: string }) => {
            const res = await ApiClient.patch(`${BASE_URL}/institute/${slug}/status`, { status });
            return res.data;
        },
        onSuccess: (_, vars) => {
            toast.success(
                `School ${vars.status === "ACTIVE" ? "activated" : "suspended"} successfully!`
            );
            invalidateAll();
        },
        onError: (err: any) => toast.error(extractApiErrorMessage(err, "Failed to update school status."))
    });

    const softDeleteMutation = useMutation({
        mutationFn: async (slug: string) => {
            const res = await ApiClient.delete(`${BASE_URL}/institute/${slug}`);
            return res.data;
        },
        onSuccess: (data) => {
            toast.success(data?.message || "School deactivated successfully.");
            setSchoolToDelete(null);
            invalidateAll();
        },
        onError: (err: any) => toast.error(extractApiErrorMessage(err, "Failed to deactivate school."))
    });

    const hardDeleteMutation = useMutation({
        mutationFn: async (slug: string) => {
            const res = await ApiClient.delete(`${BASE_URL}/institute/${slug}/hard`);
            return res.data;
        },
        onSuccess: (data) => {
            toast.success(data?.message || "School permanently deleted.");
            setSchoolToDelete(null);
            invalidateAll();
        },
        onError: (err: any) => toast.error(extractApiErrorMessage(err, "Failed to permanently delete school."))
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
                isLoading={isLoading}
                error={isError ? (error as Error) : null}
                onRetry={refetch}
                getRowId={(row) => row.schoolId}
                searchPlaceholder="Filter schools by name, city or plan..."
                serverSide={{
                    enabled: true,
                    page: schoolsPagination.page,
                    pageSize: schoolsPagination.limit,
                    totalItems: schoolsPagination.total,
                    totalPages: schoolsPagination.totalPages,
                    searchQuery,
                    isFetching,
                    onPageChange: setPage,
                    onPageSizeChange: (newSize) => {
                        setPageSize(newSize);
                        setPage(1);
                    },
                    onSearchChange: (val) => {
                        setSearchQuery(val);
                        setPage(1);
                    },
                    onResetFilters: () => {
                        setSearchQuery("");
                        setPage(1);
                    }
                }}
                primaryAction={{
                    label: "Add School",
                    icon: <CirclePlus size={15} />,
                    variant: "dashed",
                    onClick: () => router.push("/schools/new"),
                    disabled: isFetching || isError
                }}
                selectable
                actions={(school) => {
                    const isActive = (school.schoolStatus || "").toUpperCase() === "ACTIVE";
                    const isInactive = (school.schoolStatus || "").toUpperCase() === "INACTIVE";
                    return [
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
                            label: isActive ? "Suspend" : "Activate",
                            icon: isActive ? <Ban size={15} /> : <CheckCircle2 size={15} />,
                            onClick: () =>
                                toggleStatusMutation.mutate({
                                    slug: school.schoolSlug,
                                    status: isActive ? "SUSPENDED" : "ACTIVE"
                                })
                        },
                        {
                            label: isInactive ? "Delete Permanently" : "Deactivate (Delete)",
                            icon: <Trash2 size={15} />,
                            danger: true,
                            onClick: () => setSchoolToDelete(school)
                        }
                    ];
                }}
                pagination={{ pageSize: 15 }}
            />
            {schoolToDelete && (
                <DeleteInstituteDrawer
                    isOpen={Boolean(schoolToDelete)}
                    schoolName={schoolToDelete.schoolName}
                    schoolStatus={schoolToDelete.schoolStatus}
                    onClose={() => setSchoolToDelete(null)}
                    onConfirmSoftDelete={() => softDeleteMutation.mutate(schoolToDelete.schoolSlug)}
                    onConfirmHardDelete={() => hardDeleteMutation.mutate(schoolToDelete.schoolSlug)}
                    isPending={softDeleteMutation.isPending || hardDeleteMutation.isPending}
                />
            )}
        </CanAccess>
    );
}

export default InstituteTable;
