"use client";

import React from "react";
import { Building2 } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { useFinanceSchoolContext } from "../hooks/useFinanceSchoolContext";
import FeeStructureManager from "../components/FeeStructureManager";

function FeeStructureContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        classes,
        academicYears,
        needsSchoolSelection
    } = useFinanceSchoolContext();

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Fee Structure & Schedules</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Configure fee heads, class-wise structures, installment schedules, and late fine rules (default ₹50/day).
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
                        Choose a school campus above to configure fee heads, structures, and installments.
                    </p>
                </div>
            ) : (
                <FeeStructureManager
                    instituteId={activeSchoolId}
                    classes={classes}
                    academicYears={academicYears}
                />
            )}
        </div>
    );
}

export default function FeeStructurePage() {
    return (
        <RouteGuard permission="fees.view">
            <FeeStructureContent />
        </RouteGuard>
    );
}
