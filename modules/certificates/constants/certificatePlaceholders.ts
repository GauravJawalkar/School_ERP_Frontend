import type { CertificateType } from "../types/certificates.types";

export const CERTIFICATE_TYPE_LABELS: Record<CertificateType, string> = {
    BONAFIDE: "Bonafide",
    CHARACTER: "Character",
    TRANSFER: "Transfer (TC)"
};

export const CERTIFICATE_TYPE_OPTIONS: Array<{ value: CertificateType; label: string }> = [
    { value: "BONAFIDE", label: "Bonafide Certificate" },
    { value: "CHARACTER", label: "Character Certificate" },
    { value: "TRANSFER", label: "Transfer Certificate (TC)" }
];

export const CERTIFICATE_PLACEHOLDERS: Array<{ token: string; label: string }> = [
    { token: "{{studentName}}", label: "Student Name" },
    { token: "{{fatherName}}", label: "Father's Name" },
    { token: "{{admissionNo}}", label: "Admission No" },
    { token: "{{className}}", label: "Class" },
    { token: "{{sectionText}}", label: "Section (formatted)" },
    { token: "{{dob}}", label: "Date of Birth" },
    { token: "{{academicYear}}", label: "Academic Year" },
    { token: "{{schoolName}}", label: "School Name" },
    { token: "{{issueDate}}", label: "Issue Date" },
    { token: "{{certificateNo}}", label: "Certificate No" },
    { token: "{{purpose}}", label: "Purpose" }
];
