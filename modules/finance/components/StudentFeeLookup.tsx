"use client";

import React, { useCallback, useState } from "react";
import { User } from "lucide-react";
import { Select, SelectOption } from "@/shared_components/Commons/Select";
import { useInfiniteSelectOptions } from "@/hooks/useInfiniteSelectOptions";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

interface StudentLookupRow {
    id: number;
    firstName: string;
    lastName: string;
    admissionNo: number | null;
    className: string | null;
    sectionName: string | null;
    primaryPhone?: string | null;
}

interface StudentFeeLookupProps {
    instituteId?: number;
    selectedStudentId?: number;
    onSelectStudent: (studentId: number) => void;
    disabled?: boolean;
}

export default function StudentFeeLookup({
    instituteId,
    selectedStudentId,
    onSelectStudent,
    disabled = false
}: StudentFeeLookupProps) {
    const [pinnedOption, setPinnedOption] = useState<SelectOption | null>(null);

    const fetchPage = useCallback(
        async ({ search, page, limit }: { search: string; page: number; limit: number }) => {
            const res = await ApiClient.get(`${BASE_URL}/student`, {
                params: {
                    instituteId,
                    status: "ACTIVE",
                    page,
                    limit,
                    ...(search ? { search } : {})
                }
            });
            return {
                data: (res.data?.data || []) as StudentLookupRow[],
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page,
                    limit,
                    totalPages: 1
                }
            };
        },
        [instituteId]
    );

    const mapOption = useCallback(
        (s: StudentLookupRow): SelectOption => ({
            value: s.id,
            label: `${s.firstName} ${s.lastName}`,
            description: [
                s.className ? formatClassLabel(s.className) : null,
                s.sectionName ? `Sec ${s.sectionName}` : null,
                s.admissionNo ? `Adm #${s.admissionNo}` : null
            ]
                .filter(Boolean)
                .join(" • "),
            icon: <User size={13} className="text-black/50" />
        }),
        []
    );

    const studentSelect = useInfiniteSelectOptions<StudentLookupRow>({
        queryKey: ["finance", "studentLookup", instituteId],
        fetchPage,
        mapOption,
        limit: 20,
        enabled: Boolean(instituteId) && !disabled,
        pinnedOption
    });

    return (
        <div className="w-full max-w-xl">
            <Select
                size="md"
                value={selectedStudentId ?? ""}
                disabled={disabled || !instituteId}
                placeholder="Search student by name, admission no, email, or phone..."
                searchPlaceholder="Type name, email, phone, or admission #..."
                options={studentSelect.options}
                selectedOption={studentSelect.selectedOption}
                searchValue={studentSelect.searchQuery}
                onSearchChange={studentSelect.onSearchChange}
                isSearching={studentSelect.isFetching && !studentSelect.isLoadingMore}
                hasMore={studentSelect.hasMore}
                isLoadingMore={studentSelect.isLoadingMore}
                onLoadMore={studentSelect.onLoadMore}
                emptyText="No active students found"
                className="w-full"
                onChange={(val) => {
                    if (!val) return;
                    const found = studentSelect.options.find((o) => String(o.value) === val);
                    if (found) setPinnedOption(found);
                    onSelectStudent(Number(val));
                }}
            />
        </div>
    );
}
