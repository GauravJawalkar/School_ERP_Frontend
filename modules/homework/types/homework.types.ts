export interface HomeworkRecord {
    id: number;
    academicYearId: number;
    classId: number;
    className: string;
    sectionId: number | null;
    sectionName: string | null;
    classSubjectId: number;
    subjectName: string;
    title: string;
    description: string;
    dueDate: string;
    attachmentUrl: string | null;
    attachmentName: string | null;
    referenceLink: string | null;
    assignedByName: string;
    isOverdue: boolean;
    createdAt: string;
}
