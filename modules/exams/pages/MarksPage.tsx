"use client";

import React from "react";
import { Building2 } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { useExamsSchoolContext } from "../hooks/useExamsSchoolContext";
import MarksEntryGrid from "../components/marks/MarksEntryGrid";

function MarksContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        needsSchoolSelection
    } = useExamsSchoolContext();

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Marks Entry</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Enter student marks with instant grade/percentage calculation, keyboard navigation, and publish locking.
                    </p>
                </div>

                {isSuperAdmin && (
                    <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-black/50" />
                        <select
                            value={selectedSchoolSlug}
                            onChange={(e) => setSelectedSchoolSlug(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-medium min-w-[200px]"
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
            </div>

            {needsSchoolSelection || !activeSchoolId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                    <p className="text-xs text-black/50">
                        Choose a school campus above to enter or review student marks.
                    </p>
                </div>
            ) : (
                <MarksEntryGrid instituteId={activeSchoolId} classes={classes} />
            )}
        </div>
    );
}

export default function MarksPage() {
    return (
        <RouteGuard permission="marks.view">
            <MarksContent />
        </RouteGuard>
    );
}
