export type MessageThreadType = "DIRECT" | "BROADCAST";

export interface MessageRecipient {
    id: string;
    name: string;
    email: string;
    role: string;
}

export interface MessageThread {
    id: number;
    subject: string;
    threadType: MessageThreadType;
    targetAudience: string | null;
    createdBy: string;
    recipientUserId: string | null;
    creatorName: string;
    recipientName: string | null;
    lastMessageAt: string;
    lastMessagePreview: string | null;
    unreadCount: number;
}

export interface MessageBubbleItem {
    id: number;
    senderId: string;
    senderName: string;
    body: string;
    isRead: boolean;
    isMine: boolean;
    createdAt: string;
}
