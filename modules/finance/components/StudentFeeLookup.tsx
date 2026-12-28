"use client";

import React, { useEffect, useState } from "react";
import { Search, Loader2, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { financeService } from "../api/finance.service";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

interface StudentLookupResult {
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
    onSelectStudent: (studentId: number) => void;
    disabled?: boolean;
}

export default function StudentFeeLookup({
    instituteId,
    onSelectStudent,
    disabled = false
}: StudentFeeLookupProps) {
    const [rawQuery, setRawQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(rawQuery.trim()), 300);
        return () => clearTimeout(timer);
    }, [rawQuery]);

    const { data: results = [], isFetching } = useQuery<StudentLookupResult[]>({
        queryKey: ["finance", "studentLookup", instituteId, debouncedQuery],
        queryFn: () =>
            financeService.searchStudents({ search: debouncedQuery, instituteId }),
        enabled: Boolean(instituteId) && debouncedQuery.length >= 2 && !disabled,
        staleTime: 15_000,
        refetchOnWindowFocus: false
    });

    return (
        <div className="relative w-full max-w-xl">
            <div className="relative">
                <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/40 pointer-events-none"
                />
                <input
                    type="text"
                    value={rawQuery}
                    disabled={disabled}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setTimeout(() => setOpen(false), 180)}
                    onChange={(e) => {
                        setRawQuery(e.target.value);
                        setOpen(true);
                    }}
                    placeholder="Search student by name, email, or phone..."
                    className="w-full h-10 pl-10 pr-9 rounded-lg border border-light-border bg-white text-xs text-black placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-black/10 disabled:bg-neutral-50 disabled:cursor-not-allowed"
                />
                {isFetching && (
                    <Loader2
                        size={14}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-black/40 animate-spin"
                    />
                )}
            </div>

            {open && debouncedQuery.length >= 2 && (
                <div className="absolute z-30 mt-1.5 w-full bg-white border border-light-border rounded-xl shadow-lg overflow-hidden max-h-72 overflow-y-auto">
                    {results.length === 0 && !isFetching ? (
                        <div className="px-4 py-5 text-center text-xs text-black/45">
                            No active students found matching &ldquo;{debouncedQuery}&rdquo;
                        </div>
                    ) : (
                        <div className="divide-y divide-light-border">
                            {results.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        onSelectStudent(s.id);
                                        setRawQuery(`${s.firstName} ${s.lastName}`);
                                        setOpen(false);
                                    }}
                                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-neutral-50 transition cursor-pointer"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-7 h-7 rounded-full bg-neutral-100 border border-light-border flex items-center justify-center shrink-0">
                                            <User size={13} className="text-black/60" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-black truncate">
                                                {s.firstName} {s.lastName}
                                            </p>
                                            <p className="text-[11px] text-black/50 tabular-nums truncate">
                                                {s.className ? formatClassLabel(s.className) : "—"}
                                                {s.sectionName ? ` • Sec ${s.sectionName}` : ""}
                                                {s.admissionNo ? ` • Adm #${s.admissionNo}` : ""}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-[10px] font-semibold text-black/50 uppercase tracking-wider shrink-0 ml-2">
                                        Select
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
