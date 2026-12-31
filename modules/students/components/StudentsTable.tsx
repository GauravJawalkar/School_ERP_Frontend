"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    Eye,
    Pencil,
    ArrowLeftRight,
    TrendingUp,
    UserX,
    UserCheck,
    GraduationCap
} from "lucide-react";
import { DataTable, DataTableColumn, ServerSideTableConfig } from "@/shared_components/Commons/DataTable";
import { usePermission } from "@/hooks/usePermission";
import { Action } from "@/interfaces/interface";
import type { StudentListItem } from "../types/students.types";
import { getStudentInitials, getStudentStatusMeta } from "../lib/students.utils";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

interface StudentsTableProps {
    students: StudentListItem[];
    isLoading?: boolean;
    onEdit: (student: StudentListItem) => void;
    onTransfer: (student: StudentListItem) => void;
    onPromote: (student: StudentListItem) => void;
    onToggleStatus: (student: StudentListItem) => void;
    serverSide?: ServerSideTableConfig;
    toolbarExtra?: React.ReactNode;
}

export default function StudentsTable({
    students = [],
    isLoading = false,
    onEdit,
    onTransfer,
    onPromote,
    onToggleStatus,
    serverSide,
    toolbarExtra
}: StudentsTableProps) {
    const router = useRouter();
    const { can } = usePermission();
    const canUpdate = can("student.update");
    const canPromote = can("student.promote");

    const columns: DataTableColumn<StudentListItem>[] = useMemo(
        () => [
            {
                id: "student",
                header: "Student",
                isAlwaysVisible: true,
                sortable: true,
                accessorFn: (row) => `${row.firstName} ${row.lastName}`,
                cell: ({ row }) => (
                    <div className="flex items-center gap-3 min-w-max">
                        <div className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                            {getStudentInitials(row.firstName, row.lastName)}
                        </div>
                        <div>
                            <Link
                                href={`/students/${row.id}`}
                                className="font-bold text-black hover:underline block whitespace-nowrap"
                            >
                                {row.firstName} {row.lastName}
                            </Link>
                            <span className="text-[10px] text-black/45 font-medium block mt-0.5 tabular-nums whitespace-nowrap">
                                Adm: {row.admissionNo ?? "—"} • Roll: {row.rollNo ?? "—"}
                            </span>
                        </div>
                    </div>
                )
            },
            {
                id: "classSection",
                header: "Class & Section",
                sortable: true,
                accessorFn: (row) => `${row.className || ""} ${row.sectionName || ""}`,
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-semibold text-black/85">
                            {row.className ? formatClassLabel(row.className) : "—"}
                        </span>
                        {row.sectionName && (
                            <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded bg-neutral-100 border border-light-border text-[10px] font-semibold text-black/70">
                                Sec {row.sectionName}
                            </span>
                        )}
                    </div>
                )
            },
            {
                id: "contact",
                header: "Contact",
                cell: ({ row }) => (
                    <div className="space-y-0.5 text-black/70 whitespace-nowrap">
                        <span className="block font-medium">{row.email || "—"}</span>
                        <span className="text-[10px] text-black/45 block tabular-nums">
                            {row.phone || "—"}
                        </span>
                    </div>
                )
            },
            {
                id: "guardian",
                header: "Parent / Guardian",
                cell: ({ row }) => (
                    <div className="space-y-0.5 whitespace-nowrap">
                        <span className="font-medium text-black/80 block">
                            {row.fatherName || row.motherName || "—"}
                        </span>
                        <span className="text-[10px] text-black/45 block tabular-nums">
                            {row.primaryPhone || "—"}
                        </span>
                    </div>
                )
            },
            {
                id: "gender",
                header: "Gender",
                align: "center",
                defaultVisible: false,
                accessorKey: "gender",
                cell: ({ row }) => (
                    <span className="text-[11px] font-medium text-black/65 capitalize whitespace-nowrap">
                        {(row.gender || "").toLowerCase()}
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
                    const meta = getStudentStatusMeta(row.status);
                    return (
                        <DataTable.StatusBadge
                            status={meta.label}
                            variant={meta.variant}
                        />
                    );
                }
            }
        ],
        []
    );

    const getRowActions = (student: StudentListItem): Action[] => {
        const list: Action[] = [
            {
                label: "View Profile",
                icon: <Eye size={14} />,
                onClick: () => router.push(`/students/${student.id}`)
            }
        ];

        if (canUpdate) {
            list.push({
                label: "Edit Details",
                icon: <Pencil size={14} />,
                onClick: () => onEdit(student)
            });
            if (student.status === "ACTIVE") {
                list.push({
                    label: "Transfer Section",
                    icon: <ArrowLeftRight size={14} />,
                    onClick: () => onTransfer(student)
                });
            }
        }

        if (canPromote && student.status === "ACTIVE") {
            list.push({
                label: "Promote / Detain",
                icon: <TrendingUp size={14} />,
                onClick: () => onPromote(student)
            });
        }

        if (canUpdate) {
            const isActive = student.status === "ACTIVE";
            list.push({
                label: isActive ? "Withdraw Student" : "Reactivate Student",
                icon: isActive ? <UserX size={14} /> : <UserCheck size={14} />,
                danger: isActive,
                onClick: () => onToggleStatus(student)
            });
        }

        return list;
    };

    return (
        <DataTable<StudentListItem>
            data={students}
            columns={columns}
            tableId="students-registry-table"
            getRowId={(row) => row.id}
            isLoading={isLoading}
            searchable={Boolean(serverSide)}
            searchPlaceholder="Search name, email, phone, roll or adm #..."
            toolbarExtra={toolbarExtra}
            pagination={serverSide ? undefined : false}
            serverSide={serverSide}
            actions={getRowActions}
            footerText="Student Registry"
            emptyState={{
                icon: <GraduationCap size={26} className="text-black/20" />,
                title: "No students match your current filters.",
                description: "Try clearing the search/class filter or enroll a new student."
            }}
        />
    );
}
