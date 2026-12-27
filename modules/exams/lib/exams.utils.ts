import { z } from "zod";
import type { StatusVariant } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";
import type { ExamStatus, GradingBand } from "../types/exams.types";

export function formatExamDate(value: string | Date | null | undefined): string {
    if (!value) return "—";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

export function formatExamTypeLabel(examType: string): string {
    return examType
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getExamStatusMeta(status: ExamStatus): {
    label: string;
    variant: StatusVariant;
} {
    switch (status) {
        case "PUBLISHED":
            return { label: "Published", variant: "active" };
        case "ONGOING":
            return { label: "Ongoing", variant: "warning" };
        case "COMPLETED":
            return { label: "Completed", variant: "approved" };
        case "SCHEDULED":
            return { label: "Scheduled", variant: "inquiry" };
        case "DRAFT":
        default:
            return { label: "Draft", variant: "pending" };
    }
}

export function getResultStatusMeta(status: string): {
    label: string;
    variant: StatusVariant;
} {
    switch (status) {
        case "PASS":
            return { label: "Pass", variant: "active" };
        case "COMPARTMENT":
            return { label: "Compartment", variant: "warning" };
        case "FAIL":
            return { label: "Fail", variant: "rejected" };
        case "ABSENT":
            return { label: "Absent", variant: "expired" };
        case "EXEMPT":
            return { label: "Exempt", variant: "neutral" };
        default:
            return { label: "Pending", variant: "pending" };
    }
}

export function resolveGradeClient(percentage: number, bands: GradingBand[]): string {
    const clamped = Math.max(0, Math.min(100, Math.round(percentage * 100) / 100));
    const found = bands.find((b) => clamped >= b.minPercentage && clamped <= b.maxPercentage);
    if (found) return found.grade;
    const sorted = [...bands].sort((a, b) => b.minPercentage - a.minPercentage);
    return sorted.find((b) => clamped >= b.minPercentage)?.grade || "—";
}

// Mirrored Zod schemas matching Backend/src/validators/exams.validator.ts
export const examFormSchema = z
    .object({
        academicYearId: z.coerce.number().int().positive("Select academic year"),
        name: z.string().trim().min(2, "Exam name must be at least 2 characters").max(120),
        examType: z.enum([
            "UNIT_TEST",
            "MID_TERM",
            "FINAL",
            "PRACTICAL",
            "QUARTERLY",
            "HALF_YEARLY",
            "ANNUAL",
            "CUSTOM"
        ]),
        resultDisplayMode: z.enum(["BOTH", "GRADE", "PERCENTAGE"]).default("BOTH"),
        startDate: z.string().trim().min(10, "Start date is required"),
        endDate: z.string().trim().min(10, "End date is required"),
        status: z.enum(["DRAFT", "SCHEDULED", "ONGOING", "COMPLETED", "PUBLISHED"]).default("DRAFT"),
        description: z.string().trim().max(500).optional()
    })
    .refine((d) => d.endDate >= d.startDate, {
        message: "End date cannot be before start date",
        path: ["endDate"]
    });

export const scheduleFormSchema = z
    .object({
        classId: z.coerce.number().int().positive("Select class"),
        classSubjectId: z.coerce.number().int().positive("Select subject"),
        examDate: z.string().trim().min(10, "Exam date is required"),
        startTime: z.string().trim().optional(),
        endTime: z.string().trim().optional(),
        roomNumber: z.string().trim().max(30).optional(),
        maxMarks: z.coerce.number().int().min(1, "Min 1").max(1000, "Max 1000"),
        passingMarks: z.coerce.number().int().min(0, "Min 0").max(1000, "Max 1000")
    })
    .refine((d) => d.passingMarks <= d.maxMarks, {
        message: "Passing marks cannot exceed maximum marks",
        path: ["passingMarks"]
    })
    .refine((d) => !d.startTime || !d.endTime || d.endTime > d.startTime, {
        message: "End time must be after start time",
        path: ["endTime"]
    });
