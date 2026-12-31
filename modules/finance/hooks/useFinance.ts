"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { extractApiErrorMessage } from "@/interceptors/ApiClient";
import { financeService } from "../api/finance.service";

export const financeKeys = {
    all: ["finance"] as const,
    feeHeads: (instituteId?: number) => ["finance", "feeHeads", instituteId] as const,
    feeStructures: (params: Record<string, any>) => ["finance", "feeStructures", params] as const,
    installments: (params: Record<string, any>) => ["finance", "installments", params] as const,
    invoices: (params: Record<string, any>) => ["finance", "invoices", params] as const,
    studentFees: (studentId?: number, instituteId?: number) =>
        ["finance", "studentFees", studentId, instituteId] as const,
    receipt: (receiptNo?: string, instituteId?: number) =>
        ["finance", "receipt", receiptNo, instituteId] as const,
    defaulters: (params: Record<string, any>) => ["finance", "defaulters", params] as const,
    reports: (params: Record<string, any>) => ["finance", "reports", params] as const
};

export function useFeeHeads(instituteId?: number) {
    return useQuery({
        queryKey: financeKeys.feeHeads(instituteId),
        queryFn: () => financeService.getFeeHeads(instituteId),
        enabled: Boolean(instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useFeeStructures(params: {
    instituteId?: number;
    classId?: number;
    academicYearId?: number;
}) {
    return useQuery({
        queryKey: financeKeys.feeStructures(params),
        queryFn: () => financeService.getFeeStructures(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useInstallments(params: { instituteId?: number; academicYearId?: number }) {
    return useQuery({
        queryKey: financeKeys.installments(params),
        queryFn: () => financeService.getInstallments(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useStudentFeesOverview(studentId?: number, instituteId?: number) {
    return useQuery({
        queryKey: financeKeys.studentFees(studentId, instituteId),
        queryFn: () => financeService.getStudentFeesOverview(studentId!, instituteId),
        enabled: Boolean(studentId),
        staleTime: 15_000,
        refetchOnWindowFocus: false
    });
}

export function useInvoices(params: {
    instituteId?: number;
    studentId?: number;
    classId?: number;
    academicYearId?: number;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
}) {
    return useQuery({
        queryKey: financeKeys.invoices(params),
        queryFn: () => financeService.listInvoices(params),
        enabled: Boolean(params.instituteId),
        staleTime: 15_000,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
}

export function useReceipt(receiptNo?: string, instituteId?: number) {
    return useQuery({
        queryKey: financeKeys.receipt(receiptNo, instituteId),
        queryFn: () => financeService.getReceipt(receiptNo!, instituteId),
        enabled: Boolean(receiptNo),
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });
}

export function useDefaulters(params: {
    instituteId?: number;
    classId?: number;
    academicYearId?: number;
    search?: string;
    minOverdueDays?: number;
    page?: number;
    limit?: number;
}) {
    return useQuery({
        queryKey: financeKeys.defaulters(params),
        queryFn: () => financeService.getDefaulters(params),
        enabled: Boolean(params.instituteId),
        staleTime: 20_000,
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
}

export function useFinanceReports(params: {
    instituteId?: number;
    academicYearId?: number;
    classId?: number;
    fromDate?: string;
    toDate?: string;
}) {
    return useQuery({
        queryKey: financeKeys.reports(params),
        queryFn: () => financeService.getReports(params),
        enabled: Boolean(params.instituteId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });
}

export function useFinanceMutations() {
    const qc = useQueryClient();

    const invalidateAll = () => {
        qc.invalidateQueries({ queryKey: financeKeys.all });
    };

    const createFeeHead = useMutation({
        mutationFn: financeService.createFeeHead,
        onSuccess: () => {
            toast.success("Fee head created successfully");
            qc.invalidateQueries({ queryKey: ["finance", "feeHeads"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to create fee head"))
    });

    const createFeeStructure = useMutation({
        mutationFn: financeService.createFeeStructure,
        onSuccess: () => {
            toast.success("Fee structure created successfully");
            qc.invalidateQueries({ queryKey: ["finance", "feeStructures"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to create fee structure"))
    });

    const updateFeeStructure = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: any }) =>
            financeService.updateFeeStructure(id, payload),
        onSuccess: () => {
            toast.success("Fee structure updated");
            qc.invalidateQueries({ queryKey: ["finance", "feeStructures"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to update fee structure"))
    });

    const deleteFeeStructure = useMutation({
        mutationFn: financeService.deleteFeeStructure,
        onSuccess: () => {
            toast.success("Fee structure deleted");
            qc.invalidateQueries({ queryKey: ["finance", "feeStructures"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to delete fee structure"))
    });

    const createInstallment = useMutation({
        mutationFn: financeService.createInstallment,
        onSuccess: () => {
            toast.success("Installment created successfully");
            qc.invalidateQueries({ queryKey: ["finance", "installments"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to create installment"))
    });

    const updateInstallment = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: any }) =>
            financeService.updateInstallment(id, payload),
        onSuccess: () => {
            toast.success("Installment updated");
            qc.invalidateQueries({ queryKey: ["finance", "installments"] });
            qc.invalidateQueries({ queryKey: ["finance", "studentFees"] });
            qc.invalidateQueries({ queryKey: ["finance", "invoices"] });
            qc.invalidateQueries({ queryKey: ["finance", "defaulters"] });
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to update installment"))
    });

    const assignFees = useMutation({
        mutationFn: ({ studentId, payload }: { studentId: number; payload: any }) =>
            financeService.assignFees(studentId, payload),
        onSuccess: (res) => {
            toast.success(res?.message || "Fees assigned successfully");
            invalidateAll();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to assign fees"))
    });

    const generateInvoice = useMutation({
        mutationFn: financeService.generateInvoice,
        onSuccess: () => {
            toast.success("Invoice generated successfully");
            invalidateAll();
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to generate invoice"))
    });

    const bulkGenerateInvoices = useMutation({
        mutationFn: financeService.bulkGenerateInvoices,
        onSuccess: (res) => {
            toast.success(
                `Generated ${res.generatedCount} invoice(s)${
                    res.skippedCount > 0 ? `, skipped ${res.skippedCount}` : ""
                }`
            );
            invalidateAll();
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to bulk generate invoices"))
    });

    const collectPayment = useMutation({
        mutationFn: financeService.collectPayment,
        onSuccess: (res) => {
            toast.success(res?.message || "Payment recorded successfully");
            invalidateAll();
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to collect payment"))
    });

    const applyWaiver = useMutation({
        mutationFn: financeService.applyWaiver,
        onSuccess: (res) => {
            toast.success(res?.message || "Waiver applied successfully");
            invalidateAll();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to apply waiver"))
    });

    const refundTransaction = useMutation({
        mutationFn: financeService.refundTransaction,
        onSuccess: (res) => {
            toast.success(res?.message || "Payment refunded successfully");
            invalidateAll();
        },
        onError: (err) =>
            toast.error(extractApiErrorMessage(err, "Failed to refund payment"))
    });

    return {
        createFeeHead,
        createFeeStructure,
        updateFeeStructure,
        deleteFeeStructure,
        createInstallment,
        updateInstallment,
        assignFees,
        generateInvoice,
        bulkGenerateInvoices,
        collectPayment,
        applyWaiver,
        refundTransaction
    };
}
