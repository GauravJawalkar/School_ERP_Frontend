"use client";

import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { extractApiErrorMessage } from "@/interceptors/ApiClient";
import { studentsService } from "../api/students.service";
import { STUDENT_QUERY_KEYS } from "../constants/students.constants";
import type {
    CreateStudentPayload,
    PromotionType,
    StudentFilters,
    StudentStatus,
    UpdateStudentPayload
} from "../types/students.types";

export function useStudentsList(filters: StudentFilters, enabled = true) {
    return useQuery({
        queryKey: STUDENT_QUERY_KEYS.list(filters),
        queryFn: () => studentsService.list(filters),
        enabled,
        staleTime: 30_000,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
}

export function useStudentProfile(studentId: number, instituteId?: number, enabled = true) {
    return useQuery({
        queryKey: STUDENT_QUERY_KEYS.profile(studentId, instituteId),
        queryFn: () => studentsService.getProfile(studentId, instituteId),
        enabled: enabled && studentId > 0,
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useStudentMutations() {
    const queryClient = useQueryClient();

    const invalidateStudents = () => {
        queryClient.invalidateQueries({ queryKey: STUDENT_QUERY_KEYS.all });
        queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
    };

    const createStudent = useMutation({
        mutationFn: (payload: CreateStudentPayload) => studentsService.create(payload),
        onSuccess: () => {
            toast.success("Student enrolled successfully!");
            invalidateStudents();
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Failed to enroll student."))
    });

    const updateStudent = useMutation({
        mutationFn: ({
            studentId,
            payload
        }: {
            studentId: number;
            payload: UpdateStudentPayload;
        }) => studentsService.update(studentId, payload),
        onSuccess: (_, vars) => {
            toast.success("Student details updated!");
            queryClient.invalidateQueries({ queryKey: STUDENT_QUERY_KEYS.all });
            queryClient.invalidateQueries({
                queryKey: ["students", "profile", String(vars.studentId)]
            });
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Failed to update student."))
    });

    const updateStudentStatus = useMutation({
        mutationFn: ({
            studentId,
            status,
            reason,
            instituteId
        }: {
            studentId: number;
            status: StudentStatus;
            reason?: string;
            instituteId?: number;
        }) => studentsService.updateStatus(studentId, { status, reason, instituteId }),
        onSuccess: (res) => {
            toast.success(res?.message || "Student status updated!");
            invalidateStudents();
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Failed to update status."))
    });

    const transferStudent = useMutation({
        mutationFn: ({
            studentId,
            newSectionId,
            reason,
            instituteId
        }: {
            studentId: number;
            newSectionId: number;
            reason?: string;
            instituteId?: number;
        }) => studentsService.transfer(studentId, { newSectionId, reason, instituteId }),
        onSuccess: () => {
            toast.success("Student transferred successfully!");
            invalidateStudents();
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Failed to transfer student."))
    });

    const promoteStudent = useMutation({
        mutationFn: ({
            studentId,
            targetAcademicYearId,
            targetClassId,
            targetSectionId,
            promotionType,
            instituteId
        }: {
            studentId: number;
            targetAcademicYearId: number;
            targetClassId?: number;
            targetSectionId?: number | null;
            promotionType?: PromotionType;
            instituteId?: number;
        }) =>
            studentsService.promote(studentId, {
                targetAcademicYearId,
                targetClassId,
                targetSectionId,
                promotionType,
                instituteId
            }),
        onSuccess: (res) => {
            toast.success(res?.message || "Student promoted successfully!");
            invalidateStudents();
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Failed to promote student."))
    });

    const bulkPromote = useMutation({
        mutationFn: studentsService.bulkPromote,
        onSuccess: (data) => {
            toast.success(
                `Promoted ${data.succeeded.length} student(s). ${data.failed.length} failed.`
            );
            invalidateStudents();
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Bulk promotion failed."))
    });

    const bulkImport = useMutation({
        mutationFn: studentsService.bulkImport,
        onSuccess: (data) => {
            toast.success(
                `Imported ${data.importedCount} student(s). ${data.failedCount} skipped.`
            );
            invalidateStudents();
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Bulk import failed."))
    });

    return {
        createStudent,
        updateStudent,
        updateStudentStatus,
        transferStudent,
        promoteStudent,
        bulkPromote,
        bulkImport
    };
}
