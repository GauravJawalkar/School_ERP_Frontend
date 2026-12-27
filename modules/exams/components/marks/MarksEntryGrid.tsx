"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Lock, Unlock, Save, Loader2, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { usePermission } from "@/hooks/usePermission";
import { useExams, useExamSchedules } from "../../hooks/useExams";
import { useMarksMutations, useMarksSheet } from "../../hooks/useMarks";
import type { ExamClassOption } from "../../hooks/useExamsSchoolContext";
import type { MarksEntryStatus } from "../../types/exams.types";
import MarksEntryRow from "./MarksEntryRow";

interface MarksEntryGridProps {
    instituteId: number;
    classes: ExamClassOption[];
}

export default function MarksEntryGrid({ instituteId, classes }: MarksEntryGridProps) {
    const { can } = usePermission();
    const canEntry = can("marks.entry");
    const canPublish = can("marks.publish");

    const { data: exams = [] } = useExams({ instituteId });
    const [examId, setExamId] = useState<string>("");
    const [classId, setClassId] = useState<string>("");
    const [sectionId, setSectionId] = useState<string>("");
    const [scheduleId, setScheduleId] = useState<string>("");

    useEffect(() => {
        if (!examId && exams.length > 0) setExamId(String(exams[0]!.id));
    }, [exams, examId]);

    useEffect(() => {
        if (!classId && classes.length > 0) setClassId(String(classes[0]!.id));
    }, [classes, classId]);

    const activeClass = classes.find((c) => String(c.id) === classId);
    const sections = activeClass?.sections || [];

    const { data: schedules = [] } = useExamSchedules({
        instituteId,
        examId: examId ? Number(examId) : undefined,
        classId: classId ? Number(classId) : undefined
    });

    useEffect(() => {
        if (schedules.length === 0) {
            setScheduleId("");
        } else if (!schedules.some((s) => String(s.id) === scheduleId)) {
            setScheduleId(String(schedules[0]!.id));
        }
    }, [schedules, scheduleId]);

    const { data: sheet, isLoading, error } = useMarksSheet({
        instituteId,
        examScheduleId: scheduleId ? Number(scheduleId) : undefined,
        sectionId: sectionId ? Number(sectionId) : undefined
    });

    const { bulkSaveMarks, togglePublish } = useMarksMutations();

    const [statusDraft, setStatusDraft] = useState<Record<number, MarksEntryStatus>>({});
    const [marksDraft, setMarksDraft] = useState<Record<number, string>>({});
    const [remarksDraft, setRemarksDraft] = useState<Record<number, string>>({});
    const [dirty, setDirty] = useState(false);

    useEffect(() => {
        if (!sheet) return;
        const stMap: Record<number, MarksEntryStatus> = {};
        const mkMap: Record<number, string> = {};
        const rmMap: Record<number, string> = {};
        for (const row of sheet.students) {
            stMap[row.studentId] = row.entryStatus;
            mkMap[row.studentId] =
                row.marksObtained !== null && row.marksObtained !== undefined
                    ? String(row.marksObtained)
                    : "";
            rmMap[row.studentId] = row.remarks || "";
        }
        setStatusDraft(stMap);
        setMarksDraft(mkMap);
        setRemarksDraft(rmMap);
        setDirty(false);
    }, [sheet]);

    const handleStatusChange = useCallback((studentId: number, status: MarksEntryStatus) => {
        setStatusDraft((prev) => ({ ...prev, [studentId]: status }));
        if (status !== "PRESENT") {
            setMarksDraft((prev) => ({ ...prev, [studentId]: "" }));
        }
        setDirty(true);
    }, []);

    const handleMarksChange = useCallback((studentId: number, value: string) => {
        setMarksDraft((prev) => ({ ...prev, [studentId]: value }));
        setDirty(true);
    }, []);

    const handleRemarksChange = useCallback((studentId: number, remarks: string) => {
        setRemarksDraft((prev) => ({ ...prev, [studentId]: remarks }));
        setDirty(true);
    }, []);

    const handleNavigateRow = useCallback((targetIndex: number) => {
        const el = document.querySelector<HTMLInputElement>(
            `input[data-marks-row-index="${targetIndex}"]`
        );
        if (el && !el.disabled) {
            el.focus();
            el.select();
        }
    }, []);

    const isLocked = Boolean(sheet?.schedule.isPublished);
    const editable = canEntry && !isLocked;

    const handleSave = async () => {
        if (!sheet) return;
        const maxMarks = sheet.schedule.maxMarks;

        const records: Array<{
            studentId: number;
            entryStatus: MarksEntryStatus;
            marksObtained: number | null;
            remarks: string | null;
        }> = [];

        for (const st of sheet.students) {
            const entryStatus = statusDraft[st.studentId] ?? "PRESENT";
            const raw = (marksDraft[st.studentId] ?? "").trim();

            if (entryStatus === "PRESENT") {
                if (raw === "") continue; // skip unentered students
                const num = Number(raw);
                if (isNaN(num) || num < 0 || num > maxMarks) {
                    toast.error(`Invalid marks for ${st.studentName} (must be 0–${maxMarks}).`);
                    return;
                }
                records.push({
                    studentId: st.studentId,
                    entryStatus,
                    marksObtained: num,
                    remarks: remarksDraft[st.studentId]?.trim() || null
                });
            } else {
                records.push({
                    studentId: st.studentId,
                    entryStatus,
                    marksObtained: null,
                    remarks: remarksDraft[st.studentId]?.trim() || null
                });
            }
        }

        if (records.length === 0) {
            toast.error("Enter marks for at least one student before saving.");
            return;
        }

        await bulkSaveMarks.mutateAsync({
            instituteId,
            examScheduleId: sheet.schedule.id,
            sectionId: sectionId ? Number(sectionId) : null,
            records
        });
        setDirty(false);
    };

    const handleTogglePublish = async () => {
        if (!sheet) return;
        const nextPublish = !sheet.schedule.isPublished;
        const msg = nextPublish
            ? "Publish and lock these marks? Teachers will no longer be able to edit them until unlocked."
            : "Unlock these marks for editing?";
        if (!window.confirm(msg)) return;

        await togglePublish.mutateAsync({
            scheduleId: sheet.schedule.id,
            isPublished: nextPublish,
            instituteId
        });
    };

    const invalidCount = useMemo(() => {
        if (!sheet) return 0;
        let count = 0;
        for (const st of sheet.students) {
            if ((statusDraft[st.studentId] ?? "PRESENT") !== "PRESENT") continue;
            const raw = (marksDraft[st.studentId] ?? "").trim();
            if (raw === "") continue;
            const num = Number(raw);
            if (isNaN(num) || num < 0 || num > sheet.schedule.maxMarks) count++;
        }
        return count;
    }, [sheet, statusDraft, marksDraft]);

    return (
        <div className="space-y-4">
            {/* Selectors Bar */}
            <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value={examId}
                        onChange={(e) => setExamId(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs min-w-[180px]"
                    >
                        <option value="">Select Exam</option>
                        {exams.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                                {ex.name}
                            </option>
                        ))}
                    </select>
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
                                Sec {s.name}
                            </option>
                        ))}
                    </select>
                    <select
                        value={scheduleId}
                        onChange={(e) => setScheduleId(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs min-w-[180px]"
                    >
                        <option value="">Select Subject</option>
                        {schedules.map((sch) => (
                            <option key={sch.id} value={sch.id}>
                                {sch.displayName || sch.subjectName} (Max {sch.maxMarks})
                                {sch.isPublished ? " 🔒" : ""}
                            </option>
                        ))}
                    </select>
                </div>

                {sheet && (
                    <div className="flex flex-wrap items-center gap-2">
                        {canPublish && (
                            <button
                                type="button"
                                onClick={handleTogglePublish}
                                disabled={togglePublish.isPending}
                                className={`h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                                    isLocked
                                        ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                                        : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                }`}
                            >
                                {isLocked ? <Unlock size={13} /> : <Lock size={13} />}
                                {isLocked ? "Unlock Marks" : "Publish & Lock"}
                            </button>
                        )}
                        {editable && (
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={bulkSaveMarks.isPending || invalidCount > 0}
                                className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                {bulkSaveMarks.isPending ? (
                                    <Loader2 size={13} className="animate-spin" />
                                ) : (
                                    <Save size={13} />
                                )}
                                Save Marks {dirty ? "•" : ""}
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Publish Lock Banner */}
            {sheet && isLocked && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-900">
                    <Lock size={15} className="text-amber-700 shrink-0" />
                    <span>
                        Marks for <strong>{sheet.schedule.displayName || sheet.schedule.subjectName}</strong> are{" "}
                        <strong>published &amp; locked</strong>. Report cards are live for students.
                    </span>
                </div>
            )}

            {/* Summary KPIs */}
            {sheet && (
                <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-light-border font-semibold">
                        Entered: {sheet.summary.entered} / {sheet.summary.total}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">
                        Pass: {sheet.summary.passCount}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 font-semibold text-rose-800">
                        Fail / AB: {sheet.summary.failCount}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-neutral-100 border border-light-border font-semibold text-black/75">
                        Avg: {sheet.summary.averageMarks} / {sheet.schedule.maxMarks}
                    </span>
                    <span className="text-[11px] text-black/45 ml-auto hidden sm:inline">
                        Tip: Press <strong>Enter</strong> or <strong>↓</strong> to jump to the next student
                    </span>
                </div>
            )}

            {/* Error State (e.g., Teacher unallocated 403) */}
            {error && (
                <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-xs text-rose-800">
                    <ShieldAlert size={18} className="shrink-0" />
                    <span>
                        {(error as any)?.response?.data?.message ||
                            "You do not have permission to access marks for this subject."}
                    </span>
                </div>
            )}

            {/* Sheet Table */}
            {!scheduleId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center text-xs text-black/50">
                    {schedules.length === 0
                        ? "No subjects scheduled for this exam & class yet. Schedule papers on the Exams page first."
                        : "Select an exam, class, and subject above to enter marks."}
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
                                <th className="px-4 py-3 whitespace-nowrap w-32">Status</th>
                                <th className="px-4 py-3 whitespace-nowrap w-40">
                                    Marks (Pass {sheet.schedule.passingMarks})
                                </th>
                                <th className="px-4 py-3 text-center whitespace-nowrap w-36">
                                    {sheet.schedule.resultDisplayMode === "GRADE"
                                        ? "Grade"
                                        : sheet.schedule.resultDisplayMode === "PERCENTAGE"
                                          ? "%"
                                          : "% / Grade"}
                                </th>
                                <th className="px-4 py-3 whitespace-nowrap">Remarks</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-light-border">
                            {sheet.students.map((st, idx) => (
                                <MarksEntryRow
                                    key={st.studentId}
                                    studentId={st.studentId}
                                    studentName={st.studentName}
                                    rollNo={st.rollNo}
                                    admissionNo={st.admissionNo}
                                    sectionName={st.sectionName}
                                    entryStatus={statusDraft[st.studentId] ?? "PRESENT"}
                                    marksValue={marksDraft[st.studentId] ?? ""}
                                    remarks={remarksDraft[st.studentId] ?? ""}
                                    maxMarks={sheet.schedule.maxMarks}
                                    passingMarks={sheet.schedule.passingMarks}
                                    resultDisplayMode={sheet.schedule.resultDisplayMode}
                                    gradingBands={sheet.gradingBands}
                                    disabled={!editable}
                                    rowIndex={idx}
                                    onStatusChange={handleStatusChange}
                                    onMarksChange={handleMarksChange}
                                    onRemarksChange={handleRemarksChange}
                                    onNavigateRow={handleNavigateRow}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
