import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type {
    BulkImportResult,
    BulkPromoteResult,
    CreateStudentPayload,
    PromotionType,
    StudentFilters,
    StudentProfile,
    StudentStatus,
    StudentsListResponse,
    UpdateStudentPayload
} from "../types/students.types";

export const studentsService = {
    async list(filters: StudentFilters): Promise<StudentsListResponse> {
        const params: Record<string, any> = {};
        if (filters.instituteId) params.instituteId = filters.instituteId;
        if (filters.classId) params.classId = filters.classId;
        if (filters.sectionId) params.sectionId = filters.sectionId;
        if (filters.status) params.status = filters.status;
        if (filters.gender) params.gender = filters.gender;
        if (filters.search) params.search = filters.search;
        if (filters.page) params.page = filters.page;
        if (filters.limit) params.limit = filters.limit;

        const res = await ApiClient.get(`${BASE_URL}/student`, { params });
        return {
            data: res.data?.data || [],
            pagination: res.data?.pagination || {
                total: 0,
                page: 1,
                limit: 15,
                totalPages: 1
            }
        };
    },

    async getProfile(studentId: number, instituteId?: number): Promise<StudentProfile> {
        const res = await ApiClient.get(`${BASE_URL}/student/${studentId}/getProfile`, {
            params: instituteId ? { instituteId } : undefined
        });
        return res.data?.data;
    },

    async create(payload: CreateStudentPayload) {
        const res = await ApiClient.post(`${BASE_URL}/student`, payload);
        return res.data;
    },

    async update(studentId: number, payload: UpdateStudentPayload) {
        const res = await ApiClient.put(`${BASE_URL}/student/${studentId}/update`, payload);
        return res.data;
    },

    async updateStatus(
        studentId: number,
        payload: { status: StudentStatus; reason?: string; instituteId?: number }
    ) {
        const res = await ApiClient.patch(`${BASE_URL}/student/${studentId}/status`, payload);
        return res.data;
    },

    async transfer(
        studentId: number,
        payload: { newSectionId: number; reason?: string; instituteId?: number }
    ) {
        const res = await ApiClient.post(`${BASE_URL}/student/${studentId}/transfer`, payload);
        return res.data;
    },

    async promote(
        studentId: number,
        payload: {
            targetAcademicYearId: number;
            targetClassId?: number;
            targetSectionId?: number | null;
            promotionType?: PromotionType;
            instituteId?: number;
        }
    ) {
        const res = await ApiClient.post(`${BASE_URL}/student/${studentId}/promote`, payload);
        return res.data;
    },

    async bulkPromote(payload: {
        studentIds: number[];
        targetAcademicYearId: number;
        targetClassId?: number;
        targetSectionId?: number | null;
        promotionType?: PromotionType;
        instituteId?: number;
    }): Promise<BulkPromoteResult> {
        const res = await ApiClient.post(`${BASE_URL}/student/bulk-promote`, payload);
        return res.data?.data;
    },

    async bulkImport(payload: {
        instituteId?: number;
        academicYearId: number;
        rows: CreateStudentPayload[];
    }): Promise<BulkImportResult> {
        const res = await ApiClient.post(`${BASE_URL}/student/bulk-import`, payload);
        return res.data?.data;
    },

    async exportCsv(filters: StudentFilters): Promise<Blob> {
        const params: Record<string, any> = {};
        if (filters.instituteId) params.instituteId = filters.instituteId;
        if (filters.classId) params.classId = filters.classId;
        if (filters.sectionId) params.sectionId = filters.sectionId;
        if (filters.status) params.status = filters.status;

        const res = await ApiClient.get(`${BASE_URL}/student/export`, {
            params,
            responseType: "blob"
        });
        return res.data;
    }
};
