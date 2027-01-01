"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useAuthStore } from "@/store/authStore";
import { usePermission } from "@/hooks/usePermission";
import type {
    AcademicYearOption,
    ClassOption,
    SchoolOption
} from "../types/students.types";

interface SchoolContextOverride {
    instituteId?: number;
    schoolSlug?: string | null;
}

export function useStudentSchoolContext(override?: SchoolContextOverride) {
    const user = useAuthStore((s) => s.user);
    const { isSuperAdmin } = usePermission();

    const userSchoolSlug = user?.instituteDetails?.slug || "";
    const userSchoolId = user?.instituteId ? Number(user.instituteId) : undefined;

    const [selectedSchoolSlug, setSelectedSchoolSlug] = useState<string>("");

    const { data: schools = [], isLoading: isSchoolsLoading } = useQuery<any[], Error, SchoolOption[]>({
        queryKey: ["getSchoolsSettingsList"],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/institute/allSchools`);
            return res.data?.data || [];
        },
        select: (rows) =>
            (rows || []).map((s: any) => ({
                schoolId: Number(s.schoolId || s.id),
                schoolName: s.schoolName || s.name || "School",
                schoolSlug: s.schoolSlug || s.slug || ""
            })),
        enabled: isSuperAdmin,
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });

    const selectedSchool = useMemo(
        () => schools.find((s) => s.schoolSlug === selectedSchoolSlug) || null,
        [schools, selectedSchoolSlug]
    );

    const matchedSchoolById = useMemo(
        () =>
            override?.instituteId
                ? schools.find((s) => s.schoolId === override.instituteId) || null
                : null,
        [schools, override?.instituteId]
    );

    const activeSchoolSlug =
        override?.schoolSlug ||
        matchedSchoolById?.schoolSlug ||
        (isSuperAdmin ? selectedSchoolSlug : userSchoolSlug);
    const activeSchoolId =
        override?.instituteId ||
        (isSuperAdmin ? selectedSchool?.schoolId : userSchoolId);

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

    const classes: ClassOption[] = schoolDetails?.classes || [];

    return {
        isSuperAdmin,
        schools,
        isSchoolsLoading,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolSlug,
        activeSchoolId,
        classes,
        academicYears,
        needsSchoolSelection: isSuperAdmin && !activeSchoolId
    };
}
