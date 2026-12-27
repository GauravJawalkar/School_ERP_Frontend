"use client";

import React, { useEffect, useState } from "react";
import { Building2, Users, AlertTriangle, IndianRupee } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { useFinanceSchoolContext } from "../hooks/useFinanceSchoolContext";
import { useDefaulters } from "../hooks/useFinance";
import { formatINR } from "../lib/finance.utils";
import DefaultersTable from "../components/DefaultersTable";

function DefaultersContent() {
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

    const [classId, setClassId] = useState("");
    const [academicYearId, setAcademicYearId] = useState("");
    const [minOverdueDays, setMinOverdueDays] = useState("");
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
        return () => clearTimeout(t);
    }, [search]);

    const { data, isLoading } = useDefaulters({
        instituteId: activeSchoolId,
        classId: classId ? Number(classId) : undefined,
        academicYearId: academicYearId ? Number(academicYearId) : undefined,
        search: debouncedSearch || undefined,
        minOverdueDays: minOverdueDays !== "" ? Number(minOverdueDays) : undefined
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Fee Defaulters</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Students with unpaid or partial balances and auto-calculated late fines.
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

            {needsSchoolSelection ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                    <p className="text-xs text-black/50">
                        Choose a school campus above to inspect overdue fee accounts.
                    </p>
                </div>
            ) : (
                <>
                    {/* KPI Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-black/45 flex items-center gap-1.5">
                                <Users size={13} /> Defaulter Students
                            </p>
                            <p className="text-xl font-bold text-black mt-1 tabular-nums">
                                {data?.summary.totalDefaulters ?? 0}
                            </p>
                        </div>
                        <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-black/45 flex items-center gap-1.5">
                                <IndianRupee size={13} /> Total Outstanding
                            </p>
                            <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                                {formatINR(data?.summary.totalOverdueAmount ?? 0)}
                            </p>
                        </div>
                        <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-black/45 flex items-center gap-1.5">
                                <AlertTriangle size={13} /> Accrued Late Fines
                            </p>
                            <p className="text-xl font-bold text-amber-700 mt-1 tabular-nums">
                                {formatINR(data?.summary.totalSuggestedFines ?? 0)}
                            </p>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-3">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search student, parent, phone..."
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs w-60"
                        />
                        <select
                            value={academicYearId}
                            onChange={(e) => setAcademicYearId(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                        >
                            <option value="">All Academic Years</option>
                            {academicYears.map((y) => (
                                <option key={y.id} value={y.id}>
                                    {y.name}
                                </option>
                            ))}
                        </select>
                        <select
                            value={classId}
                            onChange={(e) => setClassId(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                        >
                            <option value="">All Classes</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    Class {c.className}
                                </option>
                            ))}
                        </select>
                        <select
                            value={minOverdueDays}
                            onChange={(e) => setMinOverdueDays(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                        >
                            <option value="">Any Days Pending</option>
                            <option value="1">Overdue 1+ days</option>
                            <option value="7">Overdue 7+ days</option>
                            <option value="30">Overdue 30+ days</option>
                        </select>
                    </div>

                    <DefaultersTable defaulters={data?.data || []} isLoading={isLoading} />
                </>
            )}
        </div>
    );
}

export default function DefaultersPage() {
    return (
        <RouteGuard permission="fees.defaulter_list">
            <DefaultersContent />
        </RouteGuard>
    );
}
