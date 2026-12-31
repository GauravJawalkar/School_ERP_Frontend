import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type {
    ClassReportCardsResponse,
    ExamRecord,
    ExamScheduleRecord,
    ExamStatus,
    ExamType,
    GradingBand,
    GradingScaleResponse,
    MarksEntryStatus,
    MarksSheetResponse,
    ResultDisplayMode,
    StudentReportCardPayload
} from "../types/exams.types";

const EXAMS_URL = `${BASE_URL}/exams`;
const MARKS_URL = `${BASE_URL}/marks`;
const REPORT_URL = `${BASE_URL}/report-cards`;

export const examsService = {
    // Exams
    async listExams(params: {
        instituteId?: number;
        academicYearId?: number;
        status?: ExamStatus;
        search?: string;
        all?: "true";
    }): Promise<ExamRecord[]> {
        const res = await ApiClient.get(EXAMS_URL, {
            params: { all: "true", ...params }
        });
        return res.data?.data || [];
    },
    async listExamsPage(params: {
        instituteId?: number;
        academicYearId?: number;
        status?: ExamStatus;
        search?: string;
        page?: number;
        limit?: number;
    }) {
        const res = await ApiClient.get(EXAMS_URL, { params });
        return {
            data: (res.data?.data || []) as ExamRecord[],
            pagination: res.data?.pagination || {
                total: (res.data?.data || []).length,
                page: params.page || 1,
                limit: params.limit || 15,
                totalPages: 1
            }
        };
    },
    async createExam(payload: {
        instituteId?: number;
        academicYearId: number;
        name: string;
        examType: ExamType;
        resultDisplayMode: ResultDisplayMode;
        startDate: string;
        endDate: string;
        status?: ExamStatus;
        description?: string | null;
    }): Promise<ExamRecord> {
        const res = await ApiClient.post(EXAMS_URL, payload);
        return res.data?.data;
    },
    async updateExam(
        id: number,
        payload: Partial<{
            name: string;
            examType: ExamType;
            resultDisplayMode: ResultDisplayMode;
            startDate: string;
            endDate: string;
            status: ExamStatus;
            description: string | null;
        }>
    ): Promise<ExamRecord> {
        const res = await ApiClient.patch(`${EXAMS_URL}/${id}`, payload);
        return res.data?.data;
    },
    async deleteExam(id: number): Promise<void> {
        await ApiClient.delete(`${EXAMS_URL}/${id}`);
    },

    // Schedules
    async listSchedules(params: {
        instituteId?: number;
        examId?: number;
        classId?: number;
    }): Promise<ExamScheduleRecord[]> {
        const res = await ApiClient.get(`${EXAMS_URL}/schedules`, { params });
        return res.data?.data || [];
    },
    async createSchedule(payload: {
        instituteId?: number;
        examId: number;
        classId: number;
        classSubjectId: number;
        examDate: string;
        startTime?: string | null;
        endTime?: string | null;
        roomNumber?: string | null;
        maxMarks: number;
        passingMarks: number;
    }) {
        const res = await ApiClient.post(`${EXAMS_URL}/schedules`, payload);
        return res.data?.data;
    },
    async deleteSchedule(id: number): Promise<void> {
        await ApiClient.delete(`${EXAMS_URL}/schedules/${id}`);
    },

    // Grading Scale
    async getGradingScale(instituteId?: number): Promise<GradingScaleResponse> {
        const res = await ApiClient.get(`${EXAMS_URL}/grading-scale`, {
            params: instituteId ? { instituteId } : {}
        });
        return res.data?.data;
    },
    async saveGradingScale(payload: {
        instituteId?: number;
        bands: GradingBand[];
    }): Promise<GradingScaleResponse> {
        const res = await ApiClient.put(`${EXAMS_URL}/grading-scale`, payload);
        return res.data?.data;
    },

    // Marks
    async getMarksSheet(params: {
        instituteId?: number;
        examScheduleId: number;
        sectionId?: number;
    }): Promise<MarksSheetResponse> {
        const res = await ApiClient.get(`${MARKS_URL}/sheet`, { params });
        return res.data?.data;
    },
    async bulkSaveMarks(payload: {
        instituteId?: number;
        examScheduleId: number;
        sectionId?: number | null;
        records: Array<{
            studentId: number;
            entryStatus: MarksEntryStatus;
            marksObtained: number | null;
            remarks?: string | null;
        }>;
    }) {
        const res = await ApiClient.post(`${MARKS_URL}/bulk`, payload);
        return res.data;
    },
    async togglePublishMarks(
        scheduleId: number,
        payload: { isPublished: boolean; instituteId?: number }
    ) {
        const res = await ApiClient.patch(`${MARKS_URL}/schedule/${scheduleId}/publish`, payload);
        return res.data;
    },

    // Report Cards
    async listClassReportCards(params: {
        instituteId?: number;
        examId: number;
        classId: number;
        sectionId?: number;
    }): Promise<ClassReportCardsResponse> {
        const res = await ApiClient.get(REPORT_URL, { params });
        return res.data?.data;
    },
    async getStudentReportCard(params: {
        examId: number;
        studentId: number;
        instituteId?: number;
    }): Promise<StudentReportCardPayload> {
        const { examId, studentId, instituteId } = params;
        const res = await ApiClient.get(`${REPORT_URL}/${examId}/student/${studentId}`, {
            params: instituteId ? { instituteId } : {}
        });
        return res.data?.data;
    },
    async exportReportCardsCsv(params: {
        instituteId?: number;
        examId: number;
        classId: number;
        sectionId?: number;
    }): Promise<Blob> {
        const res = await ApiClient.get(`${REPORT_URL}/export`, {
            params,
            responseType: "blob"
        });
        return res.data;
    },

    // Class Subjects helper (reuses Phase 5 endpoint)
    async listClassSubjects(params: { instituteId?: number; classId?: number }) {
        const res = await ApiClient.get(`${BASE_URL}/academics/class-subjects`, { params });
        return res.data?.data || [];
    }
};
