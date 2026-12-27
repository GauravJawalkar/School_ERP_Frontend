"use client";

import React from "react";
import {
    MARKS_ENTRY_STATUS_META,
    MARKS_ENTRY_STATUS_ORDER
} from "../../constants/exams.constants";
import { resolveGradeClient } from "../../lib/exams.utils";
import type {
    GradingBand,
    MarksEntryStatus,
    ResultDisplayMode
} from "../../types/exams.types";

interface MarksEntryRowProps {
    studentId: number;
    studentName: string;
    rollNo: number | null;
    admissionNo: number | null;
    sectionName: string | null;
    entryStatus: MarksEntryStatus;
    marksValue: string;
    remarks: string;
    maxMarks: number;
    passingMarks: number;
    resultDisplayMode: ResultDisplayMode;
    gradingBands: GradingBand[];
    disabled: boolean;
    rowIndex: number;
    onStatusChange: (studentId: number, status: MarksEntryStatus) => void;
    onMarksChange: (studentId: number, value: string) => void;
    onRemarksChange: (studentId: number, remarks: string) => void;
    onNavigateRow: (targetIndex: number) => void;
}

const MarksEntryRow = React.memo(function MarksEntryRow({
    studentId,
    studentName,
    rollNo,
    admissionNo,
    sectionName,
    entryStatus,
    marksValue,
    remarks,
    maxMarks,
    passingMarks,
    resultDisplayMode,
    gradingBands,
    disabled,
    rowIndex,
    onStatusChange,
    onMarksChange,
    onRemarksChange,
    onNavigateRow
}: MarksEntryRowProps) {
    const isPresent = entryStatus === "PRESENT";
    const parsedNum = marksValue.trim() === "" ? null : Number(marksValue);
    const isInvalid =
        isPresent &&
        parsedNum !== null &&
        (isNaN(parsedNum) || parsedNum < 0 || parsedNum > maxMarks);

    const pct =
        isPresent && parsedNum !== null && !isInvalid && maxMarks > 0
            ? Math.round((parsedNum / maxMarks) * 10000) / 100
            : null;
    const grade = pct !== null ? resolveGradeClient(pct, gradingBands) : null;
    const isFail =
        isPresent && parsedNum !== null && !isInvalid && parsedNum < passingMarks;

    return (
        <tr className="hover:bg-neutral-50/50 transition-colors">
            <td className="px-4 py-2.5 text-xs font-semibold text-black/60 tabular-nums whitespace-nowrap">
                {rollNo ?? "—"}
            </td>
            <td className="px-4 py-2.5 whitespace-nowrap">
                <span className="text-xs font-bold text-black block">{studentName}</span>
                <span className="text-[10px] text-black/45 tabular-nums block">
                    Adm #{admissionNo ?? "—"}
                    {sectionName ? ` • Sec ${sectionName}` : ""}
                </span>
            </td>
            <td className="px-4 py-2.5">
                <div className="flex items-center gap-1">
                    {MARKS_ENTRY_STATUS_ORDER.map((st) => {
                        const meta = MARKS_ENTRY_STATUS_META[st];
                        const active = entryStatus === st;
                        return (
                            <button
                                key={st}
                                type="button"
                                disabled={disabled}
                                onClick={() => onStatusChange(studentId, st)}
                                title={meta.label}
                                className={`h-7 px-2 rounded-md border text-[11px] font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                                    active ? meta.activeClass : meta.inactiveClass
                                }`}
                            >
                                {meta.short}
                            </button>
                        );
                    })}
                </div>
            </td>
            <td className="px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                    <input
                        data-marks-row-index={rowIndex}
                        type="number"
                        step="0.5"
                        min="0"
                        max={maxMarks}
                        disabled={disabled || !isPresent}
                        value={isPresent ? marksValue : ""}
                        onChange={(e) => onMarksChange(studentId, e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === "ArrowDown") {
                                e.preventDefault();
                                onNavigateRow(rowIndex + 1);
                            } else if (e.key === "ArrowUp") {
                                e.preventDefault();
                                onNavigateRow(Math.max(0, rowIndex - 1));
                            }
                        }}
                        placeholder={isPresent ? `0–${maxMarks}` : entryStatus}
                        className={`w-24 h-8 px-2.5 rounded-md border text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 disabled:bg-neutral-100 disabled:text-black/40 ${
                            isInvalid
                                ? "border-rose-500 bg-rose-50 text-rose-700 focus:ring-rose-200"
                                : isFail
                                  ? "border-amber-400 bg-amber-50/60 text-amber-900 focus:ring-amber-200"
                                  : "border-light-border bg-white focus:ring-black/10"
                        }`}
                    />
                    <span className="text-[11px] text-black/45 tabular-nums whitespace-nowrap">
                        / {maxMarks}
                    </span>
                </div>
                {isInvalid && (
                    <span className="text-[10px] text-rose-600 font-medium block mt-0.5">
                        Must be 0–{maxMarks}
                    </span>
                )}
            </td>
            <td className="px-4 py-2.5 text-center whitespace-nowrap tabular-nums">
                {entryStatus === "ABSENT" ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        AB
                    </span>
                ) : entryStatus === "EXEMPT" ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        EX
                    </span>
                ) : pct === null ? (
                    <span className="text-xs text-black/35">—</span>
                ) : (
                    <div className="inline-flex items-center gap-1.5">
                        {(resultDisplayMode === "PERCENTAGE" || resultDisplayMode === "BOTH") && (
                            <span
                                className={`text-xs font-semibold ${
                                    isFail ? "text-rose-700" : "text-black/80"
                                }`}
                            >
                                {pct.toFixed(1)}%
                            </span>
                        )}
                        {(resultDisplayMode === "GRADE" || resultDisplayMode === "BOTH") && (
                            <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    isFail
                                        ? "bg-rose-50 text-rose-700 border-rose-200"
                                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                }`}
                            >
                                {grade}
                            </span>
                        )}
                    </div>
                )}
            </td>
            <td className="px-4 py-2.5">
                <input
                    type="text"
                    disabled={disabled}
                    value={remarks}
                    onChange={(e) => onRemarksChange(studentId, e.target.value)}
                    placeholder="Optional remark..."
                    className="w-full min-w-[140px] h-8 px-2.5 rounded-md border border-light-border bg-white text-xs focus:outline-none focus:ring-2 focus:ring-black/10 disabled:bg-neutral-50"
                />
            </td>
        </tr>
    );
});

export default MarksEntryRow;
