import { z } from "zod";
import type { StatusVariant } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";
import { BULK_IMPORT_CSV_HEADERS } from "../constants/students.constants";
import type { StudentStatus } from "../types/students.types";

export const studentFormSchema = z.object({
    firstName: z.string().trim().min(1, "First name is required").max(50),
    lastName: z.string().trim().min(1, "Last name is required").max(50),
    DOB: z.string().trim().min(4, "Date of birth is required"),
    gender: z.enum(["MALE", "FEMALE", "OTHER"]),
    category: z.enum(["GENERAL", "OBC", "SC/ST"]).optional().nullable(),
    currentClassId: z.coerce.number().int().positive("Please select a class"),
    currentSectionId: z.coerce.number().int().positive().optional().nullable(),
    academicYearId: z.coerce.number().int().positive("Please select an academic year"),
    rollNo: z.coerce.number().int().min(0).max(9999).optional().nullable(),
    admissionNo: z.coerce.number().int().positive().optional().nullable(),
    email: z.string().trim().toLowerCase().email("Valid email is required"),
    phone: z.string().trim().min(7, "Phone number is too short").max(20),
    password: z
        .string()
        .refine((v) => v === "" || v.length >= 6, "Password must be at least 6 characters")
        .optional(),
    fatherName: z.string().trim().min(1, "Father name is required").max(100),
    motherName: z.string().trim().min(1, "Mother name is required").max(100),
    primaryPhone: z.string().trim().min(7, "Primary contact phone is too short").max(20),
    address: z.string().trim().min(3, "Address is required").max(500),
    fatherPhone: z.string().trim().max(15).optional(),
    fatherEmail: z.string().trim().max(100).optional(),
    motherPhone: z.string().trim().max(15).optional(),
    whatsAppNo: z.string().trim().max(20).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    pincode: z.string().trim().max(10).optional()
});

export const editStudentSchema = z.object({
    firstName: z.string().trim().min(1, "First name is required").max(50),
    lastName: z.string().trim().min(1, "Last name is required").max(50),
    DOB: z.string().trim().min(4, "Date of birth is required"),
    gender: z.enum(["MALE", "FEMALE", "OTHER"]),
    category: z.enum(["GENERAL", "OBC", "SC/ST"]).optional().nullable(),
    rollNumber: z
        .union([z.coerce.number().int().min(0).max(9999), z.literal(""), z.null()])
        .optional(),
    phone: z.string().trim().min(7, "Phone number is too short").max(20),
    fatherName: z.string().trim().min(1, "Father name is required").max(100),
    motherName: z.string().trim().min(1, "Mother name is required").max(100),
    primaryPhone: z.string().trim().min(7, "Parent phone is too short").max(20),
    address: z.string().trim().min(3, "Address is required").max(500),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    pincode: z.string().trim().max(10).optional()
});

export function getStudentStatusMeta(status?: StudentStatus | string | null): {
    label: string;
    variant: StatusVariant;
} {
    switch ((status || "").toUpperCase()) {
        case "ACTIVE":
            return { label: "Active", variant: "active" };
        case "ALUMINI":
            return { label: "Alumni", variant: "neutral" };
        case "WITHDRAWN":
            return { label: "Withdrawn", variant: "inactive" };
        case "TRANSFRRED":
            return { label: "Transferred", variant: "warning" };
        default:
            return { label: status || "Unknown", variant: "neutral" };
    }
}

export function getStudentInitials(firstName?: string, lastName?: string): string {
    const f = firstName?.trim()?.[0] || "";
    const l = lastName?.trim()?.[0] || "";
    return `${f}${l}`.toUpperCase() || "ST";
}

export function formatStudentDate(dateStr?: string | Date | null): string {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

export function buildImportTemplateCsv(defaultClassId = 1, defaultSectionId = 1): string {
    const sample = [
        "Aarav",
        "Sharma",
        "2014-05-12",
        "MALE",
        "GENERAL",
        String(defaultClassId),
        String(defaultSectionId),
        "1",
        "1001",
        "aarav.sharma@example.com",
        "9876543210",
        "Rajesh Sharma",
        "Priya Sharma",
        "9876543210",
        "12 MG Road",
        "Pune",
        "Maharashtra",
        "411001"
    ];
    return `${BULK_IMPORT_CSV_HEADERS.join(",")}\n${sample.join(",")}`;
}

function splitCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === "," && !inQuotes) {
            result.push(current.trim());
            current = "";
        } else {
            current += ch;
        }
    }
    result.push(current.trim());
    return result;
}

export function parseCsvToRows(text: string): Array<Record<string, string>> {
    const lines = text
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

    if (lines.length < 2) return [];

    const headers = splitCsvLine(lines[0]).map((h) => h.trim());
    return lines.slice(1).map((line) => {
        const cols = splitCsvLine(line);
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => {
            obj[h] = cols[i] ?? "";
        });
        return obj;
    });
}
