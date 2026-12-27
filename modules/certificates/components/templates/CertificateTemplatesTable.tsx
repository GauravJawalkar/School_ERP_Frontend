"use client";

import React, { useMemo } from "react";
import { Pencil, Plus } from "lucide-react";
import {
    DataTable,
    DataTableColumn,
    DataTableStatusBadge
} from "@/shared_components/Commons/DataTable";
import type { Action } from "@/interfaces/interface";
import { CERTIFICATE_TYPE_LABELS } from "../../constants/certificatePlaceholders";
import type { CertificateTemplate } from "../../types/certificates.types";

interface CertificateTemplatesTableProps {
    templates: CertificateTemplate[];
    isLoading: boolean;
    canGenerate: boolean;
    onEdit: (template: CertificateTemplate) => void;
    onCloneDefault: (template: CertificateTemplate) => void;
    onCreate: () => void;
}

export default function CertificateTemplatesTable({
    templates,
    isLoading,
    canGenerate,
    onEdit,
    onCloneDefault,
    onCreate
}: CertificateTemplatesTableProps) {
    const columns: DataTableColumn<CertificateTemplate>[] = useMemo(
        () => [
            {
                id: "name",
                header: "Template Name",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "name",
                cell: ({ row }) => (
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-black text-xs truncate">
                                {row.name}
                            </span>
                            {row.isDefault && (
                                <span className="px-1.5 py-0.5 rounded bg-neutral-100 text-black/60 text-[10px] font-medium shrink-0">
                                    Built-in
                                </span>
                            )}
                        </div>
                        <p className="text-[11px] text-black/50 truncate mt-0.5">{row.title}</p>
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
                id: "preview",
                header: "Body Preview",
                accessorKey: "bodyTemplate",
                cell: ({ row }) => (
                    <p className="text-xs text-black/60 line-clamp-2 max-w-md">
                        {row.bodyTemplate}
                    </p>
                )
            },
            {
                id: "status",
                header: "Status",
                sortable: true,
                accessorKey: "isActive",
                cell: ({ row }) => (
                    <DataTableStatusBadge
                        status={row.isActive ? "Active" : "Inactive"}
                        variant={row.isActive ? "active" : "inactive"}
                    />
                )
            }
        ],
        []
    );

    const getActions = (row: CertificateTemplate): Action[] => {
        if (!canGenerate) return [];
        if (row.isDefault) {
            return [
                {
                    label: "Customize & Save",
                    icon: <Pencil size={14} />,
                    onClick: () => onCloneDefault(row)
                }
            ];
        }
        return [
            {
                label: "Edit Template",
                icon: <Pencil size={14} />,
                onClick: () => onEdit(row)
            }
        ];
    };

    return (
        <DataTable<CertificateTemplate>
            data={templates}
            columns={columns}
            tableId="certificate_templates_table"
            getRowId={(row) => row.id}
            isLoading={isLoading}
            searchable
            searchPlaceholder="Search templates..."
            searchKeys={["name", "title", "certificateType"]}
            actions={canGenerate ? getActions : undefined}
            primaryAction={
                canGenerate
                    ? {
                          label: "New Template",
                          icon: <Plus size={14} />,
                          onClick: onCreate
                      }
                    : undefined
            }
            emptyState={{
                title: "No certificate templates",
                description: "Create a custom template to standardize your school certificates."
            }}
        />
    );
}
