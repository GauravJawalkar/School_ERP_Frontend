"use client";

import React, { useMemo } from "react";
import { Globe, FileText, Mail, RotateCw } from "lucide-react";
import { DataTable, DataTableColumn, FilterTabOption, ServerSideTableConfig } from "@/shared_components/Commons/DataTable";
import { Action } from "@/interfaces/interface";

interface Transaction {
    invoiceId: string;
    schoolName: string;
    schoolSlug: string;
    amount: number;
    paymentMethod: string;
    status: string;
    invoiceDate: string;
    dueDate: string;
}

interface SaaSTransactionsTableProps {
    transactions: Transaction[];
    onReconcile: (invoiceId: string) => void;
    onResendInvoice: (invoiceId: string, schoolName: string) => void;
    activeStatus?: string;
    serverSide?: ServerSideTableConfig;
}

const TX_FILTER_TABS: FilterTabOption<Transaction>[] = [
    { label: "All", value: "ALL" },
    {
        label: "Paid",
        value: "PAID",
        countFilter: (tx) => tx.status === "PAID"
    },
    {
        label: "Outstanding",
        value: "PENDING",
        countFilter: (tx) => tx.status === "UNPAID" || tx.status === "PENDING"
    },
    {
        label: "Failed",
        value: "FAILED",
        countFilter: (tx) => tx.status === "FAILED"
    }
];

export default function SaaSTransactionsTable({
    transactions = [],
    onReconcile,
    onResendInvoice,
    activeStatus,
    serverSide
}: SaaSTransactionsTableProps) {
    const safeTransactions = Array.isArray(transactions) ? transactions : [];

    const formatTxDate = (value?: string) =>
        value
            ? new Date(value).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric"
              })
            : "N/A";

    const columns: DataTableColumn<Transaction>[] = useMemo(
        () => [
            {
                id: "invoice",
                header: "Invoice ID / Date",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "invoiceId",
                cell: ({ row: tx }) => (
                    <div className="space-y-0.5">
                        <span className="font-bold text-black flex items-center gap-1 uppercase tracking-tight tabular-nums">
                            <FileText size={11} className="text-black/30 shrink-0" />
                            {tx.invoiceId}
                        </span>
                        <span className="text-[10px] text-black/45 font-medium block tabular-nums">
                            Issued: {formatTxDate(tx.invoiceDate)}
                        </span>
                    </div>
                )
            },
            {
                id: "client",
                header: "Client Institute",
                sortable: true,
                accessorKey: "schoolName",
                cell: ({ row: tx }) => (
                    <div>
                        <span className="font-semibold text-black text-xs block tracking-tight">
                            {tx.schoolName}
                        </span>
                        <span className="text-[11px] text-black/45 font-medium flex items-center gap-1 mt-0.5 lowercase">
                            <Globe size={11} className="text-black/30 shrink-0" />
                            {tx.schoolSlug || "school"}.layernlooms.com
                        </span>
                    </div>
                )
            },
            {
                id: "amount",
                header: "Statement Value",
                sortable: true,
                accessorKey: "amount",
                cell: ({ row: tx }) => (
                    <span className="font-bold text-xs text-black tabular-nums">
                        ₹{(tx.amount || 0).toLocaleString("en-IN")}
                    </span>
                )
            },
            {
                id: "method",
                header: "Gateway Method",
                sortable: true,
                accessorKey: "paymentMethod",
                cell: ({ row: tx }) => (
                    <span className="font-semibold text-black/65 capitalize text-[10px] border border-light-border bg-gray-50 px-2 py-0.5 rounded-md">
                        {(tx.paymentMethod || "MANUAL").replace(/_/g, " ").toLowerCase()}
                    </span>
                )
            },
            {
                id: "dueDate",
                header: "Due Milestone",
                sortable: true,
                accessorKey: "dueDate",
                cell: ({ row: tx }) => (
                    <span className="font-medium text-black/80 tabular-nums">
                        {formatTxDate(tx.dueDate)}
                    </span>
                )
            },
            {
                id: "status",
                header: "Settlement Health",
                align: "center",
                sortable: true,
                accessorKey: "status",
                cell: ({ row: tx }) => {
                    const statusLabel =
                        tx.status === "PAID"
                            ? "Cleared & Settled"
                            : tx.status === "UNPAID" || tx.status === "PENDING"
                            ? "Outstanding"
                            : "Failed Payment";
                    const variant =
                        tx.status === "PAID"
                            ? "active"
                            : tx.status === "UNPAID" || tx.status === "PENDING"
                            ? "warning"
                            : "inactive";
                    return <DataTable.StatusBadge status={statusLabel} variant={variant} />;
                }
            }
        ],
        []
    );

    const getRowActions = (tx: Transaction): Action[] => {
        const actions: Action[] = [
            {
                label: "Resend Statement Email",
                icon: <Mail size={14} />,
                onClick: () => onResendInvoice(tx.invoiceId, tx.schoolName)
            }
        ];
        if (tx.status !== "PAID") {
            actions.push({
                label: "Mark as Settled",
                icon: <RotateCw size={14} />,
                onClick: () => onReconcile(tx.invoiceId)
            });
        }
        return actions;
    };

    return (
        <DataTable<Transaction>
            title="Global Statement Ledger"
            subtitle="Audit payments, issue statements, and manage account balances"
            data={safeTransactions}
            columns={columns}
            tableId="saas-transactions-table"
            getRowId={(row) => row.invoiceId}
            searchPlaceholder="Search invoice ID or school..."
            searchKeys={["schoolName", "invoiceId", "schoolSlug"]}
            filterTabs={TX_FILTER_TABS}
            activeFilter={activeStatus}
            serverSide={serverSide}
            filterFn={(row, activeFilter) => {
                if (activeFilter === "PENDING") {
                    return row.status === "UNPAID" || row.status === "PENDING";
                }
                return row.status === activeFilter;
            }}
            actions={getRowActions}
            actionColumnHeader="Controls"
            footerText="SaaS Billing Ledger"
            emptyState={{
                icon: <FileText size={24} className="text-black/20" />,
                title: "No transaction logs match your query parameters.",
                description: "Try clearing your search or status filter."
            }}
            pagination={{ pageSize: 15 }}
        />
    );
}
