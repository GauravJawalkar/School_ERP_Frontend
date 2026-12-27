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

function AttendanceReportContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        needsSchoolSelection
    } = useOperationsSchoolContext();
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const params = {
        ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}),
        ...(fromDate ? { fromDate } : {}),
        ...(toDate ? { toDate } : {})
    };

    const { data, isLoading } = useQuery<any>({
        queryKey: ["reports", "attendance", activeSchoolId, fromDate, toDate],
        queryFn: async () => (await ApiClient.get(`${BASE_URL}/reports/attendance`, { params })).data?.data,
        enabled: Boolean(activeSchoolId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const columns: DataTableColumn<any>[] = useMemo(
        () => [
            { id: "studentName", header: "Student", isAlwaysVisible: true, accessorKey: "studentName" },
            { id: "className", header: "Class", accessorKey: "className" },
            { id: "present", header: "Present", align: "center", cell: ({ row }) => <span className="tabular-nums">{row.present}/{row.total}</span> },
            { id: "attendancePct", header: "Attendance %", align: "right", cell: ({ row }) => <span className="tabular-nums font-bold text-rose-600">{row.attendancePct}%</span> }
        ],
        []
    );

    const kpis = data?.kpis || { totalMarked: 0, totalPresent: 0, overallPct: 0, belowThresholdCount: 0 };

    return (
        <div className="space-y-6">
            <ReportHeader
                title="Attendance Report"
                subtitle="Class-wise attendance percentages and students below 75%."
                isSuperAdmin={isSuperAdmin}
                schools={schools}
                selectedSchoolSlug={selectedSchoolSlug}
                onSelectSchool={setSelectedSchoolSlug}
                activeSchoolId={activeSchoolId}
                onExportCsv={() =>
                    downloadReportCsv(`${BASE_URL}/reports/attendance`, "attendance-report.csv", {
                        params: { ...params, format: "csv" }
                    })
                }
                extraFilters={
                    <div className="flex items-center gap-1.5">
                        <input
                            type="date"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                            className="h-9 px-2.5 rounded-lg border border-light-border bg-white text-xs tabular-nums"
                        />
                        <input
                            type="date"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                            className="h-9 px-2.5 rounded-lg border border-light-border bg-white text-xs tabular-nums"
                        />
                    </div>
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
                            { label: "Total Marked", value: kpis.totalMarked },
                            { label: "Present / Late / Half", value: kpis.totalPresent },
                            { label: "Overall Attendance", value: `${kpis.overallPct}%` },
                            { label: "Below 75%", value: kpis.belowThresholdCount }
                        ]}
                    />
                    <div className="p-5 rounded-xl border border-light-border bg-white">
                        <h3 className="text-sm font-bold text-black mb-4">Attendance % by Class</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data?.byClass || []}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                                    <XAxis dataKey="className" fontSize={11} />
                                    <YAxis fontSize={11} domain={[0, 100]} />
                                    <Tooltip />
                                    <Bar dataKey="attendancePct" fill="#111111" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <DataTable<any>
                        tableId="chronic-absentees-table"
                        title="Students Below 75% Attendance"
                        data={data?.belowThreshold || []}
                        columns={columns}
                        isLoading={isLoading}
                        getRowId={(r) => r.studentId}
                        emptyState={{ title: "No attendance alerts", description: "All students are at or above 75%." }}
                    />
                </>
            )}
        </div>
    );
}

export default function AttendanceReportPage() {
    return (
        <RouteGuard permission="report.attendance">
            <AttendanceReportContent />
        </RouteGuard>
    );
}
