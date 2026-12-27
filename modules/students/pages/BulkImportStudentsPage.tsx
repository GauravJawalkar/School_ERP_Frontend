"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Landmark } from "lucide-react";
import RouteGuard from "@/shared_components/Auth/RouteGuard";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";
import { useStudentSchoolContext } from "../hooks/useStudentSchoolContext";
import { useStudentMutations } from "../hooks/useStudents";
import BulkImportPanel from "../components/BulkImportPanel";

export default function BulkImportStudentsPage() {
    const {
        isSuperAdmin,
        schools,
        isSchoolsLoading,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        academicYears,
        needsSchoolSelection
    } = useStudentSchoolContext();

    const { bulkImport } = useStudentMutations();

    if (isSuperAdmin && isSchoolsLoading) {
        return <LoadingSpinner message="Loading campus directory..." containerHeight="h-[60vh]" />;
    }

    return (
        <RouteGuard permission="student.bulk_import">
            <div className="space-y-6 pb-12">
                <div className="space-y-2 border-b border-light-border pb-5">
                    <Link
                        href="/students"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-black/55 hover:text-black transition"
                    >
                        <ArrowLeft size={14} /> Back to Students
                    </Link>
                    <h1 className="text-xl font-bold text-black">Bulk Import Students (CSV)</h1>
                    <p className="text-xs text-black/50">
                        Upload a CSV spreadsheet to enroll multiple students with preview validation and quota enforcement.
                    </p>
                </div>

                {isSuperAdmin && (
                    <div className="p-4 bg-white border border-light-border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                        <span className="text-xs font-semibold text-black/75">Select Campus</span>
                        <select
                            value={selectedSchoolSlug}
                            onChange={(e) => setSelectedSchoolSlug(e.target.value)}
                            className="border border-input-border text-xs px-3 py-2 outline-none rounded-lg bg-white font-semibold cursor-pointer min-w-60"
                        >
                            <option value="">Select Campus Location</option>
                            {schools.map((s) => (
                                <option key={s.schoolId} value={s.schoolSlug}>
                                    {s.schoolName}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {needsSchoolSelection ? (
                    <div className="h-[35vh] flex flex-col items-center justify-center border border-dashed border-light-border rounded-xl p-8 bg-neutral-50/20 text-center">
                        <Landmark size={34} className="text-black/20 mb-2" />
                        <p className="text-xs font-semibold text-black">
                            Select a campus before importing students.
                        </p>
                    </div>
                ) : (
                    <BulkImportPanel
                        academicYears={academicYears}
                        classes={classes}
                        instituteId={isSuperAdmin ? activeSchoolId : undefined}
                        isPending={bulkImport.isPending}
                        onImport={(payload) => bulkImport.mutateAsync(payload)}
                    />
                )}
            </div>
        </RouteGuard>
    );
}
