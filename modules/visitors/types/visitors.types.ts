export type VisitorPurpose =
    | "PARENT_MEETING"
    | "ADMISSION_INQUIRY"
    | "DELIVERY"
    | "VENDOR"
    | "OFFICIAL"
    | "OTHER";

export type VisitorStatus = "CHECKED_IN" | "CHECKED_OUT";

export interface VisitorEntry {
    id: number;
    visitorName: string;
    phone: string;
    idProofType: string | null;
    idProofLast4: string | null;
    purpose: VisitorPurpose;
    purposeDetail: string | null;
    hostName: string | null;
    vehicleNo: string | null;
    badgeNo: string | null;
    checkInAt: string;
    checkOutAt: string | null;
    status: VisitorStatus;
    remarks: string | null;
    loggedByName: string | null;
}

export interface VisitorListResponse {
    kpis: {
        todayTotal: number;
        currentlyInside: number;
        checkedOutToday: number;
    };
    items: VisitorEntry[];
}
