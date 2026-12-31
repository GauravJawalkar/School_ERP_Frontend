"use client";

import React, { useMemo } from "react";
import { CalendarClock, Pencil, Trash2 } from "lucide-react";
import { DataTable, DataTableColumn, ServerSideTableConfig } from "@/shared_components/Commons/DataTable";
import { usePermission } from "@/hooks/usePermission";
import type { Action } from "@/interfaces/interface";
import type { ExamRecord } from "../../types/exams.types";
import {
    formatExamDate,
    formatExamTypeLabel,
    getExamStatusMeta
} from "../../lib/exams.utils";

interface ExamsTableProps {
    exams: ExamRecord[];
    isLoading?: boolean;
    onEdit: (exam: ExamRecord) => void;
    onManageSchedules: (exam: ExamRecord) => void;
    onDelete: (exam: ExamRecord) => void;
    serverSide?: ServerSideTableConfig;
}

export default function ExamsTable({
    exams,
    isLoading = false,
    onEdit,
    onManageSchedules,
    onDelete,
    serverSide
}: ExamsTableProps) {
    const { can } = usePermission();
    const canUpdate = can("exam.update");
    const canDelete = can("exam.delete");

    const columns: DataTableColumn<ExamRecord>[] = useMemo(
        () => [
            {
                id: "name",
                header: "Exam",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "name",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">{row.name}</span>
                        <span className="text-[10px] text-black/45 block">
                            {row.academicYearName} • {formatExamTypeLabel(row.examType)}
                        </span>
                    </div>
                )
            },
            {
                id: "dates",
                header: "Schedule Window",
                sortable: true,
                accessorKey: "startDate",
                cell: ({ row }) => (
                    <span className="tabular-nums text-black/75 font-medium whitespace-nowrap">
                        {formatExamDate(row.startDate)} – {formatExamDate(row.endDate)}
                    </span>
                )
            },
            {
                id: "resultDisplayMode",
                header: "Display Mode",
                align: "center",
                cell: ({ row }) => (
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border border-light-border bg-neutral-50 text-black/75 whitespace-nowrap">
                        {row.resultDisplayMode === "GRADE"
                            ? "Grade Only"
                            : row.resultDisplayMode === "PERCENTAGE"
                              ? "Percentage Only"
                              : "Grade & %"}
                    </span>
                )
            },
            {
                id: "subjects",
                header: "Subjects (Pub / Total)",
                align: "center",
                cell: ({ row }) => (
                    <span className="tabular-nums font-semibold text-black/80 whitespace-nowrap">
                        {row.publishedScheduleCount} / {row.scheduleCount}
                    </span>
                )
            },
            {
                id: "status",
                header: "Status",
                align: "center",
                sortable: true,
                accessorKey: "status",
                cell: ({ row }) => {
                    const meta = getExamStatusMeta(row.status);
                    return <DataTable.StatusBadge status={meta.label} variant={meta.variant} />;
                }
            }
        ],
        []
    );

    const getRowActions = (exam: ExamRecord): Action[] => {
        const list: Action[] = [
            {
                label: "Manage Schedules",
                icon: <CalendarClock size={14} />,
                onClick: () => onManageSchedules(exam)
            }
        ];
        if (canUpdate) {
            list.push({
                label: "Edit Exam",
                icon: <Pencil size={14} />,
                onClick: () => onEdit(exam)
            });
        }
        if (canDelete) {
            list.push({
                label: "Delete Exam",
                icon: <Trash2 size={14} />,
                danger: true,
                onClick: () => onDelete(exam)
            });
        }
        return list;
    };

    return (
        <DataTable<ExamRecord>
            tableId="exams-list-table"
            data={exams}
            columns={columns}
            isLoading={isLoading}
            getRowId={(r) => `exam-${r.id}`}
            actions={getRowActions}
            searchPlaceholder="Search exams..."
            serverSide={serverSide}
            emptyState={{
                title: "No exams created yet.",
                description: "Create an exam such as Unit Test, Mid-Term, or Final Exam."
            }}
        />
    );
}
