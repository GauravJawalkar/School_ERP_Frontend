export type StudentStatus = "ACTIVE" | "ALUMINI" | "WITHDRAWN" | "TRANSFRRED";
export type StudentGender = "MALE" | "FEMALE" | "OTHER";
export type StudentCategory = "GENERAL" | "OBC" | "SC/ST";
export type PromotionType = "PROMOTED" | "DETAINED" | "REPEATED";

export interface StudentListItem {
    id: number;
    userId: string;
    instituteId: number;
    schoolSlug?: string | null;
    admissionNo: number | null;
    firstName: string;
    lastName: string;
    DOB: string;
    gender: StudentGender;
    category: StudentCategory | null;
    status: StudentStatus;
    rollNo: number | null;
    currentClassId: number;
    currentSectionId: number | null;
    className: string | null;
    sectionName: string | null;
    email: string | null;
    phone: string | null;
    profileImage: string | null;
    isActive: boolean | null;
    fatherName: string | null;
    motherName: string | null;
    primaryPhone: string | null;
    createdAt: string | null;
}

export interface StudentParentInfo {
    id: number;
    fatherName: string;
    fatherPhone: string | null;
    fatherEmail: string | null;
    motherName: string;
    motherPhone: string | null;
    motherEmail: string | null;
    guardianName: string | null;
    guardianRelation: string | null;
    guardianPhone: string | null;
    guardianEmail: string | null;
    primaryPhone: string;
    whatsAppNo: string | null;
    address: string;
    city: string | null;
    state: string | null;
    pincode: string | null;
}

export interface StudentEnrollmentRecord {
    id: number;
    classId: number;
    className: string | null;
    sectionId: number | null;
    sectionName: string | null;
    academicYearId: number;
    academicYearName: string | null;
    rollNo: number | null;
    enrollmentDate: string;
    status: "ACTIVE" | "COMPLETED" | "TRANSFERRED" | "WITHDRAWN";
    exitDate: string | null;
    exitReason: string | null;
}

export interface StudentDocumentRecord {
    id: number;
    documentType: string;
    documentName: string;
    documentUrl: string;
    isVerified: boolean | null;
    uploadedAt: string;
}

export interface StudentProfile extends StudentListItem {
    parent: StudentParentInfo | null;
    enrollmentHistory: StudentEnrollmentRecord[];
    documents: StudentDocumentRecord[];
    feeSummary: {
        totalAssigned: number;
        assignmentCount: number;
    };
}

export interface StudentPagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface StudentsListResponse {
    data: StudentListItem[];
    pagination: StudentPagination;
}

export interface StudentFilters {
    instituteId?: number;
    classId?: number;
    sectionId?: number;
    status?: "ALL" | StudentStatus;
    gender?: StudentGender;
    search?: string;
    page?: number;
    limit?: number;
}

export interface CreateStudentPayload {
    instituteId?: number;
    firstName: string;
    lastName: string;
    DOB: string;
    gender: StudentGender;
    category?: StudentCategory | null;
    currentClassId: number;
    currentSectionId?: number | null;
    academicYearId: number;
    rollNo?: number | null;
    admissionNo?: number | null;
    email: string;
    phone: string;
    password?: string;
    fatherName: string;
    motherName: string;
    primaryPhone: string;
    address: string;
    fatherPhone?: string | null;
    fatherEmail?: string | null;
    motherPhone?: string | null;
    motherEmail?: string | null;
    whatsAppNo?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    guardianName?: string | null;
    guardianRelation?: string | null;
    guardianPhone?: string | null;
    guardianEmail?: string | null;
}

export interface UpdateStudentPayload {
    instituteId?: number;
    firstName?: string;
    lastName?: string;
    DOB?: string | null;
    gender?: StudentGender;
    category?: StudentCategory | null;
    rollNumber?: number | null;
    phone?: string;
    fatherName?: string;
    motherName?: string;
    primaryPhone?: string;
    address?: string;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    whatsAppNo?: string | null;
}

export interface BulkImportResult {
    importedCount: number;
    failedCount: number;
    succeeded: Array<{ rowIndex: number; studentId: number; email: string }>;
    failed: Array<{ rowIndex: number; email: string; reason: string }>;
}

export interface BulkPromoteResult {
    succeeded: Array<{
        studentId: number;
        studentName: string;
        toClassId: number;
        promotionType: PromotionType;
    }>;
    failed: Array<{ studentId: number; reason: string }>;
}

export interface SchoolOption {
    schoolId: number;
    schoolName: string;
    schoolSlug: string;
}

export interface ClassOption {
    id: number;
    className: string;
    academicYearId: number;
    sections?: Array<{ id: number; name: string; capacity?: number | null }>;
}

export interface AcademicYearOption {
    id: number;
    name: string;
    isActive: boolean;
}
