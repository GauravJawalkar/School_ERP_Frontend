"use client";

import { useState } from "react";
import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";

import SaaSStatsGrid from "../components/stats/SaaSStatsGrid";
import SaaSInstitutesTable from "../components/tables/SaaSInstitutesTable";
import { normalizeSaaSPlans, NormalizedSaaSPlan } from "../lib/subscription.utils";

export function SaaSInstitutesDashboard() {
    const queryClient = useQueryClient();

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), 300);
    const [statusFilter, setStatusFilter] = useState("ALL");

    const { data: allSchools = [], isLoading: isStatsLoading, refetch: refetchStats } = useQuery({
        queryKey: ["getAllSchools"],
        queryFn: async () => {
            const response = await ApiClient.get(`${BASE_URL}/institute/allSchools`);
            return response.data.data || [];
        },
        refetchOnWindowFocus: false
    });

    const {
        data: schoolsRes,
        isLoading: isTableLoading,
        isFetching: isTableFetching,
        isRefetching,
        refetch: refetchTable
    } = useQuery({
        queryKey: ["getAllSchools", "table", page, pageSize, debouncedSearch, statusFilter],
        queryFn: async () => {
            const params: Record<string, any> = { page, limit: pageSize };
            if (debouncedSearch) params.search = debouncedSearch;
            if (statusFilter === "ACTIVE" || statusFilter === "SUSPENDED" || statusFilter === "SUB_ATTENTION") {
                params.status = statusFilter;
            }
            const response = await ApiClient.get(`${BASE_URL}/institute/allSchools`, { params });
            return {
                data: response.data?.data || [],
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

    const isLoading = isStatsLoading && isTableLoading;
    const pagedSchools = schoolsRes?.data || [];
    const schoolsPagination = schoolsRes?.pagination || { total: 0, page, limit: pageSize, totalPages: 1 };
    const refetch = () => {
        refetchStats();
        refetchTable();
    };

    const { data: plans = [] } = useQuery<NormalizedSaaSPlan[]>({
        queryKey: ["getSaaSPlans"],
        queryFn: async () => {
            const response = await ApiClient.get(`${BASE_URL}/saas/plans`);
            return normalizeSaaSPlans(response.data?.data ?? response.data);
        },
        refetchOnWindowFocus: false
    });

    const assignSubscriptionMutation = useMutation({
        mutationFn: async (payload: {
            instituteId: number;
            planId: number;
            priceId: number;
            billingPeriod: string;
            amount: number;
            paymentGateway: string;
            gatewayTransactionId: string;
        }) => {
            const res = await ApiClient.post(
                `${BASE_URL}/saas/subscriptions/assign`,
                payload
            );
            return res.data;
        },
        onSuccess: () => {
            toast.success("Subscription updated & activated!");
            queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
            queryClient.invalidateQueries({ queryKey: ["getAllContracts"] });
            queryClient.invalidateQueries({ queryKey: ["schoolDetails"] });
        },
        onError: (err: any) => {
            toast.error(
                err?.response?.data?.message || "Failed to update subscription."
            );
            throw err;
        }
    });

    const updatePlanLimitsMutation = useMutation({
        mutationFn: async (payload: {
            dbPlanId: number;
            maxStudents: number;
            maxStaff: number;
        }) => {
            const res = await ApiClient.put(
                `${BASE_URL}/saas/plans/${payload.dbPlanId}`,
                {
                    maxStudents: payload.maxStudents,
                    maxStaff: payload.maxStaff
                }
            );
            return res.data;
        },
        onSuccess: () => {
            toast.success("Plan seat limits updated successfully!");
            queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
            queryClient.invalidateQueries({ queryKey: ["getSaaSPlans"] });
            queryClient.invalidateQueries({ queryKey: ["schoolDetails"] });
        },
        onError: (err: any) => {
            toast.error(
                err?.response?.data?.message || "Failed to update plan seat limits."
            );
            throw err;
        }
    });

    const updateStatusMutation = useMutation({
        mutationFn: async ({
            schoolSlug,
            newStatus
        }: {
            schoolSlug: string;
            newStatus: string;
        }) => {
            const res = await ApiClient.patch(
                `${BASE_URL}/institute/${schoolSlug}/status`,
                {
                    status: newStatus
                }
            );
            return res.data;
        },
        onSuccess: (_, variables) => {
            const label =
                variables.newStatus === "ACTIVE" ? "Re-activated" : "Suspended";
            toast.success(`Institute access has been ${label}!`);
            queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
            queryClient.invalidateQueries({ queryKey: ["schoolDetails"] });
        },
        onError: (err: any) =>
            toast.error(err?.response?.data?.message || "Failed to toggle status.")
    });

    if (isLoading) {
        return (
            <LoadingSpinner
                message="Assembling platform directories..."
                containerHeight="h-[75vh]"
            />
        );
    }

    return (
        <CanAccess role="SUPER_ADMIN">
            <div className="space-y-7 max-w-7xl mx-auto pb-10">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-light-border pb-5">
                    <div>
                        <h1 className="text-xl font-bold text-black">
                            SaaS Institute Registry
                        </h1>
                        <p className="text-xs text-black/50">
                            Manage school subscriptions, renew expired plans, update plan seat limits, and control portal access
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isRefetching}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white flex items-center gap-2 text-xs font-semibold text-black/70 hover:text-black transition shadow-xs hover:bg-neutral-50 cursor-pointer"
                    >
                        <RefreshCw
                            size={12}
                            className={isRefetching ? "animate-spin" : ""}
                        />
                        {isRefetching ? "Syncing..." : "Refresh Registries"}
                    </button>
                </div>

                <SaaSStatsGrid schools={allSchools} />

                <SaaSInstitutesTable
                    schools={pagedSchools}
                    plans={plans}
                    activeStatus={statusFilter}
                    onAssignSubscription={(payload) =>
                        assignSubscriptionMutation.mutateAsync(payload)
                    }
                    onUpdatePlanLimits={(payload) =>
                        updatePlanLimitsMutation.mutateAsync(payload)
                    }
                    isUpdatingPlanLimits={updatePlanLimitsMutation.isPending}
                    onUpdateStatus={(schoolSlug, newStatus) =>
                        updateStatusMutation.mutate({ schoolSlug, newStatus })
                    }
                    serverSide={{
                        enabled: true,
                        page: schoolsPagination.page,
                        pageSize: schoolsPagination.limit,
                        totalItems: schoolsPagination.total,
                        totalPages: schoolsPagination.totalPages,
                        searchQuery,
                        isFetching: isTableFetching,
                        onPageChange: setPage,
                        onPageSizeChange: (newSize) => {
                            setPageSize(newSize);
                            setPage(1);
                        },
                        onSearchChange: (val) => {
                            setSearchQuery(val);
                            setPage(1);
                        },
                        onFilterChange: (val) => {
                            setStatusFilter(val);
                            setPage(1);
                        },
                        onResetFilters: () => {
                            setSearchQuery("");
                            setStatusFilter("ALL");
                            setPage(1);
                        }
                    }}
                />
            </div>
        </CanAccess>
    );
}
