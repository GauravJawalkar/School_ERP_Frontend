"use client";

import React, { useMemo } from "react";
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

function StudentReportContent() {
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
        queryKey: ["reports", "student", activeSchoolId],
        queryFn: async () => (await ApiClient.get(`${BASE_URL}/reports/student`, { params })).data?.data,
        enabled: Boolean(activeSchoolId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const columns: DataTableColumn<any>[] = useMemo(
        () => [
            { id: "className", header: "Class", isAlwaysVisible: true, accessorKey: "className" },
            { id: "total", header: "Total Enrolled", align: "center", cell: ({ row }) => <span className="tabular-nums font-semibold">{row.total}</span> },
            { id: "active", header: "Active", align: "center", cell: ({ row }) => <span className="tabular-nums text-emerald-700 font-semibold">{row.active}</span> }
        ],
        []
    );

    const kpis = data?.kpis || { totalStudents: 0, activeStudents: 0, classesCount: 0, inactiveOrLeft: 0 };

    return (
        <div className="space-y-6">
            <ReportHeader
                title="Student Report"
                subtitle="Enrollment distribution across classes, genders, and statuses."
                isSuperAdmin={isSuperAdmin}
                schools={schools}
                selectedSchoolSlug={selectedSchoolSlug}
                onSelectSchool={setSelectedSchoolSlug}
                activeSchoolId={activeSchoolId}
                onExportCsv={() =>
                    downloadReportCsv(`${BASE_URL}/reports/student`, "student-report.csv", {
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
                            { label: "Total Students", value: kpis.totalStudents },
                            { label: "Active", value: kpis.activeStudents },
                            { label: "Classes", value: kpis.classesCount },
                            { label: "Inactive / Left", value: kpis.inactiveOrLeft }
                        ]}
                    />
                    <div className="p-5 rounded-xl border border-light-border bg-white">
                        <h3 className="text-sm font-bold text-black mb-4">Students by Class</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data?.byClass || []}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                                    <XAxis dataKey="className" fontSize={11} />
                                    <YAxis fontSize={11} />
                                    <Tooltip />
                                    <Bar dataKey="active" fill="#111111" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <DataTable<any>
                        tableId="student-report-table"
                        data={data?.byClass || []}
                        columns={columns}
                        isLoading={isLoading}
                        getRowId={(r) => r.className}
                        emptyState={{ title: "No students enrolled yet", description: "Enroll students to view breakdown." }}
                    />
                </>
            )}
        </div>
    );
}

export default function StudentReportPage() {
    return (
        <RouteGuard permission="report.student">
            <StudentReportContent />
        </RouteGuard>
    );
}
