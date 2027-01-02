"use client";

import { useState } from "react";
import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { Loader2, RefreshCw, Plus } from "lucide-react";
import toast from "react-hot-toast";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";

// Child imports
import SaaSBillingStats from "../components/saas-billing/SaaSBillingStats";
import SaaSBillingHistoryChart from "../components/saas-billing/SaaSBillingHistoryChart";
import SaaSTransactionsTable from "../components/saas-billing/SaaSTransactionsTable";
import SaaSInvoiceDrawer, { type ManualInvoicePayload } from "../components/saas-billing/SaaSInvoiceDrawer";

interface Transaction {
    invoiceId: string;
    schoolName: string;
    schoolSlug: string;
    amount: number;
    paymentMethod: string;
    status: string;
    invoiceDate: string;
    dueDate: string;
}

export function SaaSBillingPage() {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), 300);
    const [statusFilter, setStatusFilter] = useState("ALL");

    const queryClient = useQueryClient();

    const mapTransaction = (item: any): Transaction => ({
        invoiceId: item.invoiceId || item.id || `INV-${item.contractId || Date.now()}`,
        schoolName: item.schoolName || item.instituteName || `School #${item.instituteId || 1}`,
        schoolSlug: item.schoolSlug || "school",
        amount: Number(item.amount || item.price || 0),
        paymentMethod: item.paymentMethod || item.paymentGateway || "STRIPE",
        status: item.status || item.billingStatus || "UNPAID",
        invoiceDate: item.invoiceDate || item.transactionDate || item.createdAt || new Date().toISOString(),
        dueDate: item.dueDate || item.renewalDate || new Date().toISOString()
    });

    // Full capped dataset for accurate KPI totals
    const { data: allTransactions = [], isLoading: isStatsLoading, refetch: refetchStats } = useQuery<Transaction[]>({
        queryKey: ["getAllTransactions", "stats"],
        queryFn: async () => {
            const response = await ApiClient.get(`${BASE_URL}/saas/billing/allTransactions`, {
                params: { all: "true" }
            });
            const rawData = response.data?.data ?? response.data;
            const list = Array.isArray(rawData) ? rawData : rawData?.transactions ?? [];
            return list.map(mapTransaction);
        },
        refetchOnWindowFocus: false
    });

    // Paginated & globally searched table query
    const {
        data: transactionsRes,
        isLoading: isTableLoading,
        isFetching: isTableFetching,
        isRefetching,
        refetch: refetchTable
    } = useQuery({
        queryKey: ["getAllTransactions", page, pageSize, debouncedSearch, statusFilter],
        queryFn: async () => {
            const params: Record<string, any> = { page, limit: pageSize };
            if (debouncedSearch) params.search = debouncedSearch;
            if (statusFilter !== "ALL") params.status = statusFilter;
            const response = await ApiClient.get(`${BASE_URL}/saas/billing/allTransactions`, { params });
            const rawData = response.data?.data ?? response.data;
            const list = Array.isArray(rawData) ? rawData : rawData?.transactions ?? [];
            return {
                data: list.map(mapTransaction),
                pagination: response.data?.pagination || {
                    total: list.length,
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
    const transactions = transactionsRes?.data || [];
    const txPagination = transactionsRes?.pagination || { total: 0, page, limit: pageSize, totalPages: 1 };
    const refetch = () => {
        refetchStats();
        refetchTable();
    };

    // 1. Mutation: Reconcile Outstanding Statement
    const reconcileMutation = useMutation({
        mutationFn: async (invoiceId: string) => {
            const res = await ApiClient.patch(`${BASE_URL}/saas/billing/reconcile/${invoiceId}`);
            return res.data;
        },
        onSuccess: (_, invoiceId) => {
            toast.success(`Statement ${invoiceId} has been successfully settled & cleared!`);
            queryClient.invalidateQueries({ queryKey: ["getAllTransactions"] });
        },
        onError: (error: any, invoiceId) => {
            const errMsg = error.response?.data?.message || "Failed to reconcile statement.";
            toast.error(errMsg);
        }
    });

    // 2. Mutation: Re-email statement
    const resendMutation = useMutation({
        mutationFn: async ({ invoiceId }: { invoiceId: string; schoolName: string }) => {
            const res = await ApiClient.post(`${BASE_URL}/saas/billing/resendAlert`, { invoiceId });
            return res.data;
        },
        onSuccess: (_, variables) => {
            toast.success(`Statement reminder successfully dispatched to ${variables.schoolName}.`);
        },
        onError: (error: any) => {
            const errMsg = error.response?.data?.message || "Failed to dispatch email reminder.";
            toast.error(errMsg);
        }
    });

    // 3. Mutation: Manually issue statement
    const generateInvoiceMutation = useMutation({
        mutationFn: async (newInvoice: ManualInvoicePayload) => {
            const res = await ApiClient.post(`${BASE_URL}/saas/billing/issue`, newInvoice);
            return res.data;
        },
        onSuccess: () => {
            toast.success("New manual SaaS invoice issued!");
            queryClient.invalidateQueries({ queryKey: ["getAllTransactions"] });
        },
        onError: (error: any) => {
            const errMsg = error.response?.data?.message || "Failed to issue SaaS invoice.";
            toast.error(errMsg);
        }
    });

    if (isLoading) {
        return <LoadingSpinner message="Assembling platform balance sheets..." containerHeight="h-[75vh]" />;
    }

    return (
        <CanAccess role="SUPER_ADMIN">
            <div className="space-y-7 pb-10">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-light-border pb-5">
                    <div className="flex items-center gap-3">
                        <div>
                            <h1 className="text-xl font-bold text-black">SaaS Billing Ledger</h1>
                            <p className="text-xs text-black/50">Audit transaction payouts, issue manual client statements, and reconcile platform collections</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => setIsDrawerOpen(true)}
                            className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-bold hover:bg-black/90 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                            <Plus size={13} /> Issue Invoice
                        </button>

                        <button
                            type="button"
                            onClick={() => refetch()}
                            disabled={isRefetching}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white flex items-center gap-2 text-xs font-semibold text-black/70 hover:text-black transition shadow-xs hover:bg-neutral-50 cursor-pointer"
                        >
                            <RefreshCw size={12} className={isRefetching ? "animate-spin" : ""} />
                            {isRefetching ? "Syncing..." : "Refresh Ledger"}
                        </button>
                    </div>
                </div>

                {/* KPI block grids */}
                <SaaSBillingStats transactions={allTransactions} />

                {/* Recharts area chart monthly overview */}
                <SaaSBillingHistoryChart />

                {/* Issued Invoices Registry Table */}
                <SaaSTransactionsTable
                    transactions={transactions}
                    activeStatus={statusFilter}
                    onReconcile={(id) => reconcileMutation.mutate(id)}
                    onResendInvoice={(id, name) => resendMutation.mutate({ invoiceId: id, schoolName: name })}
                    serverSide={{
                        enabled: true,
                        page: txPagination.page,
                        pageSize: txPagination.limit,
                        totalItems: txPagination.total,
                        totalPages: txPagination.totalPages,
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

                {/* ── MANUAL INVOICE GENERATOR SLIDE-OVER DRAWER ── */}
                <SaaSInvoiceDrawer
                    isOpen={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                    isPending={generateInvoiceMutation.isPending}
                    onGenerate={(newInv) => generateInvoiceMutation.mutateAsync(newInv)}
                />

            </div>
        </CanAccess>
    );
}
