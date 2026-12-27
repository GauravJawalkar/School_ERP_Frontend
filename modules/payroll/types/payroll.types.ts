export type PayrollRunStatus = "DRAFT" | "PROCESSED" | "PAID";
export type PayslipStatus = "PENDING" | "PAID";
export type PayrollPaymentMode = "BANK_TRANSFER" | "CHEQUE" | "CASH" | "UPI";

export interface SalaryStructureRow {
    staffId: number;
    employeeCode: string;
    staffName: string;
    designation: string;
    department: string | null;
    hasCustomStructure: boolean;
    basicSalary: number;
    hra: number;
    da: number;
    otherAllowances: number;
    pfDeduction: number;
    taxDeduction: number;
    otherDeductions: number;
    grossSalary: number;
    totalDeductions: number;
    netSalary: number;
    effectiveFrom: string | null;
}

export interface PayrollRunRow {
    id: number;
    month: string;
    totalGross: string;
    totalDeductions: string;
    totalNet: string;
    staffCount: number;
    paidCount: number;
    status: PayrollRunStatus;
    notes: string | null;
    processedAt: string;
}

export interface PayslipRow {
    id: number;
    payslipNo: string;
    staffId: number;
    employeeCode: string;
    staffName: string;
    designation: string;
    department: string | null;
    basicSalary: string;
    hra: string;
    da: string;
    otherAllowances: string;
    grossSalary: string;
    pfDeduction: string;
    taxDeduction: string;
    otherDeductions: string;
    totalDeductions: string;
    netSalary: string;
    status: PayslipStatus;
    paymentMode: PayrollPaymentMode | null;
    paymentReference: string | null;
    paidAt: string | null;
    remarks: string | null;
}

export interface PayslipDetail extends PayslipRow {
    month: string;
    joiningDate: string;
    bankDetails: Record<string, any> | null;
    schoolName: string;
    schoolAddress: string;
}
