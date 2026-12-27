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

export interface ExamClassOption {
    id: number;
    className: string;
    academicYearId: number;
    sections: Array<{ id: number; name: string }>;
}

export interface ExamAcademicYearOption {
    id: number;
    name: string;
    isActive: boolean;
}

export function useExamsSchoolContext() {
    const user = useAuthStore((s) => s.user);
    const { isSuperAdmin } = usePermission();

    const userSchoolSlug = user?.instituteDetails?.slug || "";
    const userSchoolId = user?.instituteId ? Number(user.instituteId) : undefined;

    const [selectedSchoolSlug, setSelectedSchoolSlug] = useState<string>("");

    const { data: schools = [] } = useQuery<SchoolOption[]>({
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

    const { data: schoolDetails } = useQuery({
        queryKey: ["getSchoolDetails", activeSchoolSlug],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/institute/${activeSchoolSlug}`);
            return res.data?.data;
        },
        enabled: Boolean(activeSchoolSlug),
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });

    const { data: academicYears = [] } = useQuery<ExamAcademicYearOption[]>({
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

    const classes: ExamClassOption[] = schoolDetails?.classes || [];

    return {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        academicYears,
        needsSchoolSelection: isSuperAdmin && !activeSchoolId
    };
}
