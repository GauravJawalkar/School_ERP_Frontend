"use client";

import React from "react";
import {
    ATTENDANCE_STATUS_META,
    ATTENDANCE_STATUS_ORDER
} from "../constants/academics.constants";
import type { StudentAttendanceStatus } from "../types/academics.types";

interface AttendanceRowProps {
    studentId: number;
    studentName: string;
    rollNo: number | null;
    admissionNo: number | null;
    sectionName: string | null;
    status: StudentAttendanceStatus | null;
    remarks: string;
    canEdit: boolean;
    onStatusChange: (studentId: number, status: StudentAttendanceStatus) => void;
    onRemarksChange: (studentId: number, remarks: string) => void;
}

const AttendanceRow = React.memo(function AttendanceRow({
    studentId,
    studentName,
    rollNo,
    admissionNo,
    sectionName,
    status,
    remarks,
    canEdit,
    onStatusChange,
    onRemarksChange
}: AttendanceRowProps) {
    return (
        <tr className="hover:bg-neutral-50/50 transition-colors">
            <td className="px-4 py-3 text-xs font-semibold text-black/65 tabular-nums whitespace-nowrap">
                {rollNo ?? "—"}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
                <span className="text-xs font-bold text-black block">{studentName}</span>
                <span className="text-[10px] text-black/45 tabular-nums block">
                    Adm #{admissionNo ?? "—"}
                    {sectionName ? ` • Sec ${sectionName}` : ""}
                </span>
            </td>
            <td className="px-4 py-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                    {ATTENDANCE_STATUS_ORDER.map((st) => {
                        const meta = ATTENDANCE_STATUS_META[st];
                        const isSelected = status === st;
                        return (
                            <button
                                key={st}
                                type="button"
                                disabled={!canEdit}
                                onClick={() => onStatusChange(studentId, st)}
                                title={meta.label}
                                className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold transition cursor-pointer whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60 ${
                                    isSelected ? meta.activeClass : meta.inactiveClass
                                }`}
                            >
                                {meta.short}
                                <span className="hidden xl:inline ml-1 font-medium">
                                    {meta.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </td>
            <td className="px-4 py-3">
                <input
                    type="text"
                    disabled={!canEdit}
                    value={remarks}
                    onChange={(e) => onRemarksChange(studentId, e.target.value)}
                    placeholder="Optional note..."
                    className="w-full min-w-[140px] h-8 px-2.5 rounded-md border border-light-border bg-white text-xs focus:outline-none focus:ring-2 focus:ring-black/10 disabled:bg-neutral-50"
                />
            </td>
        </tr>
    );
});

export default AttendanceRow;
