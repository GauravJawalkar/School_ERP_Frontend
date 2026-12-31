"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { extractApiErrorMessage } from "@/interceptors/ApiClient";
import { payrollService } from "../api/payroll.service";

export const payrollKeys = {
    all: ["payroll"] as const,
    structures: (inst?: number) => ["payroll", "structures", inst] as const,
    runs: (inst?: number) => ["payroll", "runs", inst] as const,
    runDetails: (id?: number) => ["payroll", "runDetails", id] as const,
    payslip: (id?: number) => ["payroll", "payslip", id] as const
};

export function useSalaryStructuresPage(params: {
    instituteId?: number;
    page?: number;
    limit?: number;
    search?: string;
}) {
    return useQuery({
        queryKey: ["payroll", "structures", "paged", params],
        queryFn: () => payrollService.listStructuresPage(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
}

export function usePayrollRunsPage(params: {
    instituteId?: number;
    page?: number;
    limit?: number;
    search?: string;
}) {
    return useQuery({
        queryKey: ["payroll", "runs", "paged", params],
        queryFn: () => payrollService.listRunsPage(params),
        enabled: Boolean(params.instituteId),
        staleTime: 20_000,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
}

export function useSalaryStructures(instituteId?: number) {
    return useQuery({
        queryKey: payrollKeys.structures(instituteId),
        queryFn: () => payrollService.listStructures(instituteId),
        enabled: Boolean(instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function usePayrollRuns(instituteId?: number) {
    return useQuery({
        queryKey: payrollKeys.runs(instituteId),
        queryFn: () => payrollService.listRuns(instituteId),
        enabled: Boolean(instituteId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
}

export function usePayrollRunDetails(runId?: number) {
    return useQuery({
        queryKey: payrollKeys.runDetails(runId),
        queryFn: () => payrollService.getRunDetails(runId!),
        enabled: Boolean(runId),
        staleTime: 15_000,
        refetchOnWindowFocus: false
    });
}

export function usePayslip(payslipId?: number) {
    return useQuery({
        queryKey: payrollKeys.payslip(payslipId),
        queryFn: () => payrollService.getPayslip(payslipId!),
        enabled: Boolean(payslipId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function usePayrollMutations() {
    const qc = useQueryClient();

    const upsertStructure = useMutation({
        mutationFn: ({ staffId, payload }: { staffId: number; payload: any }) =>
            payrollService.upsertStructure(staffId, payload),
        onSuccess: () => {
            toast.success("Salary structure saved");
            qc.invalidateQueries({ queryKey: ["payroll", "structures"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save structure"))
    });

    const generateRun = useMutation({
        mutationFn: payrollService.generateRun,
        onSuccess: (res) => {
            toast.success(res?.message || "Payroll generated");
            qc.invalidateQueries({ queryKey: ["payroll", "runs"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to generate payroll"))
    });

    const markPayslipPaid = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: any }) =>
            payrollService.markPayslipPaid(id, payload),
        onSuccess: () => {
            toast.success("Payslip marked as paid");
            qc.invalidateQueries({ queryKey: payrollKeys.all });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to mark paid"))
    });

    const markRunAllPaid = useMutation({
        mutationFn: ({ runId, payload }: { runId: number; payload: any }) =>
            payrollService.markRunAllPaid(runId, payload),
        onSuccess: () => {
            toast.success("All pending payslips marked as paid");
            qc.invalidateQueries({ queryKey: payrollKeys.all });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to settle payroll run"))
    });

    return { upsertStructure, generateRun, markPayslipPaid, markRunAllPaid };
}
