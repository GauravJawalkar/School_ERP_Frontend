"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { extractApiErrorMessage } from "@/interceptors/ApiClient";
import { examsService } from "../api/exams.service";

export const marksKeys = {
    all: ["marks"] as const,
    sheet: (params: Record<string, any>) => ["marks", "sheet", params] as const,
    reportCards: (params: Record<string, any>) => ["reportCards", "class", params] as const,
    studentCard: (params: Record<string, any>) => ["reportCards", "student", params] as const
};

export function useMarksSheet(params: {
    instituteId?: number;
    examScheduleId?: number;
    sectionId?: number;
}) {
    return useQuery({
        queryKey: marksKeys.sheet(params),
        queryFn: () =>
            examsService.getMarksSheet({
                instituteId: params.instituteId,
                examScheduleId: params.examScheduleId!,
                sectionId: params.sectionId
            }),
        enabled: Boolean(params.instituteId && params.examScheduleId),
        staleTime: 10_000,
        refetchOnWindowFocus: false
    });
}

export function useClassReportCards(params: {
    instituteId?: number;
    examId?: number;
    classId?: number;
    sectionId?: number;
}) {
    return useQuery({
        queryKey: marksKeys.reportCards(params),
        queryFn: () =>
            examsService.listClassReportCards({
                instituteId: params.instituteId,
                examId: params.examId!,
                classId: params.classId!,
                sectionId: params.sectionId
            }),
        enabled: Boolean(params.instituteId && params.examId && params.classId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
}

export function useStudentReportCard(params: {
    examId?: number;
    studentId?: number;
    instituteId?: number;
}) {
    return useQuery({
        queryKey: marksKeys.studentCard(params),
        queryFn: () =>
            examsService.getStudentReportCard({
                examId: params.examId!,
                studentId: params.studentId!,
                instituteId: params.instituteId
            }),
        enabled: Boolean(params.examId && params.studentId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useMarksMutations() {
    const qc = useQueryClient();

    const bulkSaveMarks = useMutation({
        mutationFn: examsService.bulkSaveMarks,
        onSuccess: (res) => {
            toast.success(res?.message || "Marks saved successfully");
            qc.invalidateQueries({ queryKey: ["marks"] });
            qc.invalidateQueries({ queryKey: ["reportCards"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save marks"))
    });

    const togglePublish = useMutation({
        mutationFn: ({
            scheduleId,
            isPublished,
            instituteId
        }: {
            scheduleId: number;
            isPublished: boolean;
            instituteId?: number;
        }) => examsService.togglePublishMarks(scheduleId, { isPublished, instituteId }),
        onSuccess: (res) => {
            toast.success(res?.message || "Publish state updated");
            qc.invalidateQueries({ queryKey: ["marks"] });
            qc.invalidateQueries({ queryKey: ["exams"] });
            qc.invalidateQueries({ queryKey: ["reportCards"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to update publish status"))
    });

    return { bulkSaveMarks, togglePublish };
}
