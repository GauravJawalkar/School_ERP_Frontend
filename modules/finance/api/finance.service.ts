import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type {
    BulkGenerateResult,
    DefaultersResponse,
    FeeFrequency,
    FeeHead,
    FeeInstallment,
    FeeStructure,
    FeeType,
    FinanceReportData,
    InvoiceRecord,
    PaymentMode,
    ReceiptPayload,
    StudentFeesOverview
} from "../types/finance.types";

const FINANCE_URL = `${BASE_URL}/finance`;

export const financeService = {
    // Fee Heads
    async getFeeHeads(instituteId?: number): Promise<FeeHead[]> {
        const res = await ApiClient.get(`${FINANCE_URL}/feeHeads`, {
            params: instituteId ? { instituteId } : {}
        });
        return res.data?.data || [];
    },
    async createFeeHead(payload: {
        feeName: string;
        feeType: FeeType;
        description?: string;
        ledgerName?: string;
        taxPercentage?: number;
        isRefundable?: boolean;
        instituteId?: number;
    }): Promise<FeeHead> {
        const res = await ApiClient.post(`${FINANCE_URL}/createFeeHead`, payload);
        return res.data?.data;
    },

    // Fee Structures
    async getFeeStructures(params: {
        instituteId?: number;
        classId?: number;
        academicYearId?: number;
    }): Promise<FeeStructure[]> {
        const res = await ApiClient.get(`${FINANCE_URL}/feeStructures`, { params });
        return res.data?.data || [];
    },
    async createFeeStructure(payload: {
        academicYearId: number;
        classId: number;
        feeHeadId: number;
        amount: number;
        frequency: FeeFrequency;
        isCompulsory: boolean;
        dueDay?: number | null;
        instituteId?: number;
    }): Promise<FeeStructure> {
        const res = await ApiClient.post(`${FINANCE_URL}/createFeeStructure`, payload);
        return res.data?.data;
    },
    async updateFeeStructure(
        id: number,
        payload: Partial<{
            amount: number;
            frequency: FeeFrequency;
            isCompulsory: boolean;
            dueDay: number | null;
        }>
    ): Promise<FeeStructure> {
        const res = await ApiClient.patch(`${FINANCE_URL}/feeStructure/${id}`, payload);
        return res.data?.data;
    },
    async deleteFeeStructure(id: number): Promise<void> {
        await ApiClient.delete(`${FINANCE_URL}/feeStructure/${id}`);
    },

    // Installments
    async getInstallments(params: {
        instituteId?: number;
        academicYearId?: number;
    }): Promise<FeeInstallment[]> {
        const res = await ApiClient.get(`${FINANCE_URL}/installments`, { params });
        return res.data?.data || [];
    },
    async createInstallment(payload: {
        academicYearId: number;
        name: string;
        installmentNumber: number;
        dueDate: string;
        lateFeeStartDate?: string | null;
        finePerDay: number;
        maxFine?: number | null;
        description?: string | null;
        instituteId?: number;
    }): Promise<FeeInstallment> {
        const res = await ApiClient.post(`${FINANCE_URL}/createFeeInstallment`, payload);
        return res.data?.data;
    },
    async updateInstallment(
        id: number,
        payload: Partial<{
            name: string;
            dueDate: string;
            lateFeeStartDate: string | null;
            finePerDay: number;
            maxFine: number | null;
            description: string | null;
        }>
    ): Promise<FeeInstallment> {
        const res = await ApiClient.patch(`${FINANCE_URL}/installments/${id}`, payload);
        return res.data?.data;
    },

    // Assignments & Invoices
    async assignFees(
        studentId: number,
        payload: {
            classId: number;
            academicYearId: number;
            discountPercentage?: number;
            discountReason?: string;
            isWaived?: boolean;
            waivedReason?: string;
            instituteId?: number;
        }
    ) {
        const res = await ApiClient.post(`${FINANCE_URL}/assignFees/${studentId}`, payload);
        return res.data;
    },
    async generateInvoice(payload: {
        studentId: number;
        installmentId: number;
        instituteId?: number;
    }) {
        const res = await ApiClient.post(`${FINANCE_URL}/generateInvoice`, payload);
        return res.data?.data;
    },
    async bulkGenerateInvoices(payload: {
        classId: number;
        academicYearId: number;
        installmentId: number;
        sectionId?: number | null;
        instituteId?: number;
    }): Promise<BulkGenerateResult> {
        const res = await ApiClient.post(`${FINANCE_URL}/invoices/bulk-generate`, payload);
        return res.data?.data;
    },
    async listInvoices(params: {
        instituteId?: number;
        studentId?: number;
        classId?: number;
        academicYearId?: number;
        status?: string;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        data: InvoiceRecord[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
    }> {
        const res = await ApiClient.get(`${FINANCE_URL}/invoices`, { params });
        return {
            data: res.data?.data || [],
            pagination: res.data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 }
        };
    },
    async getStudentFeesOverview(
        studentId: number,
        instituteId?: number
    ): Promise<StudentFeesOverview> {
        const res = await ApiClient.get(`${FINANCE_URL}/student/${studentId}/fees`, {
            params: instituteId ? { instituteId } : {}
        });
        return res.data?.data;
    },

    // Payments, Receipts, Waivers, Refunds
    async collectPayment(payload: {
        invoiceId: number;
        amount: number;
        paymentMode: PaymentMode;
        lateFine?: number;
        paymentDetails?: Record<string, any> | null;
        notes?: string | null;
        instituteId?: number;
    }) {
        const res = await ApiClient.post(`${FINANCE_URL}/collect`, payload);
        return res.data;
    },
    async getReceipt(receiptNo: string, instituteId?: number): Promise<ReceiptPayload> {
        const res = await ApiClient.get(
            `${FINANCE_URL}/receipt/${encodeURIComponent(receiptNo)}`,
            { params: instituteId ? { instituteId } : {} }
        );
        return res.data?.data;
    },
    async applyWaiver(payload: {
        invoiceId?: number;
        assignmentId?: number;
        amount?: number;
        waiveFull?: boolean;
        reason: string;
        instituteId?: number;
    }) {
        const res = await ApiClient.post(`${FINANCE_URL}/waiver`, payload);
        return res.data;
    },
    async refundTransaction(payload: {
        transactionId: number;
        reason: string;
        instituteId?: number;
    }) {
        const res = await ApiClient.post(`${FINANCE_URL}/refund`, payload);
        return res.data;
    },

    // Defaulters & Reports
    async getDefaulters(params: {
        instituteId?: number;
        classId?: number;
        academicYearId?: number;
        search?: string;
        minOverdueDays?: number;
        page?: number;
        limit?: number;
    }): Promise<DefaultersResponse> {
        const res = await ApiClient.get(`${FINANCE_URL}/defaulters`, { params });
        return {
            data: res.data?.data || [],
            summary: res.data?.summary || {
                totalDefaulters: 0,
                totalOverdueAmount: 0,
                totalSuggestedFines: 0
            },
            pagination: res.data?.pagination
        };
    },
    async getReports(params: {
        instituteId?: number;
        academicYearId?: number;
        classId?: number;
        fromDate?: string;
        toDate?: string;
    }): Promise<FinanceReportData> {
        const res = await ApiClient.get(`${FINANCE_URL}/reports`, { params });
        return res.data?.data;
    },
    async exportReportCsv(params: {
        instituteId?: number;
        academicYearId?: number;
        classId?: number;
    }): Promise<Blob> {
        const res = await ApiClient.get(`${FINANCE_URL}/reports/export`, {
            params,
            responseType: "blob"
        });
        return res.data;
    },

    // Student Search helper for fee collection lookup
    async searchStudents(params: {
        search: string;
        instituteId?: number;
    }): Promise<
        Array<{
            id: number;
            firstName: string;
            lastName: string;
            admissionNo: number | null;
            className: string | null;
            sectionName: string | null;
            primaryPhone?: string | null;
        }>
    > {
        const res = await ApiClient.get(`${BASE_URL}/student`, {
            params: {
                search: params.search,
                limit: 12,
                status: "ACTIVE",
                ...(params.instituteId ? { instituteId: params.instituteId } : {})
            }
        });
        return res.data?.data || [];
    }
};
