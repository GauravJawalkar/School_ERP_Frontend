export type SubjectType = "THEORY" | "PRACTICAL" | "LAB";
export type DayOfWeek = "1" | "2" | "3" | "4" | "5" | "6" | "7";
export type TimetableSlotType = "CLASS" | "SHORT_BREAK" | "LONG_BREAK";
export type StudentAttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" | "HALF_DAY";

export interface SubjectRecord {
    id: number;
    instituteId: number | null;
    name: string;
    code: string | null;
    type: SubjectType;
    description: string | null;
    isActive: boolean | null;
    createdAt: string;
}

export interface ClassSubjectRecord {
    id: number;
    classId: number;
    className: string;
    subjectId: number;
    subjectName: string;
    subjectCode: string | null;
    subjectType: SubjectType;
    academicYearId: number;
    academicYearName: string;
    displayName: string | null;
    maxMarks: number | null;
    minPassingMarks: number | null;
    isCompulsory: boolean | null;
    isActive: boolean | null;
    createdAt: string;
}

export interface TeacherAllocationRecord {
    id: number;
    academicYearId: number;
    academicYearName: string;
    classId: number;
    className: string;
    sectionId: number;
    sectionName: string;
    classSubjectId: number;
    displayName: string | null;
    subjectName: string;
    subjectType: SubjectType;
    teacherId: number | null;
    teacherName: string | null;
    employeeCode: string | null;
}

export interface TimetableSlot {
    id: number;
    instituteId: number;
    academicYearId: number;
    classId: number;
    className: string;
    sectionId: number;
    sectionName: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    slotType: TimetableSlotType;
    label: string | null;
    roomNumber: string | null;
    subjectAllocationId: number | null;
    subjectName: string | null;
    displayName: string | null;
    subjectType: SubjectType | null;
    teacherId: number | null;
    teacherName: string | null;
}

export interface AttendanceSheetStudent {
    attendanceId: number | null;
    studentId: number;
    studentName: string;
    rollNo: number | null;
    admissionNo: number | null;
    sectionId: number | null;
    sectionName: string | null;
    status: StudentAttendanceStatus | null;
    remarks: string;
}

export interface AttendanceSheetResponse {
    date: string;
    classId: number;
    className: string;
    academicYearId: number;
    sectionId: number | null;
    isAlreadyMarked: boolean;
    summary: {
        total: number;
        present: number;
        absent: number;
        late: number;
        excused: number;
        halfDay: number;
        unmarked: number;
    };
    students: AttendanceSheetStudent[];
}

export interface AttendanceReportStudentRow {
    studentId: number;
    studentName: string;
    rollNo: number | null;
    admissionNo: number | null;
    sectionName: string | null;
    present: number;
    absent: number;
    late: number;
    excused: number;
    halfDay: number;
    totalMarked: number;
    attendancePct: number;
}

export interface AttendanceReportResponse {
    month: string;
    summary: {
        totalDays: number;
        totalStudents: number;
        avgAttendancePct: number;
        below75Count: number;
    };
    students: AttendanceReportStudentRow[];
    dailyTrend: Array<{
        date: string;
        label: string;
        present: number;
        absent: number;
        late: number;
        excused: number;
        halfDay: number;
        total: number;
        attendancePct: number;
    }>;
}

export interface StudentAttendanceHistoryResponse {
    student: {
        id: number;
        firstName: string;
        lastName: string;
        rollNo: number | null;
        admissionNo: number | null;
        className: string | null;
        sectionName: string | null;
    };
    summary: {
        totalMarked: number;
        present: number;
        absent: number;
        late: number;
        excused: number;
        halfDay: number;
        attendancePct: number;
    };
    records: Array<{
        id: number;
        date: string;
        status: StudentAttendanceStatus;
        remarks: string | null;
    }>;
}
