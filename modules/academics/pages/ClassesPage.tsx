"use client";

import React from "react";
import { Building2, Loader2 } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { usePermission } from "@/hooks/usePermission";
import ClassesTable from "@/modules/settings/components/institute/ClassesTable";
import { useAcademicSchoolContext } from "../hooks/useAcademicSchoolContext";

function ClassesContent() {
    const { can } = usePermission();
    const canEdit = can("class.create") || can("class.update");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        staff,
        affiliatedBoards,
        isSchoolDetailsLoading,
        refetchSchoolDetails,
        needsSchoolSelection
    } = useAcademicSchoolContext();

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Classes & Sections</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Manage classes, sections, seating capacities, room numbers, and class teachers.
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
                        Choose a school campus above to manage classes and sections.
                    </p>
                </div>
            ) : isSchoolDetailsLoading ? (
                <div className="py-16 flex flex-col items-center gap-2 text-xs text-black/50 bg-white border border-light-border rounded-xl">
                    <Loader2 size={20} className="animate-spin" />
                    Loading classes...
                </div>
            ) : (
                <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs">
                    <ClassesTable
                        classes={classes as any}
                        staff={staff}
                        schoolId={activeSchoolId}
                        canEdit={canEdit}
                        refetchSchoolDetails={refetchSchoolDetails}
                        affiliatedBoards={affiliatedBoards}
                    />
                </div>
            )}
        </div>
    );
}

export default function ClassesPage() {
    return (
        <RouteGuard permission="class.view">
            <ClassesContent />
        </RouteGuard>
    );
}
