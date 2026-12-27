"use client";

import React, { useMemo, useState } from "react";
import { Building2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
    BarChart,
    Bar,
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

function AcademicReportContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        needsSchoolSelection
    } = useOperationsSchoolContext();
    const [classId, setClassId] = useState("");

    const params = {
        ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}),
        ...(classId ? { classId: Number(classId) } : {})
    };

    const { data, isLoading } = useQuery<any>({
        queryKey: ["reports", "academic", activeSchoolId, classId],
        queryFn: async () => (await ApiClient.get(`${BASE_URL}/reports/academic`, { params })).data?.data,
        enabled: Boolean(activeSchoolId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const columns: DataTableColumn<any>[] = useMemo(
        () => [
            { id: "examName", header: "Exam", isAlwaysVisible: true, accessorKey: "examName" },
            { id: "className", header: "Class", accessorKey: "className" },
            { id: "totalEntries", header: "Entries", align: "center", cell: ({ row }) => <span className="tabular-nums">{row.totalEntries}</span> },
            { id: "passed", header: "Passed", align: "center", cell: ({ row }) => <span className="tabular-nums text-emerald-700 font-semibold">{row.passed}</span> },
            { id: "failed", header: "Failed", align: "center", cell: ({ row }) => <span className="tabular-nums text-rose-600 font-semibold">{row.failed}</span> },
            { id: "avgPercentage", header: "Avg %", align: "right", cell: ({ row }) => <span className="tabular-nums font-semibold">{row.avgPercentage}%</span> },
            { id: "passRate", header: "Pass Rate", align: "right", cell: ({ row }) => <span className="tabular-nums font-bold">{row.passRate}%</span> }
        ],
        []
    );

    const kpis = data?.kpis || { totalEntries: 0, passed: 0, failed: 0, overallPassRate: 0, groups: 0 };

    return (
        <div className="space-y-6">
            <ReportHeader
                title="Academic Report"
                subtitle="Exam pass rates, class averages, and performance breakdown."
                isSuperAdmin={isSuperAdmin}
                schools={schools}
                selectedSchoolSlug={selectedSchoolSlug}
                onSelectSchool={setSelectedSchoolSlug}
                activeSchoolId={activeSchoolId}
                onExportCsv={() =>
                    downloadReportCsv(`${BASE_URL}/reports/academic`, "academic-report.csv", {
                        params: { ...params, format: "csv" }
                    })
                }
                extraFilters={
                    <select
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                    >
                        <option value="">All Classes</option>
                        {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                                Class {c.className}
                            </option>
                        ))}
                    </select>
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
                            { label: "Total Marks Entries", value: kpis.totalEntries },
                            { label: "Passed", value: kpis.passed },
                            { label: "Failed", value: kpis.failed },
                            { label: "Overall Pass Rate", value: `${kpis.overallPassRate}%` }
                        ]}
                    />
                    <div className="p-5 rounded-xl border border-light-border bg-white">
                        <h3 className="text-sm font-bold text-black mb-4">Average % by Exam & Class</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data?.breakdown || []}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                                    <XAxis dataKey="className" fontSize={11} />
                                    <YAxis fontSize={11} domain={[0, 100]} />
                                    <Tooltip />
                                    <Bar dataKey="avgPercentage" fill="#111111" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <DataTable<any>
                        tableId="academic-report-table"
                        data={data?.breakdown || []}
                        columns={columns}
                        isLoading={isLoading}
                        getRowId={(r, i) => `${r.examId}-${r.className}-${i}`}
                        emptyState={{ title: "No exam results yet", description: "Enter marks to view analytics." }}
                    />
                </>
            )}
        </div>
    );
}

export default function AcademicReportPage() {
    return (
        <RouteGuard permission="report.academic">
            <AcademicReportContent />
        </RouteGuard>
    );
}
