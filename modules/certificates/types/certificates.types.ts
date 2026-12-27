export type CertificateType = "BONAFIDE" | "CHARACTER" | "TRANSFER";

export type CertificateStatus = "ISSUED" | "REVOKED";

export interface CertificateTemplate {
    id: number;
    instituteId?: number;
    name: string;
    certificateType: CertificateType;
    title: string;
    bodyTemplate: string;
    isActive: boolean;
    isDefault?: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface IssuedCertificateRow {
    id: number;
    certificateNo: string;
    certificateType: CertificateType;
    title: string;
    purpose: string | null;
    status: CertificateStatus;
    issuedDate: string;
    revokeReason: string | null;
    studentId: number;
    studentName: string;
    admissionNo: number | string | null;
    className: string | null;
    sectionName: string | null;
}

export interface IssuedCertificateDetail {
    id: number;
    instituteId: number;
    certificateNo: string;
    certificateType: CertificateType;
    title: string;
    renderedBody: string;
    purpose: string | null;
    remarks: string | null;
    status: CertificateStatus;
    issuedDate: string;
    revokeReason: string | null;
    studentId: number;
    studentUserId: number;
    studentName: string;
    admissionNo: number | string | null;
    className: string | null;
    sectionName: string | null;
    schoolName: string;
    schoolAddress: string | null;
    affiliationNumber: string | null;
    schoolLogo: string | null;
}

export interface StudentSearchOption {
    id: number;
    firstName: string;
    lastName: string;
    admissionNo: number | string | null;
    className: string | null;
    sectionName: string | null;
}
