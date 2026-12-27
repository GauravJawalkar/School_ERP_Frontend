"use client";

import React, { useEffect, useState } from "react";
import { Printer, Loader2, ScrollText } from "lucide-react";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { RESULT_DISPLAY_MODE_OPTIONS } from "../../constants/exams.constants";
import { formatExamDate, formatExamTypeLabel } from "../../lib/exams.utils";
import { useStudentReportCard } from "../../hooks/useMarks";
import type { ResultDisplayMode } from "../../types/exams.types";

interface ReportCardPreviewDrawerProps {
    isOpen: boolean;
    examId?: number;
    studentId?: number;
    instituteId?: number;
    onClose: () => void;
}

export default function ReportCardPreviewDrawer({
    isOpen,
    examId,
    studentId,
    instituteId,
    onClose
}: ReportCardPreviewDrawerProps) {
    const { data: card, isLoading, error } = useStudentReportCard({
        examId: isOpen ? examId : undefined,
        studentId: isOpen ? studentId : undefined,
        instituteId
    });

    const [previewMode, setPreviewMode] = useState<ResultDisplayMode>("BOTH");

    useEffect(() => {
        if (card?.exam.resultDisplayMode) {
            setPreviewMode(card.exam.resultDisplayMode);
        }
    }, [card?.exam.resultDisplayMode]);

    const showGrade = previewMode === "GRADE" || previewMode === "BOTH";
    const showPercentage = previewMode === "PERCENTAGE" || previewMode === "BOTH";

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Report Card Preview"
            subtitle={card ? `${card.student.name} • ${card.exam.name}` : undefined}
            icon={<ScrollText size={15} />}
            size="xl"
            isPrintFriendly
            headerActions={
                <div className="flex items-center gap-2">
                    <select
                        value={previewMode}
                        onChange={(e) => setPreviewMode(e.target.value as ResultDisplayMode)}
                        className="h-8 px-2 rounded-lg border border-light-border bg-white text-[11px] font-medium"
                    >
                        {RESULT_DISPLAY_MODE_OPTIONS.map((m) => (
                            <option key={m.value} value={m.value}>
                                {m.label}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        disabled={!card}
                        onClick={() => window.print()}
                        className="h-8 px-3 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        <Printer size={13} /> Print
                    </button>
                </div>
            }
        >
            {isLoading ? (
                <div className="py-16 flex flex-col items-center gap-2 text-xs text-black/50">
                    <Loader2 size={20} className="animate-spin" />
                    Generating report card...
                </div>
            ) : error || !card ? (
                <div className="py-12 text-center text-xs text-rose-600">
                    {(error as any)?.response?.data?.message ||
                        "Could not load report card."}
                </div>
            ) : (
                <div className="space-y-6 text-xs text-black">
                    {/* School Header */}
                    <div className="text-center border-b-2 border-black pb-4 space-y-1">
                        <h1 className="text-xl font-bold tracking-tight">{card.school.name}</h1>
                        <p className="text-black/65">{card.school.address}</p>
                        <p className="text-[11px] text-black/50 tabular-nums">
                            {[
                                card.school.affiliationNumber
                                    ? `Aff. No: ${card.school.affiliationNumber}`
                                    : null,
                                card.school.phone,
                                card.school.email
                            ]
                                .filter(Boolean)
                                .join(" • ")}
                        </p>
                        <p className="inline-block mt-2 px-3 py-0.5 rounded-full bg-black text-white text-[10px] font-bold uppercase tracking-widest">
                            Progress Report Card — {card.exam.name} ({card.exam.academicYearName})
                        </p>
                    </div>

                    {/* Student Metadata */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-neutral-50 border border-light-border rounded-xl p-4">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">
                                Student Name
                            </span>
                            <span className="font-bold text-sm">{card.student.name}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">
                                Class &amp; Section
                            </span>
                            <span className="font-semibold">
                                Class {card.student.className || "—"}
                                {card.student.sectionName ? ` - ${card.student.sectionName}` : ""}
                            </span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">
                                Roll / Admission No
                            </span>
                            <span className="font-semibold tabular-nums">
                                {card.student.rollNo ?? "—"} / {card.student.admissionNo ?? "—"}
                            </span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">
                                Father&apos;s Name
                            </span>
                            <span className="font-medium">{card.student.fatherName || "—"}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">
                                Mother&apos;s Name
                            </span>
                            <span className="font-medium">{card.student.motherName || "—"}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-black/45 block">
                                Date of Birth
                            </span>
                            <span className="font-medium tabular-nums">
                                {formatExamDate(card.student.DOB)}
                            </span>
                        </div>
                    </div>

                    {/* Subject Marks Table */}
                    <div className="border border-black/20 rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-neutral-100 border-b border-black/20 text-left text-[10px] font-bold uppercase tracking-wider text-black/70">
                                    <th className="px-3.5 py-2.5">Subject</th>
                                    <th className="px-3 py-2.5 text-center">Max</th>
                                    <th className="px-3 py-2.5 text-center">Pass</th>
                                    <th className="px-3 py-2.5 text-center">Obtained</th>
                                    {showPercentage && (
                                        <th className="px-3 py-2.5 text-center">%</th>
                                    )}
                                    {showGrade && (
                                        <th className="px-3 py-2.5 text-center">Grade</th>
                                    )}
                                    <th className="px-3 py-2.5 text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-light-border">
                                {card.subjects.map((sub) => (
                                    <tr key={sub.scheduleId}>
                                        <td className="px-3.5 py-2.5 font-semibold">
                                            {sub.subjectName}
                                            <span className="text-[10px] font-normal text-black/45 ml-1.5">
                                                ({sub.subjectType})
                                            </span>
                                        </td>
                                        <td className="px-3 py-2.5 text-center tabular-nums">
                                            {sub.maxMarks}
                                        </td>
                                        <td className="px-3 py-2.5 text-center tabular-nums text-black/60">
                                            {sub.passingMarks}
                                        </td>
                                        <td className="px-3 py-2.5 text-center font-bold tabular-nums">
                                            {sub.entryStatus === "ABSENT"
                                                ? "AB"
                                                : sub.entryStatus === "EXEMPT"
                                                  ? "EX"
                                                  : sub.marksObtained ?? "—"}
                                        </td>
                                        {showPercentage && (
                                            <td className="px-3 py-2.5 text-center tabular-nums">
                                                {sub.percentage !== null
                                                    ? `${sub.percentage.toFixed(1)}%`
                                                    : "—"}
                                            </td>
                                        )}
                                        {showGrade && (
                                            <td className="px-3 py-2.5 text-center font-bold">
                                                {sub.grade || "—"}
                                            </td>
                                        )}
                                        <td className="px-3 py-2.5 text-center font-semibold text-[10px] uppercase">
                                            <span
                                                className={
                                                    sub.status === "PASS"
                                                        ? "text-emerald-700"
                                                        : sub.status === "FAIL" ||
                                                            sub.status === "ABSENT"
                                                          ? "text-rose-700"
                                                          : "text-black/50"
                                                }
                                            >
                                                {sub.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Overall Result Summary */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        <div className="p-3 rounded-xl border border-light-border bg-neutral-50">
                            <p className="text-[10px] font-bold uppercase text-black/45">Total</p>
                            <p className="text-base font-bold tabular-nums mt-0.5">
                                {card.overall.totalObtained} / {card.overall.totalMax}
                            </p>
                        </div>
                        {showPercentage && (
                            <div className="p-3 rounded-xl border border-light-border bg-neutral-50">
                                <p className="text-[10px] font-bold uppercase text-black/45">
                                    Percentage
                                </p>
                                <p className="text-base font-bold tabular-nums mt-0.5">
                                    {card.overall.percentage.toFixed(2)}%
                                </p>
                            </div>
                        )}
                        {showGrade && (
                            <div className="p-3 rounded-xl border border-light-border bg-neutral-50">
                                <p className="text-[10px] font-bold uppercase text-black/45">
                                    Overall Grade / GPA
                                </p>
                                <p className="text-base font-bold tabular-nums mt-0.5">
                                    {card.overall.overallGrade} ({card.overall.overallGpa})
                                </p>
                            </div>
                        )}
                        <div className="p-3 rounded-xl border border-light-border bg-neutral-50">
                            <p className="text-[10px] font-bold uppercase text-black/45">Result</p>
                            <p
                                className={`text-base font-bold mt-0.5 ${
                                    card.overall.resultStatus === "PASS"
                                        ? "text-emerald-700"
                                        : card.overall.resultStatus === "COMPARTMENT"
                                          ? "text-amber-700"
                                          : "text-rose-700"
                                }`}
                            >
                                {card.overall.resultStatus}
                            </p>
                        </div>
                    </div>

                    {/* Attendance & Exam Info */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-black/60 border-t border-light-border pt-3">
                        <span>
                            Exam Type: <strong>{formatExamTypeLabel(card.exam.examType)}</strong>
                        </span>
                        <span className="tabular-nums">
                            Attendance During Term:{" "}
                            <strong>
                                {card.attendance.totalDays > 0
                                    ? `${card.attendance.presentDays}/${card.attendance.totalDays} days (${card.attendance.percentage}%)`
                                    : "Not recorded"}
                            </strong>
                        </span>
                    </div>

                    {/* Grading Legend */}
                    {showGrade && (
                        <div className="space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                Grading Scale Reference
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {card.gradingBands.map((b) => (
                                    <span
                                        key={b.grade}
                                        className="px-2 py-0.5 rounded border border-light-border bg-neutral-50 text-[10px] tabular-nums"
                                    >
                                        <strong>{b.grade}</strong>: {b.minPercentage}–{b.maxPercentage}%
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Signatures */}
                    <div className="grid grid-cols-3 gap-6 pt-10 text-center text-[11px] font-semibold text-black/70">
                        <div className="border-t border-black/30 pt-2">Class Teacher</div>
                        <div className="border-t border-black/30 pt-2">Parent / Guardian</div>
                        <div className="border-t border-black/30 pt-2">Principal</div>
                    </div>
                </div>
            )}
        </SlideOverDrawer>
    );
}
