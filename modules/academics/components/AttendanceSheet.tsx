"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCheck, Save, Loader2, CalendarDays } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { DataTableStatusBadge } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";
import { todayDateISO } from "../lib/academics.utils";
import type { StudentAttendanceStatus } from "../types/academics.types";
import type { AcademicClassOption } from "../hooks/useAcademicSchoolContext";
import { useAttendanceMutations, useAttendanceSheet } from "../hooks/useAttendance";
import AttendanceRow from "./AttendanceRow";

interface AttendanceSheetProps {
    instituteId: number;
    classes: AcademicClassOption[];
}

export default function AttendanceSheet({ instituteId, classes }: AttendanceSheetProps) {
    const { can } = usePermission();
    const canMark = can("attendance.mark");

    const [classId, setClassId] = useState<string>(classes[0]?.id ? String(classes[0].id) : "");
    const [sectionId, setSectionId] = useState<string>("");
    const [date, setDate] = useState<string>(todayDateISO());

    const activeClass = classes.find((c) => String(c.id) === classId);
    const sections = activeClass?.sections || [];

    const { data: sheet, isLoading } = useAttendanceSheet({
        instituteId,
        classId: classId ? Number(classId) : undefined,
        sectionId: sectionId ? Number(sectionId) : undefined,
        date
    });

    const { bulkMark } = useAttendanceMutations();

    // Local draft keyed by studentId (O(1) update, minimal re-renders with memoized AttendanceRow)
    const [statusDraft, setStatusDraft] = useState<Record<number, StudentAttendanceStatus | null>>({});
    const [remarksDraft, setRemarksDraft] = useState<Record<number, string>>({});
    const [dirty, setDirty] = useState(false);

    useEffect(() => {
        if (!sheet) return;
        const nextStatus: Record<number, StudentAttendanceStatus | null> = {};
        const nextRemarks: Record<number, string> = {};
        for (const st of sheet.students) {
            nextStatus[st.studentId] = st.status;
            nextRemarks[st.studentId] = st.remarks || "";
        }
        setStatusDraft(nextStatus);
        setRemarksDraft(nextRemarks);
        setDirty(false);
    }, [sheet]);

    const handleStatusChange = useCallback((studentId: number, status: StudentAttendanceStatus) => {
        setStatusDraft((prev) => (prev[studentId] === status ? prev : { ...prev, [studentId]: status }));
        setDirty(true);
    }, []);

    const handleRemarksChange = useCallback((studentId: number, remarks: string) => {
        setRemarksDraft((prev) => (prev[studentId] === remarks ? prev : { ...prev, [studentId]: remarks }));
        setDirty(true);
    }, []);

    const markAllAs = useCallback(
        (status: StudentAttendanceStatus) => {
            if (!sheet) return;
            const next: Record<number, StudentAttendanceStatus> = {};
            for (const st of sheet.students) {
                next[st.studentId] = status;
            }
            setStatusDraft(next);
            setDirty(true);
        },
        [sheet]
    );

    const liveSummary = useMemo(() => {
        const s = { total: 0, present: 0, absent: 0, late: 0, excused: 0, halfDay: 0, unmarked: 0 };
        if (!sheet) return s;
        s.total = sheet.students.length;
        for (const st of sheet.students) {
            const val = statusDraft[st.studentId];
            if (!val) s.unmarked++;
            else if (val === "PRESENT") s.present++;
            else if (val === "ABSENT") s.absent++;
            else if (val === "LATE") s.late++;
            else if (val === "EXCUSED") s.excused++;
            else if (val === "HALF_DAY") s.halfDay++;
        }
        return s;
    }, [sheet, statusDraft]);

    const handleSave = async () => {
        if (!sheet || !activeClass) return;
        const records = sheet.students
            .filter((st) => Boolean(statusDraft[st.studentId]))
            .map((st) => ({
                studentId: st.studentId,
                status: statusDraft[st.studentId]!,
                remarks: remarksDraft[st.studentId]?.trim() || null
            }));

        if (records.length === 0) return;

        await bulkMark.mutateAsync({
            instituteId,
            academicYearId: sheet.academicYearId,
            classId: sheet.classId,
            sectionId: sectionId ? Number(sectionId) : null,
            date,
            records
        });
        setDirty(false);
    };

    const today = todayDateISO();

    return (
        <div className="space-y-4">
            {/* Filters & Date */}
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
                    <div className="relative">
                        <CalendarDays
                            size={14}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40 pointer-events-none"
                        />
                        <input
                            type="date"
                            max={today}
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="h-9 pl-8 pr-3 rounded-lg border border-light-border bg-white text-xs tabular-nums"
                        />
                    </div>
                    {sheet && (
                        <DataTableStatusBadge
                            status={sheet.isAlreadyMarked ? "Already Marked" : "Not Marked"}
                            variant={sheet.isAlreadyMarked ? "active" : "pending"}
                        />
                    )}
                </div>

                {canMark && sheet && sheet.students.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => markAllAs("PRESENT")}
                            className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                            <CheckCheck size={13} /> All Present
                        </button>
                        <button
                            type="button"
                            onClick={() => markAllAs("ABSENT")}
                            className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                        >
                            All Absent
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={bulkMark.isPending || liveSummary.unmarked === liveSummary.total}
                            className="h-8 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                            {bulkMark.isPending ? (
                                <Loader2 size={13} className="animate-spin" />
                            ) : (
                                <Save size={13} />
                            )}
                            Save Attendance {dirty ? "•" : ""}
                        </button>
                    </div>
                )}
            </div>

            {/* Live Summary Pills */}
            {sheet && sheet.students.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-light-border font-semibold text-black">
                        Total: {liveSummary.total}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">
                        Present: {liveSummary.present}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 font-semibold text-rose-800">
                        Absent: {liveSummary.absent}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-semibold text-amber-800">
                        Late: {liveSummary.late}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 font-semibold text-blue-800">
                        Excused: {liveSummary.excused}
                    </span>
                    {liveSummary.unmarked > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-neutral-100 border border-light-border font-semibold text-black/60">
                            Unmarked: {liveSummary.unmarked}
                        </span>
                    )}
                </div>
            )}

            {/* Attendance Sheet Table */}
            {!classId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center text-xs text-black/50">
                    Select a class above to load its daily attendance sheet.
                </div>
            ) : isLoading ? (
                <div className="h-64 rounded-xl border border-light-border bg-white animate-pulse" />
            ) : !sheet || sheet.students.length === 0 ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center text-xs text-black/50">
                    No active students found in this class/section.
                </div>
            ) : (
                <div className="bg-white border border-light-border rounded-xl shadow-xs overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-neutral-50 border-b border-light-border text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                <th className="px-4 py-3 whitespace-nowrap w-16">Roll</th>
                                <th className="px-4 py-3 whitespace-nowrap">Student</th>
                                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                                <th className="px-4 py-3 whitespace-nowrap">Remarks</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-light-border">
                            {sheet.students.map((st) => (
                                <AttendanceRow
                                    key={st.studentId}
                                    studentId={st.studentId}
                                    studentName={st.studentName}
                                    rollNo={st.rollNo}
                                    admissionNo={st.admissionNo}
                                    sectionName={st.sectionName}
                                    status={statusDraft[st.studentId] ?? null}
                                    remarks={remarksDraft[st.studentId] ?? ""}
                                    canEdit={canMark}
                                    onStatusChange={handleStatusChange}
                                    onRemarksChange={handleRemarksChange}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
