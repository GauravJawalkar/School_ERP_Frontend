"use client";

import React, { useState } from "react";
import { Building2, ClipboardCheck, BarChart3 } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { usePermission } from "@/hooks/usePermission";
import { useAcademicSchoolContext } from "../hooks/useAcademicSchoolContext";
import AttendanceSheet from "../components/AttendanceSheet";
import AttendanceReportView from "../components/AttendanceReportView";

type ActiveTab = "mark" | "report";

function AttendanceContent() {
    const { can } = usePermission();
    const canReport = can("attendance.report");
    const [activeTab, setActiveTab] = useState<ActiveTab>("mark");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        needsSchoolSelection
    } = useAcademicSchoolContext();

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Student Attendance</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Mark daily class attendance and track monthly attendance percentages.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {canReport && (
                        <div className="inline-flex bg-neutral-100 p-1 rounded-xl border border-light-border">
                            <button
                                type="button"
                                onClick={() => setActiveTab("mark")}
                                className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                    activeTab === "mark"
                                        ? "bg-white text-black shadow-xs border border-light-border"
                                        : "text-black/55 hover:text-black"
                                }`}
                            >
                                <ClipboardCheck size={13} /> Daily Marking
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab("report")}
                                className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                    activeTab === "report"
                                        ? "bg-white text-black shadow-xs border border-light-border"
                                        : "text-black/55 hover:text-black"
                                }`}
                            >
                                <BarChart3 size={13} /> Monthly Report
                            </button>
                        </div>
                    )}

                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <select
                                value={selectedSchoolSlug}
                                onChange={(e) => setSelectedSchoolSlug(e.target.value)}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-medium min-w-[190px]"
                            >
                                <option value="">Select School Campus...</option>
                                {schools.map((s) => (
                                    <option key={s.schoolId} value={s.schoolSlug}>
                                        {s.schoolName}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            </div>

            {needsSchoolSelection || !activeSchoolId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                    <p className="text-xs text-black/50">
                        Choose a school campus above to mark or review student attendance.
                    </p>
                </div>
            ) : activeTab === "mark" ? (
                <AttendanceSheet instituteId={activeSchoolId} classes={classes} />
            ) : (
                <AttendanceReportView instituteId={activeSchoolId} classes={classes} />
            )}
        </div>
    );
}

export default function AttendancePage() {
    return (
        <RouteGuard permission="attendance.view">
            <AttendanceContent />
        </RouteGuard>
    );
}
