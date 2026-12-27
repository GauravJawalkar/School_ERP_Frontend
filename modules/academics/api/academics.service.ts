import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type {
    AttendanceReportResponse,
    AttendanceSheetResponse,
    ClassSubjectRecord,
    DayOfWeek,
    StudentAttendanceHistoryResponse,
    StudentAttendanceStatus,
    SubjectRecord,
    SubjectType,
    TeacherAllocationRecord,
    TimetableSlot,
    TimetableSlotType
} from "../types/academics.types";

const ACAD_URL = `${BASE_URL}/academics`;
const ATT_URL = `${BASE_URL}/attendance`;

export const academicsService = {
    // Subjects
    async listSubjects(params: {
        instituteId?: number;
        search?: string;
        type?: SubjectType;
        includeInactive?: boolean;
    }): Promise<SubjectRecord[]> {
        const res = await ApiClient.get(`${ACAD_URL}/subjects`, {
            params: {
                ...params,
                includeInactive: params.includeInactive ? "true" : "false"
            }
        });
        return res.data?.data || [];
    },
    async createSubject(payload: {
        name: string;
        code?: string | null;
        type: SubjectType;
        description?: string | null;
        isActive?: boolean;
        instituteId?: number;
    }): Promise<SubjectRecord> {
        const res = await ApiClient.post(`${ACAD_URL}/subjects`, payload);
        return res.data?.data;
    },
    async updateSubject(
        id: number,
        payload: Partial<{
            name: string;
            code: string | null;
            type: SubjectType;
            description: string | null;
            isActive: boolean;
        }>
    ): Promise<SubjectRecord> {
        const res = await ApiClient.patch(`${ACAD_URL}/subjects/${id}`, payload);
        return res.data?.data;
    },
    async deleteSubject(id: number): Promise<void> {
        await ApiClient.delete(`${ACAD_URL}/subjects/${id}`);
    },

    // Class Subjects
    async listClassSubjects(params: {
        instituteId?: number;
        classId?: number;
        academicYearId?: number;
    }): Promise<ClassSubjectRecord[]> {
        const res = await ApiClient.get(`${ACAD_URL}/class-subjects`, { params });
        return res.data?.data || [];
    },
    async createClassSubject(payload: {
        classId: number;
        subjectId: number;
        academicYearId: number;
        displayName: string;
        maxMarks?: number | null;
        minPassingMarks?: number | null;
        isCompulsory: boolean;
        instituteId?: number;
    }): Promise<ClassSubjectRecord> {
        const res = await ApiClient.post(`${ACAD_URL}/class-subjects`, payload);
        return res.data?.data;
    },
    async deleteClassSubject(id: number): Promise<void> {
        await ApiClient.delete(`${ACAD_URL}/class-subjects/${id}`);
    },

    // Teacher Allocations
    async listAllocations(params: {
        instituteId?: number;
        academicYearId?: number;
        classId?: number;
        sectionId?: number;
        teacherId?: number;
    }): Promise<TeacherAllocationRecord[]> {
        const res = await ApiClient.get(`${ACAD_URL}/allocations`, { params });
        return res.data?.data || [];
    },
    async createAllocation(payload: {
        academicYearId: number;
        classId: number;
        sectionId: number;
        classSubjectId: number;
        staffId: number;
        instituteId?: number;
    }): Promise<TeacherAllocationRecord> {
        const res = await ApiClient.post(`${ACAD_URL}/allocations`, payload);
        return res.data?.data;
    },
    async deleteAllocation(id: number): Promise<void> {
        await ApiClient.delete(`${ACAD_URL}/allocations/${id}`);
    },

    // Timetable
    async getTimetable(params: {
        instituteId?: number;
        academicYearId?: number;
        classId?: number;
        sectionId?: number;
        teacherId?: number;
    }): Promise<TimetableSlot[]> {
        const res = await ApiClient.get(`${ACAD_URL}/timetable`, { params });
        return res.data?.data || [];
    },
    async createTimetableSlot(payload: {
        classId: number;
        sectionId: number;
        dayOfWeek: DayOfWeek;
        startTime: string;
        endTime: string;
        slotType?: TimetableSlotType;
        label?: string | null;
        subjectAllocationId?: number | null;
        classSubjectId?: number;
        subjectId?: number;
        staffId?: number;
        roomNumber?: string | null;
        instituteId?: number;
    }): Promise<TimetableSlot> {
        const res = await ApiClient.post(`${ACAD_URL}/timetable`, payload);
        return res.data?.data;
    },
    async updateTimetableSlot(
        id: number,
        payload: Partial<{
            dayOfWeek: DayOfWeek;
            startTime: string;
            endTime: string;
            slotType: TimetableSlotType;
            label: string | null;
            subjectAllocationId: number | null;
            classSubjectId: number;
            subjectId: number;
            staffId: number;
            roomNumber: string | null;
        }>
    ): Promise<TimetableSlot> {
        const res = await ApiClient.patch(`${ACAD_URL}/timetable/${id}`, payload);
        return res.data?.data;
    },
    async deleteTimetableSlot(id: number): Promise<void> {
        await ApiClient.delete(`${ACAD_URL}/timetable/${id}`);
    },

    // Student Attendance
    async getAttendanceSheet(params: {
        instituteId?: number;
        classId: number;
        sectionId?: number;
        date: string;
    }): Promise<AttendanceSheetResponse> {
        const res = await ApiClient.get(`${ATT_URL}/sheet`, { params });
        return res.data?.data;
    },
    async bulkMarkAttendance(payload: {
        instituteId?: number;
        academicYearId: number;
        classId: number;
        sectionId?: number | null;
        date: string;
        records: Array<{
            studentId: number;
            status: StudentAttendanceStatus;
            remarks?: string | null;
        }>;
    }) {
        const res = await ApiClient.post(`${ATT_URL}/mark`, payload);
        return res.data;
    },
    async getStudentAttendanceHistory(params: {
        studentId: number;
        instituteId?: number;
        month?: string;
        academicYearId?: number;
    }): Promise<StudentAttendanceHistoryResponse> {
        const { studentId, ...query } = params;
        const res = await ApiClient.get(`${ATT_URL}/student/${studentId}`, { params: query });
        return res.data?.data;
    },
    async getAttendanceReport(params: {
        instituteId?: number;
        academicYearId?: number;
        classId: number;
        sectionId?: number;
        month: string;
    }): Promise<AttendanceReportResponse> {
        const res = await ApiClient.get(`${ATT_URL}/report`, { params });
        return res.data?.data;
    },
    async exportAttendanceCsv(params: {
        instituteId?: number;
        academicYearId?: number;
        classId: number;
        sectionId?: number;
        month: string;
    }): Promise<Blob> {
        const res = await ApiClient.get(`${ATT_URL}/report/export`, {
            params,
            responseType: "blob"
        });
        return res.data;
    }
};
