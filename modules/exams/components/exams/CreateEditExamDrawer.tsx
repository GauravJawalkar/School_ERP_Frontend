"use client";

import React, { useEffect, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import {
    EXAM_STATUS_OPTIONS,
    EXAM_TYPE_OPTIONS,
    RESULT_DISPLAY_MODE_OPTIONS
} from "../../constants/exams.constants";
import { examFormSchema } from "../../lib/exams.utils";
import type {
    ExamRecord,
    ExamStatus,
    ExamType,
    ResultDisplayMode
} from "../../types/exams.types";
import type { ExamAcademicYearOption } from "../../hooks/useExamsSchoolContext";
import { useExamMutations } from "../../hooks/useExams";

interface CreateEditExamDrawerProps {
    isOpen: boolean;
    exam: ExamRecord | null;
    instituteId: number;
    academicYears: ExamAcademicYearOption[];
    onClose: () => void;
}

export default function CreateEditExamDrawer({
    isOpen,
    exam,
    instituteId,
    academicYears,
    onClose
}: CreateEditExamDrawerProps) {
    const { createExam, updateExam } = useExamMutations();

    const defaultYearId = String(
        academicYears.find((y) => y.isActive)?.id || academicYears[0]?.id || ""
    );

    const [form, setForm] = useState({
        academicYearId: defaultYearId,
        name: "",
        examType: "MID_TERM" as ExamType,
        resultDisplayMode: "BOTH" as ResultDisplayMode,
        startDate: "",
        endDate: "",
        status: "DRAFT" as ExamStatus,
        description: ""
    });
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        setError(null);
        if (exam) {
            setForm({
                academicYearId: String(exam.academicYearId),
                name: exam.name,
                examType: exam.examType,
                resultDisplayMode: exam.resultDisplayMode,
                startDate: String(exam.startDate).slice(0, 10),
                endDate: String(exam.endDate).slice(0, 10),
                status: exam.status,
                description: exam.description || ""
            });
        } else {
            setForm({
                academicYearId: defaultYearId,
                name: "",
                examType: "MID_TERM",
                resultDisplayMode: "BOTH",
                startDate: "",
                endDate: "",
                status: "DRAFT",
                description: ""
            });
        }
    }, [isOpen, exam, defaultYearId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const parsed = examFormSchema.safeParse(form);
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message || "Please check exam fields");
            return;
        }

        try {
            if (exam) {
                await updateExam.mutateAsync({
                    id: exam.id,
                    payload: {
                        name: parsed.data.name,
                        examType: parsed.data.examType,
                        resultDisplayMode: parsed.data.resultDisplayMode,
                        startDate: parsed.data.startDate,
                        endDate: parsed.data.endDate,
                        status: parsed.data.status,
                        description: parsed.data.description || null
                    }
                });
            } else {
                await createExam.mutateAsync({
                    instituteId,
                    academicYearId: parsed.data.academicYearId,
                    name: parsed.data.name,
                    examType: parsed.data.examType,
                    resultDisplayMode: parsed.data.resultDisplayMode,
                    startDate: parsed.data.startDate,
                    endDate: parsed.data.endDate,
                    status: parsed.data.status,
                    description: parsed.data.description || null
                });
            }
            onClose();
        } catch {}
    };

    const isPending = createExam.isPending || updateExam.isPending;

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title={exam ? "Edit Exam" : "Create Exam"}
            subtitle="Configure exam dates, status, and result display mode"
            icon={<FileText size={15} />}
            onSubmit={handleSubmit}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {isPending && <Loader2 size={13} className="animate-spin" />}
                        {exam ? "Update Exam" : "Create Exam"}
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                {!exam && (
                    <div>
                        <label className="font-semibold block mb-1.5">Academic Year *</label>
                        <select
                            value={form.academicYearId}
                            onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                        >
                            <option value="">Select academic year</option>
                            {academicYears.map((y) => (
                                <option key={y.id} value={y.id}>
                                    {y.name} {y.isActive ? "(Active)" : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div>
                    <label className="font-semibold block mb-1.5">Exam Name *</label>
                    <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="e.g. Mid-Term Examination 2026"
                        className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1.5">Exam Type *</label>
                        <select
                            value={form.examType}
                            onChange={(e) => setForm({ ...form, examType: e.target.value as ExamType })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                        >
                            {EXAM_TYPE_OPTIONS.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Status</label>
                        <select
                            value={form.status}
                            onChange={(e) => setForm({ ...form, status: e.target.value as ExamStatus })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                        >
                            {EXAM_STATUS_OPTIONS.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Result Display Mode (Grade / Percentage / Both) */}
                <div className="space-y-1.5">
                    <label className="font-semibold block">Result Display Mode *</label>
                    <div className="grid grid-cols-3 gap-2">
                        {RESULT_DISPLAY_MODE_OPTIONS.map((mode) => {
                            const active = form.resultDisplayMode === mode.value;
                            return (
                                <button
                                    key={mode.value}
                                    type="button"
                                    onClick={() =>
                                        setForm({ ...form, resultDisplayMode: mode.value })
                                    }
                                    title={mode.hint}
                                    className={`h-9 px-2 rounded-lg border text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                                        active
                                            ? "bg-black text-white border-black"
                                            : "bg-white text-black/70 border-light-border hover:bg-neutral-50"
                                    }`}
                                >
                                    {mode.label}
                                </button>
                            );
                        })}
                    </div>
                    <p className="text-[10px] text-black/45">
                        Controls whether report cards show letter grades, direct percentages, or both.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1.5">Start Date *</label>
                        <input
                            type="date"
                            value={form.startDate}
                            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">End Date *</label>
                        <input
                            type="date"
                            value={form.endDate}
                            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                </div>

                <div>
                    <label className="font-semibold block mb-1.5">Description (Optional)</label>
                    <textarea
                        rows={2}
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        placeholder="Optional instructions or syllabus notes..."
                        className="w-full p-3 rounded-lg border border-light-border resize-none focus:outline-none focus:ring-2 focus:ring-black/10"
                    />
                </div>

                {error && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                        {error}
                    </div>
                )}
            </div>
        </SlideOverDrawer>
    );
}
