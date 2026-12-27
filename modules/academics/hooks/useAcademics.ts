"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { extractApiErrorMessage } from "@/interceptors/ApiClient";
import { academicsService } from "../api/academics.service";

export const academicKeys = {
    all: ["academics"] as const,
    subjects: (params: Record<string, any>) => ["academics", "subjects", params] as const,
    classSubjects: (params: Record<string, any>) =>
        ["academics", "classSubjects", params] as const,
    allocations: (params: Record<string, any>) => ["academics", "allocations", params] as const,
    timetable: (params: Record<string, any>) => ["academics", "timetable", params] as const
};

export function useSubjects(params: {
    instituteId?: number;
    search?: string;
    includeInactive?: boolean;
}) {
    return useQuery({
        queryKey: academicKeys.subjects(params),
        queryFn: () => academicsService.listSubjects(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useClassSubjects(params: {
    instituteId?: number;
    classId?: number;
    academicYearId?: number;
}) {
    return useQuery({
        queryKey: academicKeys.classSubjects(params),
        queryFn: () => academicsService.listClassSubjects(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useAllocations(params: {
    instituteId?: number;
    academicYearId?: number;
    classId?: number;
    sectionId?: number;
    teacherId?: number;
}) {
    return useQuery({
        queryKey: academicKeys.allocations(params),
        queryFn: () => academicsService.listAllocations(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useTimetable(params: {
    instituteId?: number;
    academicYearId?: number;
    classId?: number;
    sectionId?: number;
    teacherId?: number;
    enabled?: boolean;
}) {
    const { enabled = true, ...query } = params;
    return useQuery({
        queryKey: academicKeys.timetable(query),
        queryFn: () => academicsService.getTimetable(query),
        enabled: enabled && Boolean(query.instituteId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
}

export function useAcademicMutations() {
    const qc = useQueryClient();

    const createSubject = useMutation({
        mutationFn: academicsService.createSubject,
        onSuccess: () => {
            toast.success("Subject created successfully");
            qc.invalidateQueries({ queryKey: ["academics", "subjects"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to create subject"))
    });

    const updateSubject = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: any }) =>
            academicsService.updateSubject(id, payload),
        onSuccess: () => {
            toast.success("Subject updated successfully");
            qc.invalidateQueries({ queryKey: ["academics", "subjects"] });
            qc.invalidateQueries({ queryKey: ["academics", "classSubjects"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to update subject"))
    });

    const deleteSubject = useMutation({
        mutationFn: academicsService.deleteSubject,
        onSuccess: () => {
            toast.success("Subject deleted");
            qc.invalidateQueries({ queryKey: ["academics", "subjects"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to delete subject"))
    });

    const createClassSubject = useMutation({
        mutationFn: academicsService.createClassSubject,
        onSuccess: () => {
            toast.success("Subject mapped to class");
            qc.invalidateQueries({ queryKey: ["academics", "classSubjects"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to map subject to class"))
    });

    const deleteClassSubject = useMutation({
        mutationFn: academicsService.deleteClassSubject,
        onSuccess: () => {
            toast.success("Class subject removed");
            qc.invalidateQueries({ queryKey: ["academics", "classSubjects"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to remove class subject"))
    });

    const createAllocation = useMutation({
        mutationFn: academicsService.createAllocation,
        onSuccess: () => {
            toast.success("Teacher allocated to subject");
            qc.invalidateQueries({ queryKey: ["academics", "allocations"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to allocate teacher"))
    });

    const deleteAllocation = useMutation({
        mutationFn: academicsService.deleteAllocation,
        onSuccess: () => {
            toast.success("Teacher allocation removed");
            qc.invalidateQueries({ queryKey: ["academics", "allocations"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to remove allocation"))
    });

    const createTimetableSlot = useMutation({
        mutationFn: academicsService.createTimetableSlot,
        onSuccess: () => {
            toast.success("Period added to timetable");
            qc.invalidateQueries({ queryKey: ["academics", "timetable"] });
            qc.invalidateQueries({ queryKey: ["academics", "allocations"] });
            qc.invalidateQueries({ queryKey: ["academics", "classSubjects"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Could not schedule period"))
    });

    const updateTimetableSlot = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: any }) =>
            academicsService.updateTimetableSlot(id, payload),
        onSuccess: () => {
            toast.success("Period updated");
            qc.invalidateQueries({ queryKey: ["academics", "timetable"] });
            qc.invalidateQueries({ queryKey: ["academics", "allocations"] });
            qc.invalidateQueries({ queryKey: ["academics", "classSubjects"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Could not update period"))
    });

    const deleteTimetableSlot = useMutation({
        mutationFn: academicsService.deleteTimetableSlot,
        onSuccess: () => {
            toast.success("Period removed from timetable");
            qc.invalidateQueries({ queryKey: ["academics", "timetable"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Could not delete period"))
    });

    return {
        createSubject,
        updateSubject,
        deleteSubject,
        createClassSubject,
        deleteClassSubject,
        createAllocation,
        deleteAllocation,
        createTimetableSlot,
        updateTimetableSlot,
        deleteTimetableSlot
    };
}
