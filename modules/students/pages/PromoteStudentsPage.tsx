"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Landmark } from "lucide-react";
import RouteGuard from "@/shared_components/Auth/RouteGuard";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";
import { useStudentSchoolContext } from "../hooks/useStudentSchoolContext";
import { useStudentsList, useStudentMutations } from "../hooks/useStudents";
import BulkPromotePanel from "../components/BulkPromotePanel";

export default function PromoteStudentsPage() {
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

    const [sourceClassId, setSourceClassId] = useState<number | "">("");

    const filters = useMemo(
        () => ({
            instituteId: isSuperAdmin ? activeSchoolId : undefined,
            classId: sourceClassId ? Number(sourceClassId) : undefined,
            status: "ACTIVE" as const,
            page: 1,
            limit: 100
        }),
        [isSuperAdmin, activeSchoolId, sourceClassId]
    );

    const { data, isLoading } = useStudentsList(filters, !needsSchoolSelection);
    const { bulkPromote } = useStudentMutations();

    if (isSuperAdmin && isSchoolsLoading) {
        return <LoadingSpinner message="Loading campus directory..." containerHeight="h-[60vh]" />;
    }

    return (
        <RouteGuard permission="student.promote">
            <div className="space-y-6 pb-12">
                <div className="space-y-2 border-b border-light-border pb-5">
                    <Link
                        href="/students"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-black/55 hover:text-black transition"
                    >
                        <ArrowLeft size={14} /> Back to Students
                    </Link>
                    <h1 className="text-xl font-bold text-black">Promote / Detain Students</h1>
                    <p className="text-xs text-black/50">
                        Bulk-promote active students into the next academic session inside atomic database transactions.
                    </p>
                </div>

                {isSuperAdmin && (
                    <div className="p-4 bg-white border border-light-border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                        <span className="text-xs font-semibold text-black/75">Select Campus</span>
                        <select
                            value={selectedSchoolSlug}
                            onChange={(e) => {
                                setSelectedSchoolSlug(e.target.value);
                                setSourceClassId("");
                            }}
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
                            Select a campus to load active students for promotion.
                        </p>
                    </div>
                ) : (
                    <BulkPromotePanel
                        students={data?.data || []}
                        isLoadingStudents={isLoading}
                        academicYears={academicYears}
                        classes={classes}
                        sourceClassId={sourceClassId}
                        onSourceClassChange={setSourceClassId}
                        instituteId={isSuperAdmin ? activeSchoolId : undefined}
                        isPending={bulkPromote.isPending}
                        onPromote={(payload) => bulkPromote.mutateAsync(payload)}
                    />
                )}
            </div>
        </RouteGuard>
    );
}
