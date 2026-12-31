export type FeeType = "ACADEMIC" | "TRANSPORT" | "LIBRARY" | "EXAM" | "OTHER";
export type FeeFrequency = "ONE_TIME" | "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "ANNUALLY";
export type InvoiceStatus = "UNPAID" | "PARTIAL" | "PAID" | "OVERDUE" | "CANCELLED";
export type PaymentMode = "CASH" | "UPI" | "CHEQUE" | "BANK_TRANSFER" | "CARD" | "ONLINE";
export type TransactionStatus = "SUCCESS" | "PENDING" | "FAILED" | "REFUNDED";

export interface FeeHead {
    id: number;
    instituteId: number;
    feeName: string;
    description: string | null;
    ledgerName: string | null;
    feeType: FeeType;
    taxPercentage: string | null;
    isRefundable: boolean | null;
    isActive: boolean | null;
    createdAt: string;
    updatedAt?: string | null;
}

export interface FeeStructure {
    id: number;
    academicYearId: number;
    academicYearName: string;
    instituteId: number;
    classId: number;
    className: string;
    feeHeadId: number;
    feeName: string;
    feeType: FeeType;
    taxPercentage: string | null;
    amount: string;
    frequency: FeeFrequency;
    isCompulsory: boolean | null;
    dueDay: number | null;
    createdAt: string;
    updatedAt?: string | null;
}

export interface FeeInstallment {
    id: number;
    academicYearId: number;
    academicYearName: string;
    instituteId: number;
    installmentName: string;
    installmentNumber: number;
    dueDate: string;
    lateFeeStartDate: string | null;
    finePerDay: string | null;
    maxFine: string | null;
    description: string | null;
    createdAt: string;
    updatedAt?: string | null;
}

export interface StudentFeeAssignment {
    id: number;
    feeStructureId: number;
    feeHeadId: number;
    feeName: string;
    feeType: FeeType;
    academicYearId: number;
    academicYearName: string;
    frequency: FeeFrequency;
    baseAmount: string;
    discountPercentage: string | null;
    discountReason: string | null;
    isWaived: boolean | null;
    waivedReason: string | null;
    effectiveAmount: string;
    assignedAt: string;
}

export interface InvoiceRecord {
    id: number;
    invoiceNo: string;
    studentId: number;
    studentName?: string;
    admissionNo?: number | null;
    rollNo?: number | null;
    className?: string | null;
    sectionName?: string | null;
    installmentId: number;
    installmentName: string;
    installmentNumber?: number;
    dueDate: string;
    lateFeeStartDate: string | null;
    finePerDay: string | null;
    maxFine: string | null;
    academicYearId: number;
    academicYearName: string;
    totalAmount: string;
    paidAmount: string;
    balanceAmount: string;
    lateFine: string | null;
    status: InvoiceStatus;
    generatedAt: string;
    paidAt: string | null;
    notes?: string | null;
    overdueDays: number;
    ratePerDay: number;
    suggestedLateFine: number;
    additionalSuggestedFine: number;
}

export interface InvoiceLineItem {
    id: number;
    feeHeadId?: number;
    feeName?: string | null;
    description: string | null;
    amount: string;
    taxPercentage: string | null;
    taxAmount: string | null;
    totalAmount: string;
}

export interface FeeTransaction {
    id: number;
    transactionId: string;
    receiptNo: string | null;
    invoiceId: number;
    invoiceNo?: string;
    amount: string;
    paymentMode: PaymentMode;
    paymentDetails: Record<string, any> | null;
    transactionDate: string;
    status: TransactionStatus;
    notes: string | null;
    collectedByName: string | null;
}

export interface StudentFeesOverview {
    student: {
        id: number;
        instituteId: number;
        admissionNo: number | null;
        rollNo: number | null;
        firstName: string;
        lastName: string;
        status: string;
        currentClassId: number;
        className: string | null;
        currentSectionId: number | null;
        sectionName: string | null;
        email: string | null;
        phone: string | null;
        fatherName: string | null;
        primaryPhone: string | null;
    };
    summary: {
        totalBilled: number;
        totalPaid: number;
        totalBalance: number;
        totalAdditionalSuggestedFine: number;
        invoiceCount: number;
        isCleared: boolean;
    };
    assignments: StudentFeeAssignment[];
    invoices: InvoiceRecord[];
    transactions: FeeTransaction[];
}

export interface ReceiptPayload {
    receiptNo: string;
    transactionId: string;
    transactionDate: string;
    amount: string;
    paymentMode: PaymentMode;
    paymentDetails: Record<string, any> | null;
    status: TransactionStatus;
    notes: string | null;
    collectedByName: string;
    school: {
        name: string;
        address: string;
        logoUrl: string | null;
        phone: string | null;
        email: string | null;
    };
    student: {
        id: number;
        name: string;
        admissionNo: number | null;
        rollNo: number | null;
        className: string | null;
        sectionName: string | null;
        fatherName: string | null;
        primaryPhone: string | null;
    };
    invoice: {
        id: number;
        invoiceNo: string;
        installmentName: string;
        academicYearName: string;
        totalAmount: string;
        lateFine: string | null;
        paidAmount: string;
        balanceAmount: string;
        status: InvoiceStatus;
    };
    lineItems: InvoiceLineItem[];
}

export interface DefaulterRecord {
    studentId: number;
    studentName: string;
    admissionNo: number | null;
    className: string | null;
    sectionName: string | null;
    fatherName: string | null;
    primaryPhone: string | null;
    invoiceCount: number;
    totalDue: number;
    suggestedFine: number;
    oldestDueDate: string | null;
    overdueDays: number;
}

export interface DefaultersResponse {
    data: DefaulterRecord[];
    summary: {
        totalDefaulters: number;
        totalOverdueAmount: number;
        totalSuggestedFines: number;
    };
    pagination?: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export interface FinanceReportData {
    summary: {
        totalBilled: number;
        totalCollected: number;
        totalPending: number;
        totalRefunded: number;
        invoiceCount: number;
        collectionRatePct: number;
    };
    monthlyCollection: Array<{
        month: string;
        label: string;
        amount: number;
        count: number;
    }>;
    byPaymentMode: Array<{
        paymentMode: PaymentMode;
        amount: number;
        count: number;
    }>;
    byClass: Array<{
        classId: number;
        className: string;
        billed: number;
        collected: number;
        pending: number;
    }>;
    byFeeHead: Array<{
        feeHeadId: number;
        feeName: string;
        feeType: FeeType;
        billed: number;
    }>;
}

export interface BulkGenerateResult {
    className: string;
    installmentName: string;
    generatedCount: number;
    skippedCount: number;
    generated: Array<{
        studentId: number;
        studentName: string;
        invoiceNo: string;
        totalAmount: string;
    }>;
    skipped: Array<{
        studentId: number;
        studentName: string;
        reason: string;
    }>;
}
