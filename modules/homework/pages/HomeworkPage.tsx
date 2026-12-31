"use client";

import React, { useMemo, useState } from "react";
import {
    Building2,
    Plus,
    Trash2,
    ExternalLink,
    Paperclip,
    Eye,
    FileText
} from "lucide-react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import toast from "react-hot-toast";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { usePermission } from "@/hooks/usePermission";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import type { HomeworkRecord } from "../types/homework.types";
import { getAttachmentKindFromMeta } from "../lib/attachmentHelpers";
import HomeworkFormDrawer from "../components/HomeworkFormDrawer";
import HomeworkPreviewDrawer from "../components/HomeworkPreviewDrawer";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

function HomeworkContent() {
    const qc = useQueryClient();
    const { can } = usePermission();
    const canDelete = can("homework.delete");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        academicYears,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [classFilter, setClassFilter] = useState("");
    const [showDrawer, setShowDrawer] = useState(false);
    const [previewItem, setPreviewItem] = useState<HomeworkRecord | null>(null);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), 300);

    const { data: hwRes, isLoading, isFetching } = useQuery({
        queryKey: ["homework", activeSchoolId, classFilter, page, pageSize, debouncedSearch],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/homework`, {
                params: {
                    instituteId: activeSchoolId,
                    ...(classFilter ? { classId: Number(classFilter) } : {}),
                    ...(debouncedSearch ? { search: debouncedSearch } : {}),
                    page,
                    limit: pageSize
                }
            });
            return {
                data: (res.data?.data || []) as HomeworkRecord[],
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
    const items = hwRes?.data || [];
    const hwPagination = hwRes?.pagination || { total: 0, page, limit: pageSize, totalPages: 1 };

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => ApiClient.delete(`${BASE_URL}/homework/${id}`),
        onSuccess: () => {
            toast.success("Homework deleted");
            qc.invalidateQueries({ queryKey: ["homework"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to delete homework"))
    });

    const columns: DataTableColumn<HomeworkRecord>[] = useMemo(
        () => [
            {
                id: "title",
                header: "Assignment",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "title",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">{row.title}</span>
                        <span className="text-[10px] text-black/45 block">
                            {row.subjectName} • By {row.assignedByName || "Teacher"}
                        </span>
                    </div>
                )
            },
            {
                id: "class",
                header: "Class",
                cell: ({ row }) => (
                    <span className="whitespace-nowrap font-medium">
                        Class {row.className}
                        {row.sectionName ? ` - ${row.sectionName}` : " (All Sec)"}
                    </span>
                )
            },
            {
                id: "dueDate",
                header: "Due Date",
                sortable: true,
                accessorKey: "dueDate",
                cell: ({ row }) => (
                    <span className="tabular-nums whitespace-nowrap font-medium">
                        {String(row.dueDate).slice(0, 10)}
                    </span>
                )
            },
            {
                id: "resources",
                header: "Attachments",
                cell: ({ row }) => {
                    const kind = row.attachmentUrl
                        ? getAttachmentKindFromMeta(row.attachmentName, row.attachmentUrl)
                        : null;

                    return (
                        <div className="flex items-center gap-2 text-[11px] whitespace-nowrap">
                            {row.attachmentUrl && kind === "image" && (
                                <button
                                    type="button"
                                    onClick={() => setPreviewItem(row)}
                                    className="inline-flex items-center gap-1.5 text-black hover:underline font-semibold cursor-pointer"
                                    title="Preview image attachment"
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={row.attachmentUrl}
                                        alt={row.attachmentName || row.title}
                                        className="w-7 h-7 rounded object-cover border border-light-border bg-neutral-50"
                                    />
                                    <span>Image</span>
                                </button>
                            )}
                            {row.attachmentUrl && kind === "pdf" && (
                                <button
                                    type="button"
                                    onClick={() => setPreviewItem(row)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold cursor-pointer"
                                    title="Preview PDF attachment"
                                >
                                    <FileText size={11} /> PDF
                                </button>
                            )}
                            {row.attachmentUrl && kind === "file" && (
                                <button
                                    type="button"
                                    onClick={() => setPreviewItem(row)}
                                    className="inline-flex items-center gap-1 text-black hover:underline font-semibold cursor-pointer"
                                >
                                    <Paperclip size={11} /> File
                                </button>
                            )}
                            {row.referenceLink && (
                                <a
                                    href={row.referenceLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-blue-700 hover:underline font-semibold"
                                >
                                    <ExternalLink size={11} /> Link
                                </a>
                            )}
                            {!row.attachmentUrl && !row.referenceLink && (
                                <span className="text-black/35">—</span>
                            )}
                        </div>
                    );
                }
            },
            {
                id: "status",
                header: "Status",
                align: "center",
                cell: ({ row }) => (
                    <DataTable.StatusBadge
                        status={row.isOverdue ? "Overdue" : "Active"}
                        variant={row.isOverdue ? "expired" : "active"}
                    />
                )
            }
        ],
        []
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Homework</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Assign daily homework with optional file attachments or reference links.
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
                                value={classFilter}
                                onChange={setClassFilter}
                                options={[
                                    { value: "", label: "All Classes" },
                                    ...classes.map((c) => ({ value: c.id, label: formatClassLabel(c.className) }))
                                ]}
                            />
                            <CanAccess permission="homework.create">
                                <button
                                    type="button"
                                    onClick={() => setShowDrawer(true)}
                                    className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                >
                                    <Plus size={14} /> Assign Homework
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
            ) : (
                <>
                    <DataTable<HomeworkRecord>
                        tableId="homework-table"
                        data={items}
                        columns={columns}
                        isLoading={isLoading}
                        getRowId={(r) => `hw-${r.id}`}
                        searchPlaceholder="Search title, description, or subject..."
                        serverSide={{
                            enabled: true,
                            page: hwPagination.page,
                            pageSize: hwPagination.limit,
                            totalItems: hwPagination.total,
                            totalPages: hwPagination.totalPages,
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
                                setClassFilter("");
                                setPage(1);
                            }
                        }}
                        actions={(row) => [
                            {
                                label: "View Details",
                                icon: <Eye size={14} />,
                                onClick: () => setPreviewItem(row)
                            },
                            ...(canDelete
                                ? [
                                      {
                                          label: "Delete",
                                          icon: <Trash2 size={14} />,
                                          danger: true,
                                          onClick: () => {
                                              if (window.confirm(`Delete "${row.title}"?`)) {
                                                  deleteMutation.mutate(row.id);
                                              }
                                          }
                                      }
                                  ]
                                : [])
                        ]}
                        emptyState={{
                            title: "No homework assigned yet.",
                            description: "Click Assign Homework to post assignments for your class."
                        }}
                    />

                    <HomeworkFormDrawer
                        isOpen={showDrawer}
                        instituteId={activeSchoolId}
                        classes={classes}
                        academicYears={academicYears}
                        onClose={() => setShowDrawer(false)}
                    />

                    <HomeworkPreviewDrawer
                        homework={previewItem}
                        onClose={() => setPreviewItem(null)}
                    />
                </>
            )}
        </div>
    );
}

export default function HomeworkPage() {
    return (
        <RouteGuard permission="homework.view">
            <HomeworkContent />
        </RouteGuard>
    );
}
