import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type {
    PayrollPaymentMode,
    PayrollRunRow,
    PayslipDetail,
    PayslipRow,
    SalaryStructureRow
} from "../types/payroll.types";

const URL = `${BASE_URL}/payroll`;

export const payrollService = {
    async listStructures(instituteId?: number): Promise<SalaryStructureRow[]> {
        const res = await ApiClient.get(`${URL}/structures`, {
            params: instituteId ? { instituteId, all: "true" } : { all: "true" }
        });
        return res.data?.data || [];
    },
    async listStructuresPage(params: {
        instituteId?: number;
        page?: number;
        limit?: number;
        search?: string;
    }) {
        const res = await ApiClient.get(`${URL}/structures`, { params });
        return {
            data: (res.data?.data || []) as SalaryStructureRow[],
            pagination: res.data?.pagination || {
                total: (res.data?.data || []).length,
                page: params.page || 1,
                limit: params.limit || 15,
                totalPages: 1
            }
        };
    },
    async upsertStructure(
        staffId: number,
        payload: {
            instituteId?: number;
            basicSalary: number;
            hra: number;
            da: number;
            otherAllowances: number;
            pfDeduction: number;
            taxDeduction: number;
            otherDeductions: number;
            effectiveFrom?: string | null;
        }
    ) {
        const res = await ApiClient.put(`${URL}/structures/${staffId}`, payload);
        return res.data;
    },
    async listRuns(instituteId?: number): Promise<PayrollRunRow[]> {
        const res = await ApiClient.get(`${URL}/runs`, {
            params: instituteId ? { instituteId } : {}
        });
        return res.data?.data || [];
    },
    async listRunsPage(params: {
        instituteId?: number;
        page?: number;
        limit?: number;
        search?: string;
    }) {
        const res = await ApiClient.get(`${URL}/runs`, { params });
        return {
            data: (res.data?.data || []) as PayrollRunRow[],
            pagination: res.data?.pagination || {
                total: (res.data?.data || []).length,
                page: params.page || 1,
                limit: params.limit || 15,
                totalPages: 1
            }
        };
    },
    async getRunDetails(runId: number): Promise<{ run: PayrollRunRow; payslips: PayslipRow[] }> {
        const res = await ApiClient.get(`${URL}/runs/${runId}`);
        return res.data?.data;
    },
    async generateRun(payload: { instituteId?: number; month: string; notes?: string | null }) {
        const res = await ApiClient.post(`${URL}/runs/generate`, payload);
        return res.data;
    },
    async markPayslipPaid(
        payslipId: number,
        payload: {
            paymentMode: PayrollPaymentMode;
            paymentReference?: string | null;
            remarks?: string | null;
        }
    ) {
        const res = await ApiClient.patch(`${URL}/payslips/${payslipId}/pay`, payload);
        return res.data;
    },
    async markRunAllPaid(
        runId: number,
        payload: { paymentMode: PayrollPaymentMode; paymentReference?: string | null }
    ) {
        const res = await ApiClient.patch(`${URL}/runs/${runId}/pay-all`, payload);
        return res.data;
    },
    async getPayslip(payslipId: number): Promise<PayslipDetail> {
        const res = await ApiClient.get(`${URL}/payslips/${payslipId}`);
        return res.data?.data;
    },
    async exportRunCsv(runId: number): Promise<Blob> {
        const res = await ApiClient.get(`${URL}/runs/${runId}/export`, { responseType: "blob" });
        return res.data;
    }
};
