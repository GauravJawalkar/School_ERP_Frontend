import type {
    DayOfWeek,
    StudentAttendanceStatus,
    SubjectType
} from "../types/academics.types";

export const SUBJECT_TYPE_OPTIONS: Array<{ value: SubjectType; label: string }> = [
    { value: "THEORY", label: "Theory" },
    { value: "PRACTICAL", label: "Practical" },
    { value: "LAB", label: "Lab" }
];

export const DAYS_OF_WEEK: Array<{ value: DayOfWeek; label: string; short: string }> = [
    { value: "1", label: "Monday", short: "Mon" },
    { value: "2", label: "Tuesday", short: "Tue" },
    { value: "3", label: "Wednesday", short: "Wed" },
    { value: "4", label: "Thursday", short: "Thu" },
    { value: "5", label: "Friday", short: "Fri" },
    { value: "6", label: "Saturday", short: "Sat" }
];

export const PERIOD_PRESETS = [
    { label: "Period 1", startTime: "08:00", endTime: "08:45" },
    { label: "Period 2", startTime: "08:45", endTime: "09:30" },
    { label: "Period 3", startTime: "09:30", endTime: "10:15" },
    { label: "Short Break", startTime: "10:15", endTime: "10:30" },
    { label: "Period 4", startTime: "10:30", endTime: "11:15" },
    { label: "Period 5", startTime: "11:15", endTime: "12:00" },
    { label: "Period 6", startTime: "12:00", endTime: "12:45" },
    { label: "Long Break", startTime: "12:45", endTime: "13:15" },
    { label: "Period 7", startTime: "13:15", endTime: "14:00" }
];

export const BREAK_PRESETS = {
    SHORT_BREAK: { label: "Short Break", startTime: "10:15", endTime: "10:30" },
    LONG_BREAK: { label: "Long Break", startTime: "12:45", endTime: "13:15" }
} as const;

export const ATTENDANCE_STATUS_META: Record<
    StudentAttendanceStatus,
    {
        label: string;
        short: string;
        activeClass: string;
        inactiveClass: string;
    }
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
    LATE: {
        label: "Late",
        short: "L",
        activeClass: "bg-amber-500 text-white border-amber-500",
        inactiveClass: "bg-white text-black/65 border-light-border hover:bg-amber-50"
    },
    EXCUSED: {
        label: "Excused",
        short: "E",
        activeClass: "bg-blue-600 text-white border-blue-600",
        inactiveClass: "bg-white text-black/65 border-light-border hover:bg-blue-50"
    },
    HALF_DAY: {
        label: "Half Day",
        short: "H",
        activeClass: "bg-neutral-800 text-white border-neutral-800",
        inactiveClass: "bg-white text-black/65 border-light-border hover:bg-neutral-100"
    }
};

export const ATTENDANCE_STATUS_ORDER: StudentAttendanceStatus[] = [
    "PRESENT",
    "ABSENT",
    "LATE",
    "EXCUSED",
    "HALF_DAY"
];
