"use client";

import React, { useMemo } from "react";
import { Building2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import { ReportHeader } from "../components/shared/ReportHeader";
import { ReportKpiStrip } from "../components/shared/ReportKpiStrip";
import { downloadReportCsv } from "../lib/csvDownload";

function FinancialReportContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        needsSchoolSelection
    } = useOperationsSchoolContext();
    const params = isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {};

    const { data, isLoading } = useQuery<any>({
        queryKey: ["reports", "financial", activeSchoolId],
        queryFn: async () => (await ApiClient.get(`${BASE_URL}/reports/financial`, { params })).data?.data,
        enabled: Boolean(activeSchoolId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const columns: DataTableColumn<any>[] = useMemo(
        () => [
            { id: "mode", header: "Payment Mode", isAlwaysVisible: true, accessorKey: "mode" },
            { id: "count", header: "Transactions", align: "center", cell: ({ row }) => <span className="tabular-nums">{row.count}</span> },
            { id: "amount", header: "Collected", align: "right", cell: ({ row }) => <span className="tabular-nums font-semibold">₹{Number(row.amount).toLocaleString("en-IN")}</span> }
        ],
        []
    );

    const kpis = data?.kpis || { totalBilled: 0, totalCollected: 0, totalBalance: 0, totalPayrollPaid: 0 };

    return (
        <div className="space-y-6">
            <ReportHeader
                title="Financial Report"
                subtitle="Fee collections, pending balances, payment modes, and payroll payout totals."
                isSuperAdmin={isSuperAdmin}
                schools={schools}
                selectedSchoolSlug={selectedSchoolSlug}
                onSelectSchool={setSelectedSchoolSlug}
                activeSchoolId={activeSchoolId}
                onExportCsv={() =>
                    downloadReportCsv(`${BASE_URL}/reports/financial`, "financial-report.csv", {
                        params: { ...params, format: "csv" }
                    })
                }
            />
            {needsSchoolSelection ? (
                <div className="rounded-xl border border-dashed border-light-border bg-neutral-50/50 py-16 text-center">
                    <Building2 size={28} className="mx-auto text-black/25 mb-2" />
                    <p className="text-sm font-semibold text-black/70">Select a school campus</p>
                </div>
            ) : (
                <>
                    <ReportKpiStrip
                        items={[
                            { label: "Total Billed", value: `₹${kpis.totalBilled.toLocaleString("en-IN")}` },
                            { label: "Collected", value: `₹${kpis.totalCollected.toLocaleString("en-IN")}` },
                            { label: "Pending Balance", value: `₹${kpis.totalBalance.toLocaleString("en-IN")}` },
                            { label: "Payroll Paid", value: `₹${kpis.totalPayrollPaid.toLocaleString("en-IN")}` }
                        ]}
                    />
                    <div className="p-5 rounded-xl border border-light-border bg-white">
                        <h3 className="text-sm font-bold text-black mb-4">Monthly Fee Collection Trend</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data?.monthlyTrend || []}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                                    <XAxis dataKey="month" fontSize={11} />
                                    <YAxis fontSize={11} />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="collected" stroke="#111111" fill="#e5e5e5" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <DataTable<any>
                        tableId="financial-modes-table"
                        data={data?.byPaymentMode || []}
                        columns={columns}
                        isLoading={isLoading}
                        getRowId={(r) => r.mode}
                        emptyState={{ title: "No fee transactions yet", description: "Collected fees will summarize here." }}
                    />
                </>
            )}
        </div>
    );
}

export default function FinancialReportPage() {
    return (
        <RouteGuard permission="report.financial">
            <FinancialReportContent />
        </RouteGuard>
    );
}
