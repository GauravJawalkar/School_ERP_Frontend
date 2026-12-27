import { SchoolSchemaFormValues } from "@/validations/school.validation";

export interface User {
    id: number;
    name: string;
    email: string;
}

export interface AuthResponse {
    accessToken: string;
    user: User;
}

export type Permission = string;
export type Role = string;

export interface CanAccessProps {
    children: React.ReactNode;

    /** Require a single permission */
    permission?: string;

    /** Require ALL of these permissions */
    allOf?: string[];

    /** Require ANY of these permissions */
    anyOf?: string[];

    /** Require this role */
    role?: string;

    /** Require ANY of these roles */
    anyRole?: string[];

    /** Require access to this module (any permission in module) */
    module?: string;

    /** What to render if access is denied (default: null) */
    fallback?: React.ReactNode;
}

export interface ProtectPageOptions {
    /** Require this permission to view the page */
    permission?: string;

    /** Require ANY of these permissions */
    anyOf?: string[];

    /** Require ALL of these permissions */
    allOf?: string[];

    /** Require this role */
    role?: string;

    /** Where to redirect if denied (default: "/dashboard") */
    redirectTo?: string;
}

export interface NavItem {
    label: string;
    href: string;
    icon: string; // Lucide icon name
    /** User needs this permission to see this item */
    permission?: string;
    /** User needs access to this module (any perm in module) */
    module?: string;
    /** User needs this role */
    role?: string;
    /** Sub-navigation items */
    children?: NavItem[];
}

export interface NavGroup {
    groupLabel: string;
    items: NavItem[];
}

export interface DashboardStata {
    id: number;
    title: string;
    value: number | string;
    subtitle: string;
    change: number; // percentage change from previous period
    period: string;
}

export interface StatItem {
    label: string;
    value: number;
    percentage?: number;
    type?: "active" | "expired" | "expiring" | "free";
    helper?: string;
};

export interface Action {
    label: string
    icon?: React.ReactNode
    onClick: () => void
    danger?: boolean
}

export interface schoolAdminsApi {
    schoolId: number;
    schoolName: string;
    schoolSlug: string;
    schoolStatus: string;
    affiliationNumber: string;
    schoolInfo: {
        emails: {
            primary: string
        },
        website: string;
        main_phone: string;
        office_hours: {
            sunday: string;
            saturday: string;
            monday_to_friday: string;
        },
        address_details: {
            area: string;
            city: string;
            state: string;
            pincode: string;
            landmark: string;
        }
    };
    admins: [
        {
            userId: string,
            firstName: string,
            lastName: string,
            email: string,
            phone: string,
            isActive: boolean,
            assignedAt: string
        }
    ]
}

export interface TableSkeletonProps {
    rows?: number
    columns?: number
    hasCheckbox?: boolean
    hasActions?: boolean
}

export interface SchoolSubscriptionDetails {
    id: number;
    planId: number;
    planName?: string | null;
    planSlug?: string | null;
    maxStudents?: number | null;
    maxStaff?: number | null;
    amount?: string | number | null;
    currency?: string | null;
    billingCycle?: string | null;
    status?: string | null;
    startDate?: string | Date | null;
    endDate?: string | Date | null;
    trialEndDate?: string | Date | null;
    cancelAtPeriodEnd?: boolean;
}

export interface SchoolSubscriptionPayment {
    id: number;
    amount: string | number;
    currency: string;
    paymentGateway: string;
    gatewayTransactionId: string;
    invoiceNumber?: string | null;
    status: string;
    invoiceUrl?: string | null;
    paidAt?: string | Date | null;
    dueDate?: string | Date | null;
    createdAt: string | Date;
}

