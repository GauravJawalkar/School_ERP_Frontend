"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useAuthStore } from "@/store/authStore";
import { usePermission } from "@/hooks/usePermission";

interface SchoolOption {
    schoolId: number;
    schoolName: string;
    schoolSlug: string;
}

export interface AcademicClassOption {
    id: number;
    className: string;
    board?: string;
    academicYearId: number;
    academicYearName?: string;
    capacity: number | null;
    sections: Array<{
        id: number;
        name: string;
        capacity: number | null;
        roomNumber: string | null;
        classTeacherId: number | null;
    }>;
}

export interface AcademicYearOption {
    id: number;
    name: string;
    isActive: boolean;
}

export interface TeacherOption {
    staffId: number;
    name: string;
    employeeCode?: string;
}

export function useAcademicSchoolContext() {
    const user = useAuthStore((s) => s.user);
    const { isSuperAdmin } = usePermission();

    const userSchoolSlug = user?.instituteDetails?.slug || "";
    const userSchoolId = user?.instituteId ? Number(user.instituteId) : undefined;

    const [selectedSchoolSlug, setSelectedSchoolSlug] = useState<string>("");

    const { data: schools = [], isLoading: isSchoolsLoading } = useQuery<SchoolOption[]>({
        queryKey: ["getSchoolsSettingsList"],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/institute/allSchools`);
            return (res.data?.data || []).map((s: any) => ({
                schoolId: Number(s.schoolId || s.id),
                schoolName: s.schoolName || s.name || "School",
                schoolSlug: s.schoolSlug || s.slug || ""
            }));
        },
        enabled: isSuperAdmin,
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });

    const selectedSchool = useMemo(
        () => schools.find((s) => s.schoolSlug === selectedSchoolSlug) || null,
        [schools, selectedSchoolSlug]
    );

    const activeSchoolSlug = isSuperAdmin ? selectedSchoolSlug : userSchoolSlug;
    const activeSchoolId = isSuperAdmin ? selectedSchool?.schoolId : userSchoolId;

    const {
        data: schoolDetails,
        refetch: refetchSchoolDetails,
        isLoading: isSchoolDetailsLoading
    } = useQuery({
        queryKey: ["getSchoolDetails", activeSchoolSlug],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/institute/${activeSchoolSlug}`);
            return res.data?.data;
        },
        enabled: Boolean(activeSchoolSlug),
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });

    const { data: academicYears = [] } = useQuery<AcademicYearOption[]>({
        queryKey: ["getAcademicYearsList", activeSchoolId],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/admin/academicYears`, {
                params: isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}
            });
            return res.data?.data || [];
        },
        enabled: Boolean(activeSchoolId),
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });

    const { data: teachers = [] } = useQuery<TeacherOption[]>({
        queryKey: ["academics", "teachers", activeSchoolId],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/teacher`, {
                params: isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}
            });
            const list = res.data?.data || [];
            return list
                .map((t: any) => ({
                    staffId: Number(t.staffId || t.id),
                    name: `${t.firstName || ""} ${t.lastName || ""}`.trim() || t.name || "Teacher",
                    employeeCode: t.employeeCode
                }))
                .filter((t: TeacherOption) => t.staffId > 0);
        },
        enabled: Boolean(activeSchoolId),
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });

    const classes: AcademicClassOption[] = schoolDetails?.classes || [];
    const staff: any[] = schoolDetails?.staff || [];
    const affiliatedBoards: string[] =
        schoolDetails?.additionalInfo?.affiliated_boards || [];

    return {
        isSuperAdmin,
        schools,
        isSchoolsLoading,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolSlug,
        activeSchoolId,
        schoolDetails,
        isSchoolDetailsLoading,
        refetchSchoolDetails,
        classes,
        staff,
        teachers,
        academicYears,
        affiliatedBoards,
        needsSchoolSelection: isSuperAdmin && !activeSchoolId
    };
}
