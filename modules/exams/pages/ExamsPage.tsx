"use client";

import React, { useState } from "react";
import { Award, Building2, Plus } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { useExamsSchoolContext } from "../hooks/useExamsSchoolContext";
import { useExamMutations, useExams } from "../hooks/useExams";
import type { ExamRecord } from "../types/exams.types";
import ExamsTable from "../components/exams/ExamsTable";
import CreateEditExamDrawer from "../components/exams/CreateEditExamDrawer";
import ExamSchedulesDrawer from "../components/exams/ExamSchedulesDrawer";
import GradingScaleDrawer from "../components/exams/GradingScaleDrawer";

function ExamsContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        academicYears,
        needsSchoolSelection
    } = useExamsSchoolContext();

    const { data: exams = [], isLoading } = useExams({ instituteId: activeSchoolId });
    const { deleteExam } = useExamMutations();

    const [showCreateEdit, setShowCreateEdit] = useState(false);
    const [editingExam, setEditingExam] = useState<ExamRecord | null>(null);
    const [scheduleExam, setScheduleExam] = useState<ExamRecord | null>(null);
    const [showGradingScale, setShowGradingScale] = useState(false);

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Exams &amp; Schedules</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Create examinations, schedule subject papers, choose grade or percentage display, and customize grading bands.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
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

                    {activeSchoolId && (
                        <>
                            <CanAccess permission="exam.update">
                                <button
                                    type="button"
                                    onClick={() => setShowGradingScale(true)}
                                    className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                >
                                    <Award size={13} /> Grading Scale
                                </button>
                            </CanAccess>
                            <CanAccess permission="exam.create">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingExam(null);
                                        setShowCreateEdit(true);
                                    }}
                                    className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                >
                                    <Plus size={14} /> Create Exam
                                </button>
                            </CanAccess>
                        </>
                    )}
                </div>
            </div>

            {needsSchoolSelection || !activeSchoolId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                    <p className="text-xs text-black/50">
                        Choose a school campus above to manage exams and schedules.
                    </p>
                </div>
            ) : (
                <>
                    <ExamsTable
                        exams={exams}
                        isLoading={isLoading}
                        onEdit={(exam) => {
                            setEditingExam(exam);
                            setShowCreateEdit(true);
                        }}
                        onManageSchedules={(exam) => setScheduleExam(exam)}
                        onDelete={(exam) => {
                            if (window.confirm(`Delete exam "${exam.name}"?`)) {
                                deleteExam.mutate(exam.id);
                            }
                        }}
                    />

                    <CreateEditExamDrawer
                        isOpen={showCreateEdit}
                        exam={editingExam}
                        instituteId={activeSchoolId}
                        academicYears={academicYears}
                        onClose={() => setShowCreateEdit(false)}
                    />

                    <ExamSchedulesDrawer
                        isOpen={Boolean(scheduleExam)}
                        exam={scheduleExam}
                        instituteId={activeSchoolId}
                        classes={classes}
                        onClose={() => setScheduleExam(null)}
                    />

                    <GradingScaleDrawer
                        isOpen={showGradingScale}
                        instituteId={activeSchoolId}
                        onClose={() => setShowGradingScale(false)}
                    />
                </>
            )}
        </div>
    );
}

export default function ExamsPage() {
    return (
        <RouteGuard permission="exam.view">
            <ExamsContent />
        </RouteGuard>
    );
}
