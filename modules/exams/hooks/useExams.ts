"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { extractApiErrorMessage } from "@/interceptors/ApiClient";
import { examsService } from "../api/exams.service";
import type { ExamStatus } from "../types/exams.types";

export const examKeys = {
    all: ["exams"] as const,
    list: (params: Record<string, any>) => ["exams", "list", params] as const,
    schedules: (params: Record<string, any>) => ["exams", "schedules", params] as const,
    gradingScale: (instituteId?: number) => ["exams", "gradingScale", instituteId] as const
};

export function useExamsPage(params: {
    instituteId?: number;
    academicYearId?: number;
    status?: ExamStatus;
    search?: string;
    page?: number;
    limit?: number;
}) {
    return useQuery({
        queryKey: ["exams", "list", "paged", params],
        queryFn: () => examsService.listExamsPage(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
}

export function useExams(params: {
    instituteId?: number;
    academicYearId?: number;
    status?: ExamStatus;
    search?: string;
}) {
    return useQuery({
        queryKey: examKeys.list(params),
        queryFn: () => examsService.listExams(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useExamSchedules(params: {
    instituteId?: number;
    examId?: number;
    classId?: number;
}) {
    return useQuery({
        queryKey: examKeys.schedules(params),
        queryFn: () => examsService.listSchedules(params),
        enabled: Boolean(params.instituteId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
}

export function useGradingScale(instituteId?: number) {
    return useQuery({
        queryKey: examKeys.gradingScale(instituteId),
        queryFn: () => examsService.getGradingScale(instituteId),
        enabled: Boolean(instituteId),
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });
}

export function useExamMutations() {
    const qc = useQueryClient();

    const createExam = useMutation({
        mutationFn: examsService.createExam,
        onSuccess: () => {
            toast.success("Exam created successfully");
            qc.invalidateQueries({ queryKey: ["exams", "list"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to create exam"))
    });

    const updateExam = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: any }) =>
            examsService.updateExam(id, payload),
        onSuccess: () => {
            toast.success("Exam updated successfully");
            qc.invalidateQueries({ queryKey: ["exams"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to update exam"))
    });

    const deleteExam = useMutation({
        mutationFn: examsService.deleteExam,
        onSuccess: () => {
            toast.success("Exam deleted");
            qc.invalidateQueries({ queryKey: ["exams", "list"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to delete exam"))
    });

    const createSchedule = useMutation({
        mutationFn: examsService.createSchedule,
        onSuccess: () => {
            toast.success("Subject scheduled");
            qc.invalidateQueries({ queryKey: ["exams"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to schedule subject"))
    });

    const deleteSchedule = useMutation({
        mutationFn: examsService.deleteSchedule,
        onSuccess: () => {
            toast.success("Schedule removed");
            qc.invalidateQueries({ queryKey: ["exams"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to delete schedule"))
    });

    const saveGradingScale = useMutation({
        mutationFn: examsService.saveGradingScale,
        onSuccess: () => {
            toast.success("Grading scale saved");
            qc.invalidateQueries({ queryKey: ["exams", "gradingScale"] });
            qc.invalidateQueries({ queryKey: ["marks"] });
            qc.invalidateQueries({ queryKey: ["reportCards"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save grading scale"))
    });

    return {
        createExam,
        updateExam,
        deleteExam,
        createSchedule,
        deleteSchedule,
        saveGradingScale
    };
}
