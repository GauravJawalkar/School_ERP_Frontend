"use client";

import React, { useMemo, useState } from "react";
import { Building2, Download, LogOut, Plus, Trash2, UserCheck } from "lucide-react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import toast from "react-hot-toast";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import {
    DataTable,
    DataTableColumn,
    DataTableStatusBadge
} from "@/shared_components/Commons/DataTable";
import { usePermission } from "@/hooks/usePermission";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import type { VisitorEntry, VisitorListResponse } from "../types/visitors.types";
import CheckInVisitorDrawer from "../components/CheckInVisitorDrawer";
import { Select } from "@/shared_components/Commons/Select";

function formatDateTime(value: string | null) {
    if (!value) return "—";
    return new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function VisitorsContent() {
    const qc = useQueryClient();
    const { can } = usePermission();
    const canLog = can("visitor.log");
    const canDelete = can("visitor.delete");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [statusFilter, setStatusFilter] = useState("");
    const [showDrawer, setShowDrawer] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), 300);

    const { data: visitorsRes, isLoading, isFetching } = useQuery({
        queryKey: ["visitors", activeSchoolId, statusFilter, page, pageSize, debouncedSearch],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/visitors`, {
                params: {
                    ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}),
                    ...(statusFilter ? { status: statusFilter } : {}),
                    ...(debouncedSearch ? { search: debouncedSearch } : {}),
                    page,
                    limit: pageSize
                }
            });
            return {
                data: (res.data?.data || { kpis: { todayTotal: 0, currentlyInside: 0, checkedOutToday: 0 }, items: [] }) as VisitorListResponse,
                pagination: res.data?.pagination || {
                    total: (res.data?.data?.items || []).length,
                    page,
                    limit: pageSize,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        enabled: Boolean(activeSchoolId),
        staleTime: 15_000,
        refetchOnWindowFocus: false
    });
    const data = visitorsRes?.data;
    const pagination = visitorsRes?.pagination || { total: 0, page, limit: pageSize, totalPages: 1 };

    const checkoutMutation = useMutation({
        mutationFn: (id: number) => ApiClient.patch(`${BASE_URL}/visitors/${id}/checkout`, {}),
        onSuccess: () => {
            toast.success("Visitor checked out");
            qc.invalidateQueries({ queryKey: ["visitors"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Checkout failed"))
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => ApiClient.delete(`${BASE_URL}/visitors/${id}`),
        onSuccess: () => {
            toast.success("Visitor entry deleted");
            qc.invalidateQueries({ queryKey: ["visitors"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Delete failed"))
    });

    const columns: DataTableColumn<VisitorEntry>[] = useMemo(
        () => [
            {
                id: "visitorName",
                header: "Visitor",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "visitorName",
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-black text-xs">{row.visitorName}</p>
                        <p className="text-[11px] text-black/50 tabular-nums">{row.phone}</p>
                    </div>
                )
            },
            {
                id: "purpose",
                header: "Purpose & Host",
                cell: ({ row }) => (
                    <div className="text-xs">
                        <p className="font-medium text-black">{row.purpose.replaceAll("_", " ")}</p>
                        <p className="text-[11px] text-black/50">
                            {row.hostName ? `Host: ${row.hostName}` : row.purposeDetail || "—"}
                        </p>
                    </div>
                )
            },
            {
                id: "badgeNo",
                header: "Badge",
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums text-black/70">{row.badgeNo || "—"}</span>
                )
            },
            {
                id: "times",
                header: "Check In / Out",
                cell: ({ row }) => (
                    <div className="text-[11px] tabular-nums">
                        <p className="text-black/80">In: {formatDateTime(row.checkInAt)}</p>
                        <p className="text-black/50">Out: {formatDateTime(row.checkOutAt)}</p>
                    </div>
                )
            },
            {
                id: "status",
                header: "Status",
                cell: ({ row }) => (
                    <DataTableStatusBadge
                        status={row.status === "CHECKED_IN" ? "Inside" : "Checked Out"}
                        variant={row.status === "CHECKED_IN" ? "active" : "neutral"}
                    />
                )
            }
        ],
        []
    );

    const handleDownloadCsv = async () => {
        try {
            const res = await ApiClient.get(`${BASE_URL}/visitors`, {
                params: {
                    ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}),
                    ...(statusFilter ? { status: statusFilter } : {}),
                    format: "csv"
                },
                responseType: "blob"
            });
            const url = URL.createObjectURL(res.data);
            const a = document.createElement("a");
            a.href = url;
            a.download = "visitor-log.csv";
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            toast.error(extractApiErrorMessage(err, "Failed to export CSV"));
        }
    };

    const kpis = data?.kpis || { todayTotal: 0, currentlyInside: 0, checkedOutToday: 0 };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Visitor Log</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Track campus check-ins, host meetings, badges, and check-outs.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <Select
                                size="sm"
                                value={selectedSchoolSlug}
                                onChange={setSelectedSchoolSlug}
                                className="min-w-[190px]"
                                options={[
                                    { value: "", label: "Select School Campus..." },
                                    ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                                ]}
                            />
                        </div>
                    )}
                    {activeSchoolId && (
                        <>
                            <Select
                                size="sm"
                                value={statusFilter}
                                onChange={setStatusFilter}
                                options={[
                                    { value: "", label: "All Status" },
                                    { value: "CHECKED_IN", label: "Currently Inside" },
                                    { value: "CHECKED_OUT", label: "Checked Out" }
                                ]}
                            />
                            <button
                                type="button"
                                onClick={handleDownloadCsv}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-50"
                            >
                                <Download size={14} /> Export CSV
                            </button>
                        </>
                    )}
                </div>
            </div>

            {needsSchoolSelection ? (
                <div className="rounded-xl border border-dashed border-light-border bg-neutral-50/50 py-16 text-center">
                    <UserCheck size={28} className="mx-auto text-black/25 mb-2" />
                    <p className="text-sm font-semibold text-black/70">Select a school campus</p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { label: "Today's Visitors", value: kpis.todayTotal },
                            { label: "Currently Inside", value: kpis.currentlyInside },
                            { label: "Checked Out Today", value: kpis.checkedOutToday }
                        ].map((k) => (
                            <div
                                key={k.label}
                                className="p-4 rounded-xl border border-light-border bg-white"
                            >
                                <p className="text-[11px] text-black/50 font-medium">{k.label}</p>
                                <p className="text-xl font-bold text-black tabular-nums mt-1">
                                    {k.value}
                                </p>
                            </div>
                        ))}
                    </div>

                    <DataTable<VisitorEntry>
                        tableId="visitors-table"
                        data={data?.items || []}
                        columns={columns}
                        isLoading={isLoading}
                        getRowId={(r) => r.id}
                        searchPlaceholder="Search visitor, phone, host, or badge..."
                        serverSide={{
                            enabled: true,
                            page: pagination.page,
                            pageSize: pagination.limit,
                            totalItems: pagination.total,
                            totalPages: pagination.totalPages,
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
                                setStatusFilter("");
                                setPage(1);
                            }
                        }}
                        primaryAction={
                            canLog
                                ? {
                                      label: "Check In Visitor",
                                      icon: <Plus size={14} />,
                                      onClick: () => setShowDrawer(true)
                                  }
                                : undefined
                        }
                        actions={(row) => [
                            ...(canLog && row.status === "CHECKED_IN"
                                ? [
                                      {
                                          label: "Check Out",
                                          icon: <LogOut size={14} />,
                                          onClick: () => checkoutMutation.mutate(row.id)
                                      }
                                  ]
                                : []),
                            ...(canDelete
                                ? [
                                      {
                                          label: "Delete Entry",
                                          icon: <Trash2 size={14} />,
                                          danger: true,
                                          onClick: () => {
                                              if (window.confirm(`Delete entry for ${row.visitorName}?`)) {
                                                  deleteMutation.mutate(row.id);
                                              }
                                          }
                                      }
                                  ]
                                : [])
                        ]}
                        emptyState={{
                            title: "No visitors logged",
                            description: "Check in a visitor to begin tracking campus entries."
                        }}
                    />
                </>
            )}

            <CheckInVisitorDrawer
                isOpen={showDrawer}
                onClose={() => setShowDrawer(false)}
                instituteId={activeSchoolId}
            />
        </div>
    );
}

export default function VisitorsPage() {
    return (
        <RouteGuard permission="visitor.view">
            <VisitorsContent />
        </RouteGuard>
    );
}
