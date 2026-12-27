"use client";

import React from "react";
import { Building2, Download } from "lucide-react";

interface ReportHeaderProps {
    title: string;
    subtitle: string;
    isSuperAdmin: boolean;
    schools: Array<{ schoolId: number; schoolName: string; schoolSlug: string }>;
    selectedSchoolSlug: string;
    onSelectSchool: (slug: string) => void;
    activeSchoolId?: number;
    onExportCsv?: () => void;
    extraFilters?: React.ReactNode;
}

export function ReportHeader({
    title,
    subtitle,
    isSuperAdmin,
    schools,
    selectedSchoolSlug,
    onSelectSchool,
    activeSchoolId,
    onExportCsv,
    extraFilters
}: ReportHeaderProps) {
    return (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h1 className="text-xl font-bold text-black">{title}</h1>
                <p className="text-xs text-black/55 mt-0.5">{subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {isSuperAdmin && (
                    <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-black/50" />
                        <select
                            value={selectedSchoolSlug}
                            onChange={(e) => onSelectSchool(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs min-w-[190px]"
                        >
                            <option value="">Select School Campus...</option>
                            {schools.map((s) => (
                                <option key={s.schoolId} value={s.schoolSlug}>
                                    {s.schoolName}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {activeSchoolId && extraFilters}
                {activeSchoolId && onExportCsv && (
                    <button
                        type="button"
                        onClick={onExportCsv}
                        className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-800"
                    >
                        <Download size={14} /> Export CSV
                    </button>
                )}
            </div>
        </div>
    );
}
