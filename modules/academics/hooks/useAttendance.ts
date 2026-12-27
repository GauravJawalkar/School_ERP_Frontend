"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { extractApiErrorMessage } from "@/interceptors/ApiClient";
import { academicsService } from "../api/academics.service";

export const attendanceKeys = {
    all: ["attendance"] as const,
    sheet: (params: Record<string, any>) => ["attendance", "sheet", params] as const,
    report: (params: Record<string, any>) => ["attendance", "report", params] as const,
    history: (params: Record<string, any>) => ["attendance", "history", params] as const
};

export function useAttendanceSheet(params: {
    instituteId?: number;
    classId?: number;
    sectionId?: number;
    date: string;
}) {
    return useQuery({
        queryKey: attendanceKeys.sheet(params),
        queryFn: () =>
            academicsService.getAttendanceSheet({
                instituteId: params.instituteId,
                classId: params.classId!,
                sectionId: params.sectionId,
                date: params.date
            }),
        enabled: Boolean(params.instituteId && params.classId && params.date),
        staleTime: 10_000,
        refetchOnWindowFocus: false
    });
}

export function useAttendanceReport(params: {
    instituteId?: number;
    academicYearId?: number;
    classId?: number;
    sectionId?: number;
    month: string;
}) {
    return useQuery({
        queryKey: attendanceKeys.report(params),
        queryFn: () =>
            academicsService.getAttendanceReport({
                instituteId: params.instituteId,
                academicYearId: params.academicYearId,
                classId: params.classId!,
                sectionId: params.sectionId,
                month: params.month
            }),
        enabled: Boolean(params.instituteId && params.classId && params.month),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
}

export function useStudentAttendanceHistory(params: {
    studentId?: number;
    instituteId?: number;
    month?: string;
    academicYearId?: number;
}) {
    return useQuery({
        queryKey: attendanceKeys.history(params),
        queryFn: () =>
            academicsService.getStudentAttendanceHistory({
                studentId: params.studentId!,
                instituteId: params.instituteId,
                month: params.month,
                academicYearId: params.academicYearId
            }),
        enabled: Boolean(params.studentId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
}

export function useAttendanceMutations() {
    const qc = useQueryClient();

    const bulkMark = useMutation({
        mutationFn: academicsService.bulkMarkAttendance,
        onSuccess: (res) => {
            toast.success(res?.message || "Attendance saved successfully");
            qc.invalidateQueries({ queryKey: attendanceKeys.all });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save attendance"))
    });

    return { bulkMark };
}
