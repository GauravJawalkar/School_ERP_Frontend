export type NoticeAudience = "ALL" | "TEACHERS" | "STAFF" | "STUDENTS" | "PARENTS" | "CLASS";
export type NoticePriority = "NORMAL" | "IMPORTANT" | "URGENT";

export interface NoticeRecord {
    id: number;
    title: string;
    content: string;
    audience: NoticeAudience;
    targetClassId: number | null;
    targetClassName: string | null;
    priority: NoticePriority;
    isPinned: boolean;
    isPublished: boolean;
    publishDate: string;
    expiresAt: string | null;
    authorName: string;
    createdAt: string;
}
