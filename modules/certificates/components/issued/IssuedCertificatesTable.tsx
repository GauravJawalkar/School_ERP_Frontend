"use client";

import React, { useMemo } from "react";
import { Ban, Plus, Printer } from "lucide-react";
import {
    DataTable,
    DataTableColumn,
    DataTableStatusBadge,
    ServerSideTableConfig
} from "@/shared_components/Commons/DataTable";
import type { Action } from "@/interfaces/interface";
import { CERTIFICATE_TYPE_LABELS } from "../../constants/certificatePlaceholders";
import type { IssuedCertificateRow } from "../../types/certificates.types";

interface IssuedCertificatesTableProps {
    certificates: IssuedCertificateRow[];
    isLoading: boolean;
    canGenerate: boolean;
    onViewPrint: (id: number) => void;
    onRevoke: (row: IssuedCertificateRow) => void;
    onIssueNew: () => void;
    serverSide?: ServerSideTableConfig;
}

export default function IssuedCertificatesTable({
    certificates,
    isLoading,
    canGenerate,
    onViewPrint,
    onRevoke,
    onIssueNew,
    serverSide
}: IssuedCertificatesTableProps) {
    const columns: DataTableColumn<IssuedCertificateRow>[] = useMemo(
        () => [
            {
                id: "certificateNo",
                header: "Certificate No",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "certificateNo",
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-black text-xs tabular-nums">
                            {row.certificateNo}
                        </p>
                        <p className="text-[11px] text-black/50 truncate mt-0.5">{row.title}</p>
                    </div>
                )
            },
            {
                id: "studentName",
                header: "Student",
                sortable: true,
                accessorKey: "studentName",
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-black text-xs">{row.studentName}</p>
                        <p className="text-[11px] text-black/50 tabular-nums mt-0.5">
                            {row.className
                                ? `${row.className}${row.sectionName ? ` - ${row.sectionName}` : ""}`
                                : "—"}
                            {row.admissionNo ? ` · Adm #${row.admissionNo}` : ""}
                        </p>
                    </div>
                )
            },
            {
                id: "certificateType",
                header: "Type",
                sortable: true,
                accessorKey: "certificateType",
                cell: ({ row }) => (
                    <span className="px-2 py-0.5 rounded-full border border-light-border bg-neutral-50 text-[11px] font-medium text-black/80 whitespace-nowrap">
                        {CERTIFICATE_TYPE_LABELS[row.certificateType] || row.certificateType}
                    </span>
                )
            },
            {
                id: "purpose",
                header: "Purpose",
                accessorKey: "purpose",
                cell: ({ row }) => (
                    <span className="text-xs text-black/70 line-clamp-1">
                        {row.purpose || "—"}
                    </span>
                )
            },
            {
                id: "issuedDate",
                header: "Issued On",
                sortable: true,
                accessorKey: "issuedDate",
                cell: ({ row }) => (
                    <span className="text-xs text-black/70 tabular-nums whitespace-nowrap">
                        {row.issuedDate}
                    </span>
                )
            },
            {
                id: "status",
                header: "Status",
                sortable: true,
                accessorKey: "status",
                cell: ({ row }) => (
                    <div>
                        <DataTableStatusBadge
                            status={row.status === "ISSUED" ? "Issued" : "Revoked"}
                            variant={row.status === "ISSUED" ? "approved" : "rejected"}
                        />
                        {row.status === "REVOKED" && row.revokeReason && (
                            <p className="text-[10px] text-rose-600 mt-0.5 line-clamp-1 max-w-[160px]">
                                {row.revokeReason}
                            </p>
                        )}
                    </div>
                )
            }
        ],
        []
    );

    const getActions = (row: IssuedCertificateRow): Action[] => {
        const items: Action[] = [
            {
                label: "View / Print",
                icon: <Printer size={14} />,
                onClick: () => onViewPrint(row.id)
            }
        ];
        if (canGenerate && row.status === "ISSUED") {
            items.push({
                label: "Revoke Certificate",
                icon: <Ban size={14} />,
                danger: true,
                onClick: () => onRevoke(row)
            });
        }
        return items;
    };

    return (
        <DataTable<IssuedCertificateRow>
            data={certificates}
            columns={columns}
            tableId="issued_certificates_table"
            getRowId={(row) => row.id}
            isLoading={isLoading}
            searchable
            searchPlaceholder="Search certificate no, student, title..."
            serverSide={serverSide}
            actions={getActions}
            primaryAction={
                canGenerate
                    ? {
                          label: "Issue Certificate",
                          icon: <Plus size={14} />,
                          onClick: onIssueNew
                      }
                    : undefined
            }
            emptyState={{
                title: "No certificates issued yet",
                description: canGenerate
                    ? "Issue a Bonafide, Character, or Transfer Certificate to a student."
                    : "Certificates issued to you will appear here."
            }}
        />
    );
}
