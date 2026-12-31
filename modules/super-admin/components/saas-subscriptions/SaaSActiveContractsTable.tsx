"use client";

import React, { useMemo, useState } from "react";
import { Globe, Mail, Sliders, FileText } from "lucide-react";
import SaaSContractDrawer from "./SaaSContractDrawer";
import { DataTable, DataTableColumn, FilterTabOption, ServerSideTableConfig } from "@/shared_components/Commons/DataTable";
import { Action } from "@/interfaces/interface";

interface Contract {
    contractId: string;
    instituteId: number;
    schoolName: string;
    schoolSlug: string;
    tierName: string;
    billingCycle: string;
    price: number;
    billingStatus: string;
    startDate: string;
    renewalDate: string;
    lastPaymentTxId?: string;
}

interface SaaSActiveContractsTableProps {
    contracts: Contract[];
    plans: any[];
    onUpdateContract: (payload: any) => Promise<any> | void;
    onTriggerEmailAlert: (instituteId: number, schoolName: string) => void;
    activeStatus?: string;
    serverSide?: ServerSideTableConfig;
}

const getPlanStyles = (tier: string = "") => {
    if (tier.toLowerCase().includes("enterprise")) {
        return "bg-neutral-100 text-black border-neutral-200";
    } else if (
        tier.toLowerCase().includes("premium") ||
        tier.toLowerCase().includes("growth")
    ) {
        return "bg-black text-white border-black/90";
    } else {
        return "bg-gray-50 text-black/60 border-light-border";
    }
};

const CONTRACT_FILTERS: FilterTabOption<Contract>[] = [
    { label: "All", value: "ALL" },
    { label: "Active", value: "ACTIVE" },
    { label: "Overdue", value: "OVERDUE" },
    { label: "Suspended", value: "SUSPENDED" }
];

export default function SaaSActiveContractsTable({
    contracts = [],
    plans = [],
    onUpdateContract,
    onTriggerEmailAlert,
    activeStatus,
    serverSide
}: SaaSActiveContractsTableProps) {
    const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    const safeContracts = Array.isArray(contracts) ? contracts : [];

    const formatContractDate = (value?: string) =>
        value
            ? new Date(value).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric"
              })
            : "N/A";

    const columns: DataTableColumn<Contract>[] = useMemo(
        () => [
            {
                id: "client",
                header: "Client Institute",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "schoolName",
                cell: ({ row: contract }) => (
                    <div>
                        <span className="font-semibold text-black text-xs block tracking-normal capitalize">
                            {contract.schoolName}
                        </span>
                        <span className="text-[11px] text-black/45 font-medium flex items-center gap-1 mt-0.5 lowercase">
                            <Globe size={11} className="text-black/30 shrink-0" />
                            {contract.schoolSlug || "school"}.layernlooms.com
                        </span>
                    </div>
                )
            },
            {
                id: "plan",
                header: "Assigned Plan",
                sortable: true,
                accessorKey: "tierName",
                cell: ({ row: contract }) => (
                    <span
                        className={`inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPlanStyles(
                            contract.tierName
                        )}`}
                    >
                        {contract.tierName}
                    </span>
                )
            },
            {
                id: "price",
                header: "Recurring Contract Fee",
                sortable: true,
                accessorKey: "price",
                cell: ({ row: contract }) => (
                    <div className="flex flex-col">
                        <span className="font-bold text-xs text-black tabular-nums">
                            ₹{(contract.price || 0).toLocaleString("en-IN")}
                        </span>
                        <span className="text-[10px] text-black/45 font-medium capitalize">
                            Billing cycle: {(contract.billingCycle || "MONTHLY").toLowerCase()}
                        </span>
                    </div>
                )
            },
            {
                id: "span",
                header: "Contract Span",
                sortable: true,
                accessorKey: "renewalDate",
                cell: ({ row: contract }) => (
                    <div className="flex flex-col gap-0.5 text-black/80 font-medium tabular-nums">
                        <span>Start: {formatContractDate(contract.startDate)}</span>
                        <span className="text-[10px] text-black/45">
                            Renewal: {formatContractDate(contract.renewalDate)}
                        </span>
                    </div>
                )
            },
            {
                id: "status",
                header: "Billing Health",
                align: "center",
                sortable: true,
                accessorKey: "billingStatus",
                cell: ({ row: contract }) => {
                    const status = (contract.billingStatus || "ACTIVE").toUpperCase();
                    if (status === "ACTIVE") {
                        return (
                            <DataTable.StatusBadge
                                status="Good Standing"
                                variant="active"
                            />
                        );
                    }
                    if (status === "OVERDUE") {
                        return (
                            <DataTable.StatusBadge
                                status="Delinquent Alert"
                                variant="warning"
                            />
                        );
                    }
                    if (status === "SUSPENDED") {
                        return (
                            <DataTable.StatusBadge
                                status="Account Suspended"
                                variant="suspended"
                            />
                        );
                    }
                    return <DataTable.StatusBadge status={status} variant="neutral" />;
                }
            }
        ],
        []
    );

    const getRowActions = (contract: Contract): Action[] => [
        {
            label: "Trigger Email Alert",
            icon: <Mail size={14} />,
            onClick: () => onTriggerEmailAlert(contract.instituteId, contract.schoolName)
        },
        {
            label: "Override Contract",
            icon: <Sliders size={14} />,
            onClick: () => {
                setSelectedContract(contract);
                setIsDrawerOpen(true);
            }
        }
    ];

    return (
        <>
            <DataTable<Contract>
                title="Active Client Subscription Contracts"
                subtitle="Audit financial commitments, pricing contracts, and renewal states"
                data={safeContracts}
                columns={columns}
                tableId="saas-active-contracts-table"
                getRowId={(row) => row.contractId}
                searchPlaceholder="Search active client contracts..."
                searchKeys={["schoolName", "tierName", "schoolSlug"]}
                filterTabs={CONTRACT_FILTERS}
                activeFilter={activeStatus}
                filterKey="billingStatus"
                serverSide={serverSide}
                actions={getRowActions}
                actionColumnHeader="Action"
                footerText="SaaS Contracts Registry"
                emptyState={{
                    icon: <FileText size={24} className="text-black/20" />,
                    title: "No contracts match your search parameters.",
                    description: "Try clearing your search or status filter."
                }}
                pagination={{ pageSize: 15 }}
            />

            <SaaSContractDrawer
                contract={selectedContract}
                plans={plans}
                isOpen={isDrawerOpen}
                onClose={() => {
                    setIsDrawerOpen(false);
                    setSelectedContract(null);
                }}
                onSave={onUpdateContract}
            />
        </>
    );
}
