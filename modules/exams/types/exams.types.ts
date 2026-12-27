export type ExamType =
    | "UNIT_TEST"
    | "MID_TERM"
    | "FINAL"
    | "PRACTICAL"
    | "QUARTERLY"
    | "HALF_YEARLY"
    | "ANNUAL"
    | "CUSTOM";

export type ExamStatus = "DRAFT" | "SCHEDULED" | "ONGOING" | "COMPLETED" | "PUBLISHED";

export type ResultDisplayMode = "BOTH" | "GRADE" | "PERCENTAGE";

export type MarksEntryStatus = "PRESENT" | "ABSENT" | "EXEMPT";

export interface ExamRecord {
    id: number;
    instituteId: number;
    academicYearId: number;
    academicYearName: string;
    name: string;
    examType: ExamType;
    resultDisplayMode: ResultDisplayMode;
    startDate: string;
    endDate: string;
    status: ExamStatus;
    description: string | null;
    createdAt: string;
    scheduleCount: number;
    publishedScheduleCount: number;
}

export interface ExamScheduleRecord {
    id: number;
    examId: number;
    examName: string;
    examStatus: ExamStatus;
    resultDisplayMode: ResultDisplayMode;
    classId: number;
    className: string;
    classSubjectId: number;
    subjectName: string;
    displayName: string | null;
    subjectType: string;
    examDate: string;
    startTime: string | null;
    endTime: string | null;
    roomNumber: string | null;
    maxMarks: number;
    passingMarks: number;
    isPublished: boolean;
    publishedAt: string | null;
    marksCount: number;
}

export interface GradingBand {
    grade: string;
    minPercentage: number;
    maxPercentage: number;
    gradePoint: number;
    remarks: string;
    isPass: boolean;
}

export interface GradingScaleResponse {
    isDefault: boolean;
    bands: GradingBand[];
}

export interface MarksSheetStudent {
    markId: number | null;
    studentId: number;
    studentName: string;
    rollNo: number | null;
    admissionNo: number | null;
    sectionId: number | null;
    sectionName: string | null;
    entryStatus: MarksEntryStatus;
    marksObtained: number | null;
    percentage: number | null;
    grade: string | null;
    isPass: boolean | null;
    remarks: string;
}

export interface MarksSheetResponse {
    schedule: {
        id: number;
        instituteId: number;
        examId: number;
        examName: string;
        resultDisplayMode: ResultDisplayMode;
        classId: number;
        className: string;
        classSubjectId: number;
        subjectName: string;
        displayName: string | null;
        examDate: string;
        maxMarks: number;
        passingMarks: number;
        isPublished: boolean;
        publishedAt: string | null;
    };
    summary: {
        total: number;
        entered: number;
        pending: number;
        absent: number;
        exempt: number;
        passCount: number;
        failCount: number;
        averageMarks: number;
    };
    gradingBands: GradingBand[];
    students: MarksSheetStudent[];
}

export interface ClassReportCardStudent {
    studentId: number;
    studentName: string;
    rollNo: number | null;
    admissionNo: number | null;
    sectionName: string | null;
    subjectsEntered: number;
    totalSubjects: number;
    publishedSubjects: number;
    totalObtained: number;
    totalMax: number;
    percentage: number;
    overallGrade: string;
    overallRemarks: string;
    overallGpa: number;
    resultStatus: "PASS" | "FAIL" | "COMPARTMENT" | "PENDING";
    rank: number | null;
}

export interface ClassReportCardsResponse {
    exam: {
        id: number;
        name: string;
        examType: ExamType;
        resultDisplayMode: ResultDisplayMode;
        startDate: string;
        endDate: string;
        status: ExamStatus;
        academicYearName: string;
    };
    summary: {
        totalStudents: number;
        evaluatedCount: number;
        passCount: number;
        failCount: number;
        avgPercentage: number;
        passRatePct: number;
    };
    gradingBands: GradingBand[];
    students: ClassReportCardStudent[];
}

export interface StudentReportCardPayload {
    school: {
        name: string;
        address: string;
        logoUrl: string | null;
        affiliationNumber: string;
        phone: string | null;
        email: string | null;
    };
    exam: {
        id: number;
        name: string;
        examType: ExamType;
        resultDisplayMode: ResultDisplayMode;
        startDate: string;
        endDate: string;
        status: ExamStatus;
        academicYearName: string;
    };
    student: {
        id: number;
        name: string;
        DOB: string;
        rollNo: number | null;
        admissionNo: number | null;
        className: string | null;
        sectionName: string | null;
        fatherName: string | null;
        motherName: string | null;
    };
    attendance: {
        totalDays: number;
        presentDays: number;
        percentage: number | null;
    };
    subjects: Array<{
        scheduleId: number;
        subjectName: string;
        subjectCode: string | null;
        subjectType: string;
        maxMarks: number;
        passingMarks: number;
        isPublished: boolean;
        entryStatus: MarksEntryStatus | null;
        marksObtained: number | null;
        percentage: number | null;
        grade: string | null;
        gradePoint: number | null;
        status: "PASS" | "FAIL" | "ABSENT" | "EXEMPT" | "PENDING";
        remarks: string;
    }>;
    overall: {
        totalObtained: number;
        totalMax: number;
        percentage: number;
        overallGrade: string;
        overallRemarks: string;
        overallGpa: number;
        failedCount: number;
        absentCount: number;
        resultStatus: "PASS" | "FAIL" | "COMPARTMENT" | "PENDING";
    };
    gradingBands: GradingBand[];
}
