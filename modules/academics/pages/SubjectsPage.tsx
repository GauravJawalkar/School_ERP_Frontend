"use client";

import React from "react";
import { Building2 } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { useAcademicSchoolContext } from "../hooks/useAcademicSchoolContext";
import SubjectsManager from "../components/SubjectsManager";
import { Select } from "@/shared_components/Commons/Select";

function SubjectsContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        academicYears,
        teachers,
        needsSchoolSelection
    } = useAcademicSchoolContext();

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Subjects & Teacher Allocations</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Build your subject catalog, map subjects to classes, and assign teachers per section.
                    </p>
                </div>

                {isSuperAdmin && (
                    <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-black/50" />
                        <Select
                            size="sm"
                            value={selectedSchoolSlug}
                            onChange={setSelectedSchoolSlug}
                            className="min-w-[200px]"
                            options={[
                                { value: "", label: "Select School Campus..." },
                                ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                            ]}
                        />
                    </div>
                )}
            </div>

            {needsSchoolSelection || !activeSchoolId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                    <p className="text-xs text-black/50">
                        Choose a school campus above to manage subjects and teacher allocations.
                    </p>
                </div>
            ) : (
                <SubjectsManager
                    instituteId={activeSchoolId}
                    classes={classes}
                    academicYears={academicYears}
                    teachers={teachers}
                />
            )}
        </div>
    );
}

export default function SubjectsPage() {
    return (
        <RouteGuard permission="subject.view">
            <SubjectsContent />
        </RouteGuard>
    );
}
