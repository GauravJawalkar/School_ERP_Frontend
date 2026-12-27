import { z } from "zod";

export function todayDateISO(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function currentMonthISO(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatAcademicDate(value: string | Date | null | undefined): string {
    if (!value) return "—";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

export function formatTime12h(hhmm: string): string {
    if (!hhmm || !hhmm.includes(":")) return hhmm || "—";
    const [hStr, mStr] = hhmm.split(":");
    const h = Number(hStr);
    if (isNaN(h)) return hhmm;
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${mStr} ${suffix}`;
}

export const subjectFormSchema = z.object({
    name: z.string().trim().min(1, "Subject name is required").max(50),
    code: z.string().trim().max(20).optional(),
    type: z.enum(["THEORY", "PRACTICAL", "LAB"]),
    description: z.string().trim().max(255).optional(),
    isActive: z.boolean().default(true)
});

export const classSubjectFormSchema = z
    .object({
        academicYearId: z.coerce.number().int().positive("Select academic year"),
        classId: z.coerce.number().int().positive("Select class"),
        subjectId: z.coerce.number().int().positive("Select subject"),
        displayName: z.string().trim().min(1, "Display name is required").max(100),
        maxMarks: z.union([z.literal(""), z.coerce.number().int().min(1).max(1000)]).optional(),
        minPassingMarks: z
            .union([z.literal(""), z.coerce.number().int().min(0).max(1000)])
            .optional(),
        isCompulsory: z.boolean().default(true)
    })
    .refine(
        (d) =>
            d.maxMarks === "" ||
            d.maxMarks === undefined ||
            d.minPassingMarks === "" ||
            d.minPassingMarks === undefined ||
            Number(d.minPassingMarks) <= Number(d.maxMarks),
        {
            message: "Minimum passing marks cannot exceed maximum marks",
            path: ["minPassingMarks"]
        }
    );

export const allocationFormSchema = z.object({
    academicYearId: z.coerce.number().int().positive("Select academic year"),
    classId: z.coerce.number().int().positive("Select class"),
    sectionId: z.coerce.number().int().positive("Select section"),
    classSubjectId: z.coerce.number().int().positive("Select class subject"),
    staffId: z.coerce.number().int().positive("Select teacher")
});

const timeHHMM = z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM format");

export const timetableSlotFormSchema = z
    .object({
        dayOfWeek: z.enum(["1", "2", "3", "4", "5", "6", "7"]),
        startTime: timeHHMM,
        endTime: timeHHMM,
        subjectAllocationId: z.coerce.number().int().positive("Select subject & teacher"),
        roomNumber: z.string().trim().max(30).optional()
    })
    .refine((d) => d.endTime > d.startTime, {
        message: "End time must be after start time",
        path: ["endTime"]
    });
