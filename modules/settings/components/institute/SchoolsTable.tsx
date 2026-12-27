"use client";

import React, { useMemo } from "react";
import { Building2, AlertCircle } from "lucide-react";
import { SchoolSummary } from "../../types/settings.types";
import { DataTable, DataTableColumn, FilterTabOption } from "@/shared_components/Commons/DataTable";

interface SchoolsTableProps {
    schools: SchoolSummary[];
    isLoading: boolean;
    isError: boolean;
    onManageSchool: (slug: string) => void;
    onStatusChange: (slug: string, newStatus: string) => void;
}

const STATUS_FILTER_TABS: FilterTabOption<SchoolSummary>[] = [
    { label: "All", value: "ALL" },
    { label: "Active", value: "ACTIVE" },
    { label: "Inactive", value: "INACTIVE" },
    { label: "Suspended", value: "SUSPENDED" },
    { label: "Pending", value: "PENDING_APPROVAL" }
];

export default function SchoolsTable({
    schools = [],
    isLoading,
    isError,
    onManageSchool,
    onStatusChange
}: SchoolsTableProps) {
    const columns: DataTableColumn<SchoolSummary>[] = useMemo(
        () => [
            {
                id: "identity",
                header: "School Identity",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "schoolName",
                cell: ({ row }) => {
                    const slug = row.slug || (row as any).schoolSlug || "";
                    return (
                        <div className="flex items-center gap-3">
                            {row.logoUrl ? (
                                <img
                                    src={row.logoUrl}
                                    alt={row.schoolName}
                                    className="w-9 h-9 rounded-lg object-contain border border-light-border p-0.5 bg-white select-none shrink-0"
                                />
                            ) : (
                                <div className="w-9 h-9 rounded-lg bg-black text-white font-bold flex items-center justify-center border border-light-border select-none text-xs shrink-0">
                                    {row.schoolName.substring(0, 2).toUpperCase()}
                                </div>
                            )}
                            <div>
                                <h2 className="font-bold text-black">{row.schoolName}</h2>
                                <p className="text-[10px] text-black/40 font-medium">/{slug}</p>
                            </div>
                        </div>
                    );
                }
            },
            {
                id: "location",
                header: "Location",
                accessorFn: (row) =>
                    row.address || (row.city ? `${row.city}, ${row.state || ""}` : ""),
                cell: ({ row }) => (
                    <span className="font-medium text-black/75">
                        {row.address ||
                            (row.city ? `${row.city}, ${row.state || ""}` : "N/A")}
                    </span>
                )
            },
            {
                id: "affiliation",
                header: "Affiliation",
                sortable: true,
                accessorKey: "affiliationNumber",
                cell: ({ row }) => (
                    <span className="text-[11px] text-black/60 font-semibold tabular-nums">
                        {row.affiliationNumber || "N/A"}
                    </span>
                )
            },
            {
                id: "roster",
                header: "Roster Stats",
                align: "center",
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-3 text-[11px] font-semibold text-black/70 tabular-nums">
                        <span title="Students">{row.totalStudents || 0} Std</span>
                        <span className="text-black/20">|</span>
                        <span title="Staff">{row.totalStaff || 0} Stf</span>
                    </div>
                )
            },
            {
                id: "status",
                header: "Operational Status",
                sortable: true,
                accessorFn: (row) => row.status || (row as any).schoolStatus || "ACTIVE",
                cell: ({ row }) => {
                    const slug = row.slug || (row as any).schoolSlug || "";
                    const currentStatus = row.status || (row as any).schoolStatus || "ACTIVE";
                    return (
                        <select
                            value={currentStatus}
                            onChange={(e) => onStatusChange(slug, e.target.value)}
                            className="px-2.5 py-1 border border-input-border rounded-md text-[11px] font-bold bg-white text-black/80 cursor-pointer outline-none focus:ring-2 focus:ring-black/10"
                        >
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                            <option value="SUSPENDED">Suspended</option>
                            <option value="PENDING_APPROVAL">Pending Approval</option>
                        </select>
                    );
                }
            },
            {
                id: "manage",
                header: "Actions",
                align: "right",
                isAlwaysVisible: true,
                cell: ({ row }) => {
                    const slug = row.slug || (row as any).schoolSlug || "";
                    return (
                        <button
                            type="button"
                            onClick={() => onManageSchool(slug)}
                            className="h-8 px-3 rounded-lg bg-black text-white hover:bg-black/90 font-bold text-xs transition cursor-pointer"
                        >
                            Manage
                        </button>
                    );
                }
            }
        ],
        [onManageSchool, onStatusChange]
    );

    return (
        <DataTable<SchoolSummary>
            data={isError ? [] : schools}
            columns={columns}
            tableId="settings-schools-table"
            isLoading={isLoading}
            getRowId={(row, index) =>
                row.id
                    ? `school-${row.id}`
                    : row.slug
                    ? `school-${row.slug}`
                    : `school-idx-${index}`
            }
            searchPlaceholder="Filter by name, slug or affiliation..."
            searchKeys={["schoolName", "affiliationNumber", "slug"]}
            filterTabs={STATUS_FILTER_TABS}
            filterFn={(row, activeFilter) =>
                (row.status || (row as any).schoolStatus || "").toUpperCase() ===
                activeFilter.toUpperCase()
            }
            footerText="Institute Directory"
            emptyState={
                isError
                    ? {
                          icon: <AlertCircle size={24} className="text-red-400" />,
                          title: "Error fetching campus profiles from directory.",
                          description: "Please try refreshing the page."
                      }
                    : {
                          icon: <Building2 size={24} className="text-black/20" />,
                          title: "No registered institutes found matching query.",
                          description: "Try clearing your search term or status filter."
                      }
            }
            pagination={{ pageSize: 15 }}
        />
    );
}
