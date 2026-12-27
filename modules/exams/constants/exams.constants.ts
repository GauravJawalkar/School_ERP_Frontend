import type {
    ExamStatus,
    ExamType,
    MarksEntryStatus,
    ResultDisplayMode
} from "../types/exams.types";

export const EXAM_TYPE_OPTIONS: Array<{ value: ExamType; label: string }> = [
    { value: "UNIT_TEST", label: "Unit Test" },
    { value: "QUARTERLY", label: "Quarterly" },
    { value: "MID_TERM", label: "Mid-Term" },
    { value: "HALF_YEARLY", label: "Half-Yearly" },
    { value: "FINAL", label: "Final Exam" },
    { value: "ANNUAL", label: "Annual Exam" },
    { value: "PRACTICAL", label: "Practical" },
    { value: "CUSTOM", label: "Custom" }
];

export const EXAM_STATUS_OPTIONS: Array<{ value: ExamStatus; label: string }> = [
    { value: "DRAFT", label: "Draft" },
    { value: "SCHEDULED", label: "Scheduled" },
    { value: "ONGOING", label: "Ongoing" },
    { value: "COMPLETED", label: "Completed" },
    { value: "PUBLISHED", label: "Published" }
];

export const RESULT_DISPLAY_MODE_OPTIONS: Array<{
    value: ResultDisplayMode;
    label: string;
    hint: string;
}> = [
    { value: "BOTH", label: "Grade & Percentage", hint: "Show both letter grade and %" },
    { value: "GRADE", label: "Grade Only", hint: "Show letter grade (e.g. A1, B2)" },
    { value: "PERCENTAGE", label: "Percentage Only", hint: "Show direct percentage (%)" }
];

export const MARKS_ENTRY_STATUS_META: Record<
    MarksEntryStatus,
    { label: string; short: string; activeClass: string; inactiveClass: string }
> = {
    PRESENT: {
        label: "Present",
        short: "P",
        activeClass: "bg-emerald-600 text-white border-emerald-600",
        inactiveClass: "bg-white text-black/65 border-light-border hover:bg-emerald-50"
    },
    ABSENT: {
        label: "Absent",
        short: "A",
        activeClass: "bg-rose-600 text-white border-rose-600",
        inactiveClass: "bg-white text-black/65 border-light-border hover:bg-rose-50"
    },
    EXEMPT: {
        label: "Exempt",
        short: "E",
        activeClass: "bg-blue-600 text-white border-blue-600",
        inactiveClass: "bg-white text-black/65 border-light-border hover:bg-blue-50"
    }
};

export const MARKS_ENTRY_STATUS_ORDER: MarksEntryStatus[] = ["PRESENT", "ABSENT", "EXEMPT"];
