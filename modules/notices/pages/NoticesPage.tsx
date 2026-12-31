"use client";

import React, { useState } from "react";
import { Building2, Plus, Pin, Pencil, Trash2, Loader2, Search } from "lucide-react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { DataTablePagination } from "@/shared_components/Commons/DataTable/DataTablePagination";
import toast from "react-hot-toast";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { usePermission } from "@/hooks/usePermission";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import type { NoticeRecord } from "../types/notices.types";
import NoticeFormDrawer from "../components/NoticeFormDrawer";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

function NoticesContent() {
    const qc = useQueryClient();
    const { can } = usePermission();
    const canUpdate = can("notice.update");
    const canDelete = can("notice.delete");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [audienceFilter, setAudienceFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), 300);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [showDrawer, setShowDrawer] = useState(false);
    const [editing, setEditing] = useState<NoticeRecord | null>(null);

    const { data: noticesRes, isLoading } = useQuery({
        queryKey: ["notices", activeSchoolId, audienceFilter, page, pageSize, debouncedSearch],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/notices`, {
                params: {
                    instituteId: activeSchoolId,
                    ...(audienceFilter ? { audience: audienceFilter } : {}),
                    ...(debouncedSearch ? { search: debouncedSearch } : {}),
                    page,
                    limit: pageSize
                }
            });
            return {
                data: (res.data?.data || []) as NoticeRecord[],
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page,
                    limit: pageSize,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        enabled: Boolean(activeSchoolId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
    const notices = noticesRes?.data || [];
    const noticesPagination = noticesRes?.pagination || { total: 0, page, limit: pageSize, totalPages: 1 };

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => ApiClient.delete(`${BASE_URL}/notices/${id}`),
        onSuccess: () => {
            toast.success("Notice deleted");
            qc.invalidateQueries({ queryKey: ["notices"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to delete notice"))
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Notice Board</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Publish announcements targeted to everyone, staff, teachers, parents, or specific classes.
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
                            <div className="relative">
                                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-black/40 pointer-events-none" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Search notices..."
                                    className="h-9 pl-8 pr-3 w-48 rounded-lg border border-light-border bg-white text-xs text-black placeholder:text-black/40 outline-none focus:ring-2 focus:ring-black/10"
                                />
                            </div>
                            <Select
                                size="sm"
                                value={audienceFilter}
                                onChange={(val) => {
                                    setAudienceFilter(val);
                                    setPage(1);
                                }}
                                options={[
                                    { value: "", label: "All Audiences" },
                                    { value: "ALL", label: "Everyone" },
                                    { value: "TEACHERS", label: "Teachers" },
                                    { value: "STAFF", label: "Staff" },
                                    { value: "STUDENTS", label: "Students" },
                                    { value: "PARENTS", label: "Parents" },
                                    { value: "CLASS", label: "Specific Class" }
                                ]}
                            />
                            <CanAccess permission="notice.create">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditing(null);
                                        setShowDrawer(true);
                                    }}
                                    className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                >
                                    <Plus size={14} /> Post Notice
                                </button>
                            </CanAccess>
                        </>
                    )}
                </div>
            </div>

            {needsSchoolSelection || !activeSchoolId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black mt-2">Select a School First</p>
                </div>
            ) : isLoading ? (
                <div className="py-12 flex justify-center">
                    <Loader2 size={20} className="animate-spin text-black/40" />
                </div>
            ) : notices.length === 0 ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center text-xs text-black/45">
                    No notices posted yet.
                </div>
            ) : (
                <div className="space-y-3">
                    {notices.map((n) => (
                        <div
                            key={n.id}
                            className={`bg-white border rounded-xl p-5 shadow-xs space-y-2.5 ${
                                n.priority === "URGENT"
                                    ? "border-rose-300"
                                    : n.priority === "IMPORTANT"
                                      ? "border-amber-300"
                                      : "border-light-border"
                            }`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {n.isPinned && (
                                            <Pin size={13} className="text-black shrink-0" />
                                        )}
                                        <h3 className="text-sm font-bold text-black">{n.title}</h3>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border border-light-border bg-neutral-50 whitespace-nowrap">
                                            {n.audience === "CLASS"
                                                ? formatClassLabel(n.targetClassName || "")
                                                : n.audience}
                                        </span>
                                        {n.priority !== "NORMAL" && (
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                                                    n.priority === "URGENT"
                                                        ? "bg-rose-50 text-rose-700 border-rose-200"
                                                        : "bg-amber-50 text-amber-800 border-amber-200"
                                                }`}
                                            >
                                                {n.priority}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-black/45 tabular-nums">
                                        By {n.authorName} • {String(n.publishDate).slice(0, 10)}
                                        {n.expiresAt ? ` • Expires ${String(n.expiresAt).slice(0, 10)}` : ""}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    {canUpdate && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditing(n);
                                                setShowDrawer(true);
                                            }}
                                            className="p-1.5 rounded hover:bg-neutral-100 text-black/55 hover:text-black cursor-pointer"
                                        >
                                            <Pencil size={13} />
                                        </button>
                                    )}
                                    {canDelete && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (window.confirm(`Delete "${n.title}"?`)) {
                                                    deleteMutation.mutate(n.id);
                                                }
                                            }}
                                            className="p-1.5 rounded hover:bg-rose-50 text-rose-500 hover:text-rose-700 cursor-pointer"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    )}
                                </div>
                            </div>
                            <p className="text-xs text-black/75 leading-relaxed whitespace-pre-wrap">
                                {n.content}
                            </p>
                        </div>
                    ))}
                    <div className="bg-white border border-light-border rounded-xl overflow-hidden">
                        <DataTablePagination
                            currentPage={noticesPagination.page}
                            totalPages={noticesPagination.totalPages}
                            totalItems={noticesPagination.total}
                            pageSize={noticesPagination.limit}
                            onPageChange={setPage}
                            onPageSizeChange={(newSize) => {
                                setPageSize(newSize);
                                setPage(1);
                            }}
                        />
                    </div>
                </div>
            )}

            {activeSchoolId && (
                <NoticeFormDrawer
                    isOpen={showDrawer}
                    notice={editing}
                    instituteId={activeSchoolId}
                    classes={classes}
                    onClose={() => setShowDrawer(false)}
                />
            )}
        </div>
    );
}

export default function NoticesPage() {
    return (
        <RouteGuard permission="notice.view">
            <NoticesContent />
        </RouteGuard>
    );
}
