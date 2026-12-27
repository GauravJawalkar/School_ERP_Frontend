export type LibraryBorrowerType = "STUDENT" | "STAFF";
export type LibraryIssueStatus = "ISSUED" | "RETURNED" | "LOST";
export type LibraryFineStatus = "NONE" | "UNPAID" | "PAID" | "WAIVED";

export interface LibrarySettings {
    finePerDay: number;
    maxFine: number;
    defaultLoanDays: number;
}

export interface LibraryBook {
    id: number;
    title: string;
    author: string;
    isbn: string | null;
    category: string | null;
    publisher: string | null;
    publishYear: number | null;
    rackLocation: string | null;
    totalCopies: number;
    availableCopies: number;
    issuedCopies: number;
    unitPrice: number | null;
    isActive: boolean;
}

export interface LibraryIssue {
    id: number;
    bookId: number;
    bookTitle: string;
    bookAuthor: string;
    isbn: string | null;
    borrowerType: LibraryBorrowerType;
    studentId: number | null;
    staffId: number | null;
    borrowerName: string;
    admissionNo: number | string | null;
    className: string | null;
    sectionName: string | null;
    issueDate: string;
    dueDate: string;
    returnDate: string | null;
    status: LibraryIssueStatus;
    overdueDays: number;
    suggestedFine: number;
    fineAmount: number;
    fineStatus: LibraryFineStatus;
    fineNote: string | null;
    remarks: string | null;
}

export interface LibraryReportData {
    kpis: {
        totalTitles: number;
        totalCopies: number;
        availableCopies: number;
        currentlyIssued: number;
        overdueCount: number;
        unpaidFines: number;
        collectedFines: number;
    };
    categoryBreakdown: Array<{
        category: string;
        titles: number;
        copies: number;
    }>;
}
