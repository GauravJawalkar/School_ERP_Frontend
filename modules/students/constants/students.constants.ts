import type { StudentCategory, StudentGender, StudentStatus, PromotionType } from "../types/students.types";

export const STUDENT_STATUS_OPTIONS: Array<{ label: string; value: "ALL" | StudentStatus }> = [
    { label: "All Statuses", value: "ALL" },
    { label: "Active", value: "ACTIVE" },
    { label: "Alumni", value: "ALUMINI" },
    { label: "Withdrawn", value: "WITHDRAWN" },
    { label: "Transferred", value: "TRANSFRRED" }
];

export const STUDENT_GENDER_OPTIONS: Array<{ label: string; value: StudentGender }> = [
    { label: "Male", value: "MALE" },
    { label: "Female", value: "FEMALE" },
    { label: "Other", value: "OTHER" }
];

export const STUDENT_CATEGORY_OPTIONS: Array<{ label: string; value: StudentCategory }> = [
    { label: "General", value: "GENERAL" },
    { label: "OBC", value: "OBC" },
    { label: "SC / ST", value: "SC/ST" }
];

export const PROMOTION_TYPE_OPTIONS: Array<{ label: string; value: PromotionType; desc: string }> = [
    { label: "Promote", value: "PROMOTED", desc: "Advance student to the next class level" },
    { label: "Detain", value: "DETAINED", desc: "Retain student at the same class level" },
    { label: "Repeat", value: "REPEATED", desc: "Repeat the same class in the new session" }
];

export const BULK_IMPORT_CSV_HEADERS = [
    "firstName",
    "lastName",
    "DOB",
    "gender",
    "category",
    "currentClassId",
    "currentSectionId",
    "rollNo",
    "admissionNo",
    "email",
    "phone",
    "fatherName",
    "motherName",
    "primaryPhone",
    "address",
    "city",
    "state",
    "pincode"
] as const;

export const STUDENT_QUERY_KEYS = {
    all: ["students"] as const,
    list: (filters: Record<string, any>) => ["students", "list", filters] as const,
    profile: (id: number | string, instituteId?: number) =>
        ["students", "profile", String(id), instituteId ?? "self"] as const
};
