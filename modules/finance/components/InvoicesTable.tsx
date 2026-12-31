"use client";

import React, { useMemo } from "react";
import { IndianRupee, Receipt, Percent } from "lucide-react";
import { DataTable, DataTableColumn, ServerSideTableConfig } from "@/shared_components/Commons/DataTable";
import { usePermission } from "@/hooks/usePermission";
import type { Action } from "@/interfaces/interface";
import type { InvoiceRecord } from "../types/finance.types";
import { formatFinanceDate, formatINR, getInvoiceStatusMeta } from "../lib/finance.utils";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

interface InvoicesTableProps {
    invoices: InvoiceRecord[];
    isLoading?: boolean;
    onCollect: (invoice: InvoiceRecord) => void;
    onWaive: (invoice: InvoiceRecord) => void;
    showStudentColumn?: boolean;
    serverSide?: ServerSideTableConfig;
    searchPlaceholder?: string;
    toolbarExtra?: React.ReactNode;
}

export default function InvoicesTable({
    invoices,
    isLoading = false,
    onCollect,
    onWaive,
    showStudentColumn = false,
    serverSide,
    searchPlaceholder = "Search invoice, student, or installment...",
    toolbarExtra
}: InvoicesTableProps) {
    const { can } = usePermission();
    const canCollect = can("fees.collect");
    const canWaive = can("fees.waiver");

    const columns: DataTableColumn<InvoiceRecord>[] = useMemo(() => {
        const cols: DataTableColumn<InvoiceRecord>[] = [
            {
                id: "invoiceNo",
                header: "Invoice No",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "invoiceNo",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black tabular-nums block">
                            {row.invoiceNo}
                        </span>
                        <span className="text-[10px] text-black/45 block">
                            {row.installmentName}
                        </span>
                    </div>
                )
            }
        ];

        if (showStudentColumn) {
            cols.push({
                id: "student",
                header: "Student",
                sortable: true,
                accessorFn: (row) => row.studentName || "",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-semibold text-black block">
                            {row.studentName || `Student #${row.studentId}`}
                        </span>
                        <span className="text-[10px] text-black/45 tabular-nums block">
                            {row.className ? formatClassLabel(row.className) : "—"}
                            {row.sectionName ? ` • Sec ${row.sectionName}` : ""}
                        </span>
                    </div>
                )
            });
        }

        cols.push(
            {
                id: "dueDate",
                header: "Due Date",
                sortable: true,
                accessorKey: "dueDate",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="tabular-nums text-black/80 font-medium block">
                            {formatFinanceDate(row.dueDate)}
                        </span>
                        {row.overdueDays > 0 && row.status !== "PAID" && row.status !== "CANCELLED" && (
                            <span className="text-[10px] font-semibold text-rose-600 tabular-nums block">
                                {row.overdueDays}d overdue
                            </span>
                        )}
                    </div>
                )
            },
            {
                id: "totalAmount",
                header: "Total",
                align: "right",
                sortable: true,
                accessorFn: (row) => Number(row.totalAmount) + Number(row.lateFine || 0),
                cell: ({ row }) => (
                    <div className="text-right whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-black block">
                            {formatINR(Number(row.totalAmount) + Number(row.lateFine || 0))}
                        </span>
                        {Number(row.lateFine || 0) > 0 && (
                            <span className="text-[10px] text-amber-700 block">
                                incl. {formatINR(row.lateFine)} fine
                            </span>
                        )}
                    </div>
                )
            },
            {
                id: "paidAmount",
                header: "Paid",
                align: "right",
                sortable: true,
                accessorFn: (row) => Number(row.paidAmount),
                cell: ({ row }) => (
                    <span className="font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                        {formatINR(row.paidAmount)}
                    </span>
                )
            },
            {
                id: "balanceAmount",
                header: "Balance",
                align: "right",
                sortable: true,
                accessorFn: (row) => Number(row.balanceAmount),
                cell: ({ row }) => {
                    const bal = Number(row.balanceAmount);
                    return (
                        <div className="text-right whitespace-nowrap tabular-nums">
                            <span
                                className={`font-bold block ${
                                    bal > 0 ? "text-rose-700" : "text-black/45"
                                }`}
                            >
                                {formatINR(bal)}
                            </span>
                            {row.additionalSuggestedFine > 0 && (
                                <span className="text-[10px] text-amber-700 block">
                                    +{formatINR(row.additionalSuggestedFine)} est. fine
                                </span>
                            )}
                        </div>
                    );
                }
            },
            {
                id: "status",
                header: "Status",
                align: "center",
                sortable: true,
                accessorKey: "status",
                cell: ({ row }) => {
                    const meta = getInvoiceStatusMeta(row.status);
                    return (
                        <DataTable.StatusBadge
                            status={meta.label}
                            variant={meta.variant}
                        />
                    );
                }
            }
        );

        return cols;
    }, [showStudentColumn]);

    const getRowActions = (inv: InvoiceRecord): Action[] => {
        const actions: Action[] = [];
        const isCollectible =
            inv.status !== "PAID" && inv.status !== "CANCELLED" && Number(inv.balanceAmount) > 0;

        if (isCollectible && canCollect) {
            actions.push({
                label: inv.status === "PARTIAL" ? "Collect Balance" : "Collect Payment",
                icon: <IndianRupee size={14} />,
                onClick: () => onCollect(inv)
            });
        }
        if (isCollectible && canWaive) {
            actions.push({
                label: "Apply Waiver",
                icon: <Percent size={14} />,
                onClick: () => onWaive(inv)
            });
        }
        if (!isCollectible) {
            actions.push({
                label: inv.status === "PAID" ? "Fully Cleared" : "No Actions",
                icon: <Receipt size={14} />,
                onClick: () => {}
            });
        }
        return actions;
    };

    return (
        <DataTable<InvoiceRecord>
            tableId={showStudentColumn ? "finance-all-invoices" : "finance-student-invoices"}
            data={invoices}
            columns={columns}
            isLoading={isLoading}
            getRowId={(row) => `inv-${row.id}`}
            searchPlaceholder={searchPlaceholder}
            toolbarExtra={toolbarExtra}
            serverSide={serverSide}
            actions={(row) => getRowActions(row)}
            emptyState={{ title: "No invoices match your filters." }}
        />
    );
}
