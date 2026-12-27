"use client";

import React, { useMemo } from "react";
import { ScrollText } from "lucide-react";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import type { Action } from "@/interfaces/interface";
import type {
    ClassReportCardStudent,
    ResultDisplayMode
} from "../../types/exams.types";
import { getResultStatusMeta } from "../../lib/exams.utils";

interface ReportCardsListTableProps {
    students: ClassReportCardStudent[];
    displayMode: ResultDisplayMode;
    isLoading?: boolean;
    onPreview: (studentId: number) => void;
}

export default function ReportCardsListTable({
    students,
    displayMode,
    isLoading = false,
    onPreview
}: ReportCardsListTableProps) {
    const columns: DataTableColumn<ClassReportCardStudent>[] = useMemo(() => {
        const cols: DataTableColumn<ClassReportCardStudent>[] = [
            {
                id: "rank",
                header: "Rank",
                align: "center",
                sortable: true,
                accessorFn: (r) => r.rank ?? 9999,
                cell: ({ row }) => (
                    <span className="font-bold text-black tabular-nums">
                        {row.rank ? `#${row.rank}` : "—"}
                    </span>
                )
            },
            {
                id: "studentName",
                header: "Student",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "studentName",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">{row.studentName}</span>
                        <span className="text-[10px] text-black/45 tabular-nums block">
                            Roll #{row.rollNo ?? "—"} • Adm #{row.admissionNo ?? "—"}
                            {row.sectionName ? ` • Sec ${row.sectionName}` : ""}
                        </span>
                    </div>
                )
            },
            {
                id: "marks",
                header: "Total Marks",
                align: "right",
                sortable: true,
                accessorKey: "totalObtained",
                cell: ({ row }) => (
                    <span className="tabular-nums font-semibold text-black/80 whitespace-nowrap">
                        {row.totalMax > 0 ? `${row.totalObtained} / ${row.totalMax}` : "—"}
                    </span>
                )
            }
        ];

        if (displayMode === "PERCENTAGE" || displayMode === "BOTH") {
            cols.push({
                id: "percentage",
                header: "Percentage",
                align: "right",
                sortable: true,
                accessorKey: "percentage",
                cell: ({ row }) => (
                    <span className="font-bold text-black tabular-nums whitespace-nowrap">
                        {row.totalMax > 0 ? `${row.percentage.toFixed(2)}%` : "—"}
                    </span>
                )
            });
        }

        if (displayMode === "GRADE" || displayMode === "BOTH") {
            cols.push({
                id: "grade",
                header: "Grade",
                align: "center",
                accessorKey: "overallGrade",
                cell: ({ row }) => (
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border border-light-border bg-neutral-50 text-black whitespace-nowrap">
                        {row.totalMax > 0 ? row.overallGrade : "—"}
                    </span>
                )
            });
        }

        cols.push(
            {
                id: "subjects",
                header: "Entered",
                align: "center",
                cell: ({ row }) => (
                    <span className="tabular-nums text-black/60 whitespace-nowrap">
                        {row.subjectsEntered} / {row.totalSubjects}
                    </span>
                )
            },
            {
                id: "resultStatus",
                header: "Result",
                align: "center",
                sortable: true,
                accessorKey: "resultStatus",
                cell: ({ row }) => {
                    const meta = getResultStatusMeta(row.resultStatus);
                    return <DataTable.StatusBadge status={meta.label} variant={meta.variant} />;
                }
            }
        );

        return cols;
    }, [displayMode]);

    const getRowActions = (row: ClassReportCardStudent): Action[] => [
        {
            label: "View & Print Report Card",
            icon: <ScrollText size={14} />,
            onClick: () => onPreview(row.studentId)
        }
    ];

    return (
        <DataTable<ClassReportCardStudent>
            tableId="exams-report-cards-table"
            data={students}
            columns={columns}
            isLoading={isLoading}
            getRowId={(r) => `rc-${r.studentId}`}
            actions={getRowActions}
            searchPlaceholder="Search student..."
            emptyState={{
                title: "No report card data yet.",
                description: "Enter marks for scheduled subjects to view class rankings."
            }}
        />
    );
}
