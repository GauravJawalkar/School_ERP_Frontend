"use client";

import React, { useMemo, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { currentMonthISO } from "../lib/academics.utils";
import type { AttendanceReportStudentRow } from "../types/academics.types";
import type { AcademicClassOption } from "../hooks/useAcademicSchoolContext";
import { useAttendanceReport } from "../hooks/useAttendance";
import { academicsService } from "../api/academics.service";

interface AttendanceReportViewProps {
    instituteId: number;
    classes: AcademicClassOption[];
}

export default function AttendanceReportView({
    instituteId,
    classes
}: AttendanceReportViewProps) {
    const [classId, setClassId] = useState<string>(classes[0]?.id ? String(classes[0].id) : "");
    const [sectionId, setSectionId] = useState<string>("");
    const [month, setMonth] = useState<string>(currentMonthISO());
    const [exporting, setExporting] = useState(false);

    const activeClass = classes.find((c) => String(c.id) === classId);
    const sections = activeClass?.sections || [];

    const { data: report, isLoading } = useAttendanceReport({
        instituteId,
        classId: classId ? Number(classId) : undefined,
        sectionId: sectionId ? Number(sectionId) : undefined,
        month
    });

    const columns: DataTableColumn<AttendanceReportStudentRow>[] = useMemo(
        () => [
            {
                id: "rollNo",
                header: "Roll",
                accessorKey: "rollNo",
                cell: ({ row }) => (
                    <span className="tabular-nums text-black/65">{row.rollNo ?? "—"}</span>
                )
            },
            {
                id: "studentName",
                header: "Student",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "studentName",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">{row.studentName}</span>
                        <span className="text-[10px] text-black/45 tabular-nums block">
                            Adm #{row.admissionNo ?? "—"}
                            {row.sectionName ? ` • Sec ${row.sectionName}` : ""}
                        </span>
                    </div>
                )
            },
            {
                id: "present",
                header: "Present",
                align: "center",
                accessorKey: "present",
                cell: ({ row }) => (
                    <span className="font-semibold text-emerald-700 tabular-nums">{row.present}</span>
                )
            },
            {
                id: "absent",
                header: "Absent",
                align: "center",
                accessorKey: "absent",
                cell: ({ row }) => (
                    <span className="font-semibold text-rose-700 tabular-nums">{row.absent}</span>
                )
            },
            {
                id: "late",
                header: "Late",
                align: "center",
                accessorKey: "late",
                cell: ({ row }) => (
                    <span className="font-semibold text-amber-700 tabular-nums">{row.late}</span>
                )
            },
            {
                id: "excused",
                header: "Excused",
                align: "center",
                accessorKey: "excused",
                cell: ({ row }) => (
                    <span className="tabular-nums text-blue-700 font-medium">{row.excused}</span>
                )
            },
            {
                id: "attendancePct",
                header: "Attendance %",
                align: "right",
                sortable: true,
                accessorKey: "attendancePct",
                cell: ({ row }) => {
                    const low = row.totalMarked > 0 && row.attendancePct < 75;
                    return (
                        <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums border whitespace-nowrap ${
                                row.totalMarked === 0
                                    ? "bg-neutral-50 border-light-border text-black/45"
                                    : low
                                      ? "bg-rose-50 border-rose-200 text-rose-700"
                                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                            }`}
                        >
                            {row.totalMarked === 0 ? "—" : `${row.attendancePct.toFixed(1)}%`}
                        </span>
                    );
                }
            }
        ],
        []
    );

    const handleExport = async () => {
        if (!classId || !month) return;
        setExporting(true);
        try {
            const blob = await academicsService.exportAttendanceCsv({
                instituteId,
                classId: Number(classId),
                sectionId: sectionId ? Number(sectionId) : undefined,
                month
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `attendance-${month}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Attendance report exported");
        } catch {
            toast.error("Failed to export attendance CSV");
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="space-y-5">
            {/* Filters */}
            <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value={classId}
                        onChange={(e) => {
                            setClassId(e.target.value);
                            setSectionId("");
                        }}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                    >
                        <option value="">Select Class</option>
                        {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                                Class {c.className}
                            </option>
                        ))}
                    </select>
                    <select
                        value={sectionId}
                        onChange={(e) => setSectionId(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                    >
                        <option value="">All Sections</option>
                        {sections.map((s) => (
                            <option key={s.id} value={s.id}>
                                Section {s.name}
                            </option>
                        ))}
                    </select>
                    <input
                        type="month"
                        value={month}
                        onChange={(e) => setMonth(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs tabular-nums"
                    />
                </div>

                {classId && (
                    <button
                        type="button"
                        onClick={handleExport}
                        disabled={exporting}
                        className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                        Export CSV
                    </button>
                )}
            </div>

            {/* Summary KPIs */}
            {report && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                            Days Recorded
                        </p>
                        <p className="text-xl font-bold text-black mt-1 tabular-nums">
                            {report.summary.totalDays}
                        </p>
                    </div>
                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                            Active Students
                        </p>
                        <p className="text-xl font-bold text-black mt-1 tabular-nums">
                            {report.summary.totalStudents}
                        </p>
                    </div>
                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                            Avg. Attendance
                        </p>
                        <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                            {report.summary.avgAttendancePct.toFixed(1)}%
                        </p>
                    </div>
                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                            Below 75% Alert
                        </p>
                        <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                            {report.summary.below75Count}
                        </p>
                    </div>
                </div>
            )}

            {/* Daily Trend Chart */}
            {report && report.dailyTrend.length > 0 && (
                <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-3">
                    <h3 className="text-sm font-bold text-black">Daily Attendance Rate (%)</h3>
                    <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={report.dailyTrend}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                                <Tooltip formatter={(v: any) => [`${v}%`, "Attendance"]} />
                                <Bar dataKey="attendancePct" fill="#0f766e" radius={[5, 5, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Monthly Student Table */}
            <DataTable<AttendanceReportStudentRow>
                tableId="academics-attendance-report"
                data={report?.students || []}
                columns={columns}
                isLoading={isLoading}
                getRowId={(r) => `att-rep-${r.studentId}`}
                emptyState={{
                    title: "No attendance records for this month.",
                    description: "Mark daily attendance to see monthly statistics and trends."
                }}
            />
        </div>
    );
}
