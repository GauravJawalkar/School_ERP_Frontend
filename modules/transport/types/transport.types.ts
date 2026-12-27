export type VehicleType = "BUS" | "VAN" | "MINI_BUS" | "OTHER";
export type VehicleStatus = "ACTIVE" | "MAINTENANCE" | "INACTIVE";

export interface TransportVehicle {
    id: number;
    vehicleNumber: string;
    vehicleType: VehicleType;
    capacity: number;
    model: string | null;
    driverName: string;
    driverPhone: string;
    driverLicenseNo: string | null;
    attendantName: string | null;
    attendantPhone: string | null;
    insuranceExpiry: string | null;
    fitnessExpiry: string | null;
    status: VehicleStatus;
}

export interface TransportStop {
    id?: number;
    stopName: string;
    pickupTime: string;
    dropTime: string;
    stopFee: number | null;
    sequenceOrder: number;
}

export interface TransportRoute {
    id: number;
    vehicleId: number | null;
    routeName: string;
    routeCode: string;
    startPoint: string;
    endPoint: string;
    monthlyFee: number;
    isActive: boolean;
    vehicleNumber: string | null;
    vehicleCapacity: number | null;
    driverName: string | null;
    driverPhone: string | null;
    assignedCount: number;
    stops: TransportStop[];
}

export interface TransportAssignment {
    id: number;
    academicYearId: number;
    studentId: number;
    studentName: string;
    admissionNo: number | string | null;
    className: string | null;
    sectionName: string | null;
    routeId: number;
    routeName: string;
    routeCode: string;
    stopId: number | null;
    stopName: string | null;
    pickupTime: string | null;
    effectiveMonthlyFee: number;
    assignedDate: string;
}
