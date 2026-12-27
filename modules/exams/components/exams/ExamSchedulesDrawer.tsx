"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, Loader2, Plus, Trash2, Lock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { usePermission } from "@/hooks/usePermission";
import { examsService } from "../../api/exams.service";
import { formatExamDate, scheduleFormSchema } from "../../lib/exams.utils";
import type { ExamRecord } from "../../types/exams.types";
import type { ExamClassOption } from "../../hooks/useExamsSchoolContext";
import { useExamMutations, useExamSchedules } from "../../hooks/useExams";

interface ExamSchedulesDrawerProps {
    isOpen: boolean;
    exam: ExamRecord | null;
    instituteId: number;
    classes: ExamClassOption[];
    onClose: () => void;
}

export default function ExamSchedulesDrawer({
    isOpen,
    exam,
    instituteId,
    classes,
    onClose
}: ExamSchedulesDrawerProps) {
    const { can } = usePermission();
    const canCreate = can("exam.create");
    const canDelete = can("exam.delete");

    const [filterClassId, setFilterClassId] = useState<string>("");
    const [form, setForm] = useState({
        classId: "",
        classSubjectId: "",
        examDate: "",
        startTime: "09:00",
        endTime: "12:00",
        roomNumber: "",
        maxMarks: "100",
        passingMarks: "33"
    });
    const [error, setError] = useState<string | null>(null);

    const { data: schedules = [], isLoading } = useExamSchedules({
        instituteId,
        examId: exam?.id,
        classId: filterClassId ? Number(filterClassId) : undefined
    });

    const { data: classSubjects = [] } = useQuery<any[]>({
        queryKey: ["academics", "classSubjects", { instituteId, classId: form.classId }],
        queryFn: () =>
            examsService.listClassSubjects({
                instituteId,
                classId: Number(form.classId)
            }),
        enabled: Boolean(isOpen && instituteId && form.classId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const { createSchedule, deleteSchedule } = useExamMutations();

    const defaultExamDate = useMemo(
        () => (exam?.startDate ? String(exam.startDate).slice(0, 10) : ""),
        [exam]
    );

    const handleAddSchedule = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!exam) return;
        setError(null);

        const parsed = scheduleFormSchema.safeParse({
            ...form,
            examDate: form.examDate || defaultExamDate
        });
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message || "Please check schedule fields");
            return;
        }

        try {
            await createSchedule.mutateAsync({
                instituteId,
                examId: exam.id,
                classId: parsed.data.classId,
                classSubjectId: parsed.data.classSubjectId,
                examDate: parsed.data.examDate,
                startTime: parsed.data.startTime || null,
                endTime: parsed.data.endTime || null,
                roomNumber: parsed.data.roomNumber || null,
                maxMarks: parsed.data.maxMarks,
                passingMarks: parsed.data.passingMarks
            });
            setForm((prev) => ({ ...prev, classSubjectId: "" }));
        } catch {}
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen && Boolean(exam)}
            onClose={onClose}
            title={exam ? `${exam.name} — Schedules` : "Exam Schedules"}
            subtitle="Schedule subjects, exam dates, max marks & passing thresholds"
            icon={<CalendarClock size={15} />}
            size="xl"
            footer={
                <button
                    type="button"
                    onClick={onClose}
                    className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
                >
                    Done
                </button>
            }
        >
            <div className="space-y-6 text-xs">
                {/* Add Schedule Form */}
                {canCreate && (
                    <form
                        onSubmit={handleAddSchedule}
                        className="rounded-xl border border-light-border bg-neutral-50/70 p-4 space-y-3"
                    >
                        <p className="font-bold text-black">Add Subject Schedule</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <label className="font-semibold block mb-1">Class *</label>
                                <select
                                    value={form.classId}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            classId: e.target.value,
                                            classSubjectId: ""
                                        })
                                    }
                                    className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white"
                                >
                                    <option value="">Select class</option>
                                    {classes.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            Class {c.className}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="font-semibold block mb-1">Subject *</label>
                                <select
                                    value={form.classSubjectId}
                                    disabled={!form.classId}
                                    onChange={(e) => {
                                        const cs = classSubjects.find(
                                            (x: any) => String(x.id) === e.target.value
                                        );
                                        setForm({
                                            ...form,
                                            classSubjectId: e.target.value,
                                            maxMarks: cs?.maxMarks ? String(cs.maxMarks) : form.maxMarks,
                                            passingMarks:
                                                cs?.minPassingMarks !== null && cs?.minPassingMarks !== undefined
                                                    ? String(cs.minPassingMarks)
                                                    : form.passingMarks
                                        });
                                    }}
                                    className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white disabled:bg-neutral-100"
                                >
                                    <option value="">Select subject</option>
                                    {classSubjects.map((cs: any) => (
                                        <option key={cs.id} value={cs.id}>
                                            {cs.displayName || cs.subjectName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="font-semibold block mb-1">Exam Date *</label>
                                <input
                                    type="date"
                                    value={form.examDate || defaultExamDate}
                                    onChange={(e) => setForm({ ...form, examDate: e.target.value })}
                                    className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white tabular-nums"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                            <div>
                                <label className="font-semibold block mb-1">Max Marks *</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="1000"
                                    value={form.maxMarks}
                                    onChange={(e) => setForm({ ...form, maxMarks: e.target.value })}
                                    className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white tabular-nums"
                                />
                            </div>
                            <div>
                                <label className="font-semibold block mb-1">Pass Marks *</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="1000"
                                    value={form.passingMarks}
                                    onChange={(e) =>
                                        setForm({ ...form, passingMarks: e.target.value })
                                    }
                                    className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white tabular-nums"
                                />
                            </div>
                            <div>
                                <label className="font-semibold block mb-1">Start Time</label>
                                <input
                                    type="time"
                                    value={form.startTime}
                                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                                    className="w-full h-9 px-2 rounded-lg border border-light-border bg-white tabular-nums"
                                />
                            </div>
                            <div>
                                <label className="font-semibold block mb-1">End Time</label>
                                <input
                                    type="time"
                                    value={form.endTime}
                                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                                    className="w-full h-9 px-2 rounded-lg border border-light-border bg-white tabular-nums"
                                />
                            </div>
                            <div className="flex items-end">
                                <button
                                    type="submit"
                                    disabled={createSchedule.isPending}
                                    className="w-full h-9 px-3 rounded-lg bg-black text-white font-semibold hover:bg-neutral-800 inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                    {createSchedule.isPending ? (
                                        <Loader2 size={13} className="animate-spin" />
                                    ) : (
                                        <Plus size={13} />
                                    )}
                                    Add
                                </button>
                            </div>
                        </div>
                        {error && <p className="text-rose-600 font-medium">{error}</p>}
                    </form>
                )}

                {/* Existing Schedules List */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-black">
                            Scheduled Papers ({schedules.length})
                        </p>
                        <select
                            value={filterClassId}
                            onChange={(e) => setFilterClassId(e.target.value)}
                            className="h-8 px-2.5 rounded-lg border border-light-border bg-white text-xs"
                        >
                            <option value="">All Classes</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    Class {c.className}
                                </option>
                            ))}
                        </select>
                    </div>

                    {isLoading ? (
                        <div className="py-8 flex justify-center">
                            <Loader2 size={18} className="animate-spin text-black/40" />
                        </div>
                    ) : schedules.length === 0 ? (
                        <div className="py-10 text-center border border-dashed border-light-border rounded-xl text-black/45">
                            No subjects scheduled yet.
                        </div>
                    ) : (
                        <div className="border border-light-border rounded-xl overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-neutral-50 border-b border-light-border text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                        <th className="px-3.5 py-2.5 whitespace-nowrap">Class</th>
                                        <th className="px-3.5 py-2.5 whitespace-nowrap">Subject</th>
                                        <th className="px-3.5 py-2.5 whitespace-nowrap">Date</th>
                                        <th className="px-3.5 py-2.5 text-center whitespace-nowrap">
                                            Pass / Max
                                        </th>
                                        <th className="px-3.5 py-2.5 text-center whitespace-nowrap">
                                            Marks
                                        </th>
                                        <th className="px-3.5 py-2.5 text-right whitespace-nowrap">
                                            Action
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-light-border">
                                    {schedules.map((sch) => (
                                        <tr key={sch.id}>
                                            <td className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                                                Class {sch.className}
                                            </td>
                                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                                                <span className="font-semibold text-black">
                                                    {sch.displayName || sch.subjectName}
                                                </span>
                                                {sch.isPublished && (
                                                    <span className="ml-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[9px] font-bold text-emerald-700">
                                                        <Lock size={9} /> Locked
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap text-black/65">
                                                {formatExamDate(sch.examDate)}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-center tabular-nums whitespace-nowrap">
                                                {sch.passingMarks} / {sch.maxMarks}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-center tabular-nums text-black/65">
                                                {sch.marksCount}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-right">
                                                {canDelete && !sch.isPublished && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (window.confirm("Remove this schedule?")) {
                                                                deleteSchedule.mutate(sch.id);
                                                            }
                                                        }}
                                                        className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </SlideOverDrawer>
    );
}
