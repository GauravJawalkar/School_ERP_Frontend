"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { IndianRupee, Phone } from "lucide-react";
import { DataTable, DataTableColumn, ServerSideTableConfig } from "@/shared_components/Commons/DataTable";
import { usePermission } from "@/hooks/usePermission";
import type { Action } from "@/interfaces/interface";
import type { DefaulterRecord } from "../types/finance.types";
import { formatFinanceDate, formatINR } from "../lib/finance.utils";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

interface DefaultersTableProps {
    defaulters: DefaulterRecord[];
    isLoading?: boolean;
    serverSide?: ServerSideTableConfig;
    toolbarExtra?: React.ReactNode;
}

export default function DefaultersTable({
    defaulters,
    isLoading = false,
    serverSide,
    toolbarExtra
}: DefaultersTableProps) {
    const router = useRouter();
    const { can } = usePermission();
    const canCollect = can("fees.collect");

    const columns: DataTableColumn<DefaulterRecord>[] = useMemo(
        () => [
            {
                id: "student",
                header: "Student",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "studentName",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">{row.studentName}</span>
                        <span className="text-[10px] text-black/45 tabular-nums block">
                            Adm #{row.admissionNo ?? "—"} • {row.invoiceCount} pending invoice(s)
                        </span>
                    </div>
                )
            },
            {
                id: "classSection",
                header: "Class & Section",
                sortable: true,
                accessorFn: (row) => `${row.className || ""} ${row.sectionName || ""}`,
                cell: ({ row }) => (
                    <span className="whitespace-nowrap font-medium text-black/80">
                        {row.className ? formatClassLabel(row.className) : "—"}
                        {row.sectionName ? ` • Sec ${row.sectionName}` : ""}
                    </span>
                )
            },
            {
                id: "guardian",
                header: "Parent Contact",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-medium text-black/80 block">
                            {row.fatherName || "—"}
                        </span>
                        {row.primaryPhone ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-black/50 tabular-nums">
                                <Phone size={10} /> {row.primaryPhone}
                            </span>
                        ) : (
                            <span className="text-[10px] text-black/40">—</span>
                        )}
                    </div>
                )
            },
            {
                id: "oldestDueDate",
                header: "Oldest Due",
                sortable: true,
                accessorKey: "oldestDueDate",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap tabular-nums">
                        <span className="text-black/80 font-medium block">
                            {formatFinanceDate(row.oldestDueDate)}
                        </span>
                        {row.overdueDays > 0 && (
                            <span className="text-[10px] font-semibold text-rose-600 block">
                                {row.overdueDays} day(s) overdue
                            </span>
                        )}
                    </div>
                )
            },
            {
                id: "suggestedFine",
                header: "Est. Late Fine",
                align: "right",
                sortable: true,
                accessorKey: "suggestedFine",
                cell: ({ row }) => (
                    <span className="text-amber-700 font-semibold tabular-nums whitespace-nowrap">
                        {formatINR(row.suggestedFine)}
                    </span>
                )
            },
            {
                id: "totalDue",
                header: "Total Due",
                align: "right",
                sortable: true,
                accessorKey: "totalDue",
                cell: ({ row }) => (
                    <span className="font-bold text-rose-700 tabular-nums whitespace-nowrap">
                        {formatINR(row.totalDue)}
                    </span>
                )
            },
            {
                id: "status",
                header: "Status",
                align: "center",
                cell: ({ row }) => (
                    <DataTable.StatusBadge
                        status={row.overdueDays > 0 ? "Overdue" : "Pending"}
                        variant={row.overdueDays > 0 ? "expired" : "warning"}
                    />
                )
            }
        ],
        []
    );

    const getRowActions = (row: DefaulterRecord): Action[] => {
        if (!canCollect) return [];
        return [
            {
                label: "Collect Fees",
                icon: <IndianRupee size={14} />,
                onClick: () => router.push(`/fees/collect?studentId=${row.studentId}`)
            }
        ];
    };

    return (
        <DataTable<DefaulterRecord>
            tableId="finance-defaulters"
            data={defaulters}
            columns={columns}
            isLoading={isLoading}
            getRowId={(row) => `def-${row.studentId}`}
            searchPlaceholder="Search student, parent, phone, or invoice..."
            toolbarExtra={toolbarExtra}
            serverSide={serverSide}
            actions={canCollect ? (row) => getRowActions(row) : undefined}
            emptyState={{ title: "No fee defaulters found. All invoices are cleared!" }}
        />
    );
}
