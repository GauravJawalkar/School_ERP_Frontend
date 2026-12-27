"use client";

import React, { useMemo } from "react";
import { Users } from "lucide-react";
import { StaffMember } from "../../types/settings.types";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";

interface FacultyTableProps {
    staff: StaffMember[];
}

export default function FacultyTable({ staff = [] }: FacultyTableProps) {
    const columns: DataTableColumn<StaffMember>[] = useMemo(
        () => [
            {
                id: "member",
                header: "Faculty Member",
                isAlwaysVisible: true,
                sortable: true,
                accessorFn: (row) => `${row.firstName || ""} ${row.lastName || ""}`.trim(),
                cell: ({ row }) => (
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-neutral-100 text-black font-bold flex items-center justify-center border border-neutral-200 select-none text-[10px] shrink-0">
                            {row.firstName ? row.firstName[0] : ""}
                            {row.lastName ? row.lastName[0] : ""}
                        </div>
                        <span className="font-bold text-black">
                            {row.firstName} {row.lastName}
                        </span>
                    </div>
                )
            },
            {
                id: "designation",
                header: "Primary Designation",
                sortable: true,
                accessorKey: "designation",
                cell: ({ row }) => (
                    <span className="font-semibold text-black/85 uppercase text-[10px] tracking-wider">
                        {row.designation || "Faculty"}
                    </span>
                )
            },
            {
                id: "department",
                header: "Department",
                sortable: true,
                accessorKey: "department",
                cell: ({ row }) => (
                    <span className="font-semibold text-black/60 uppercase text-[10px] tracking-wider">
                        {row.department || "General Administration"}
                    </span>
                )
            },
            {
                id: "joiningDate",
                header: "Joining Date",
                align: "right",
                sortable: true,
                accessorKey: "joiningDate",
                cell: ({ row }) => (
                    <span className="font-medium text-black/75 tabular-nums">
                        {row.joiningDate
                            ? new Date(row.joiningDate).toLocaleDateString()
                            : "N/A"}
                    </span>
                )
            }
        ],
        []
    );

    return (
        <DataTable<StaffMember>
            data={staff}
            columns={columns}
            tableId="settings-faculty-table"
            getRowId={(row, index) => (row.id ? `staff-${row.id}` : `staff-idx-${index}`)}
            searchPlaceholder="Search faculty by name, designation or department..."
            searchKeys={["firstName", "lastName", "designation", "department"]}
            footerText="Campus Faculty Roster"
            emptyState={{
                icon: <Users size={24} className="text-black/20" />,
                title: "No campus staff members registered in this profile query.",
                description: "Staff records linked to this institute will appear here."
            }}
            pagination={{ pageSize: 15 }}
        />
    );
}