export interface schoolDataApi {
    schoolId: number;
    schoolName: string;
    schoolSlug: string;
    schoolStatus: string;
    affiliationNumber: string;
    schoolInfo: {
        emails: {
            primary: string
        },
        website: string;
        main_phone: string;
        office_hours: {
            sunday: string;
            saturday: string;
            monday_to_friday: string;
        },
        address_details: {
            area: string;
            city: string;
            state: string;
            pincode: string;
            landmark: string;
        }
    };
    totalStudents: number;
    totalStaff: number;
    createdAt: string | Date;
    planName?: string | null;
    planSlug?: string | null;
    planPrice?: string | number | null;
    planCurrency?: string | null;
    maxStudents?: number | null;
    maxStaff?: number | null;
    billingCycle?: string | null;
    subscriptionStatus?: string | null;
    subscriptionStartDate?: string | Date | null;
    renewalDate?: string | Date | null;
    trialEndDate?: string | Date | null;
    cancelAtPeriodEnd?: boolean | null;
}

export interface ErrorFallbackProps {
    refetch: () => void;
    title: string
}

export interface AddAdminFormData {
    firstName: string;
    lastName: string;
    email: string;
    instituteId: number;
    phone: string;
    gender: string;
    password: string,
    isActive: boolean,
    roleName: string
}

export interface AddSchoolFormProps {
    mode: 'create' | 'edit'
    schoolSlug?: string
    defaultData?: Partial<Omit<SchoolSchemaFormValues, 'instituteLogo'>> & {
        instituteLogo?: string  // URL in edit mode, undefined in create
    }
}

export interface schoolHeroProps {
    id: number,
    status: string,
    tags: string[],
    logo: string,
    name: string,
    establishedIn: number,
    location: string,
    affiliationNo: string,
    classes: string[],
    slug: string,
    email: string,
    subscription?: SchoolSubscriptionDetails | null
}

export interface SchoolStatsProps {
    id: string;
    slug: string;
    foundedIn: number;
    founder?: string;
    students?: number;
    boards: string[],
    staff?: number;
    classes?: number;
    admins?: number;
}

export interface AdminUser {
    userId: string
    firstName: string
    lastName: string
    email: string
    phone: string
    isActive: boolean
    assignedAt: string
}

export interface SchoolAdminsSectionProps {
    schoolId: number
    schoolName: string
    schoolEmail: string
    schoolSlug: string
}

export interface SchoolItem {
    id?: number;
    schoolName: string;
    city?: string;
    students?: number | string;
    staff?: number | string;
    status?: string;
    schoolStatus?: string;
    totalStudents?: number;
    totalStaff?: number;
    schoolInfo?: {
        address_details?: {
            city?: string;
        }
    };
}

export interface TopEnrollmentListProps {
    schools: SchoolItem[];
}

export interface Plan {
    name: string;
    price: string;
    billing: string;
    studentsLimit: string;
    staffLimit: string;
    activeCount: number;
    color: string;
    textColor: string;
    features: string[];
    popular?: boolean;
}

export interface ConfigureTierDrawerProps {
    plan: Plan | null;
    isOpen: boolean;
    onClose: () => void;
    onSave: (updatedPlan: Plan) => void;
}


export interface School {
    schoolId: number;
    schoolName: string;
    city?: string;
    schoolSlug?: string;
    totalStudents?: number;
    totalStaff?: number;
    students?: number | string;
    staff?: number | string;
    schoolStatus: string;
    status?: string;
    createdAt: string;
    schoolInfo?: {
        address_details?: {
            city?: string;
        }
    };
    planName?: string | null;
    planSlug?: string | null;
    planPrice?: string | number | null;
    planCurrency?: string | null;
    maxStudents?: number | null;
    maxStaff?: number | null;
    billingCycle?: string | null;
    subscriptionStatus?: string | null;
    subscriptionStartDate?: string | Date | null;
    renewalDate?: string | Date | null;
    trialEndDate?: string | Date | null;
    cancelAtPeriodEnd?: boolean | null;
}

export interface ActiveSubscriptionsTableProps {
    schools: School[];
}

export interface AcademicYear {
    id: number;
    name: string;
    startDate: string;
    endDate: string;
    isActive: boolean;
}

export interface AcademicYearTableProps {
    years: AcademicYear[];
    isSuperAdmin: boolean;
    onToggleActive: (id: number, nextStatus: boolean) => void;
    updatingId: number | null;
}