"use client";

import React, { useState } from "react";
import { Building2, Users, AlertTriangle, IndianRupee } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { useDebounce } from "@/hooks/useDebounce";
import { useFinanceSchoolContext } from "../hooks/useFinanceSchoolContext";
import { useDefaulters } from "../hooks/useFinance";
import { formatINR } from "../lib/finance.utils";
import DefaultersTable from "../components/DefaultersTable";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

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
    const debouncedSearch = useDebounce(search.trim(), 300);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);

    const { data, isLoading, isFetching } = useDefaulters({
        instituteId: activeSchoolId,
        classId: classId ? Number(classId) : undefined,
        academicYearId: academicYearId ? Number(academicYearId) : undefined,
        search: debouncedSearch || undefined,
        minOverdueDays: minOverdueDays !== "" ? Number(minOverdueDays) : undefined,
        page,
        limit: pageSize
    });
    const pagination = data?.pagination || {
        total: data?.summary.totalDefaulters ?? 0,
        page,
        limit: pageSize,
        totalPages: 1
    };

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

                    <DefaultersTable
                        defaulters={data?.data || []}
                        isLoading={isLoading}
                        toolbarExtra={
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    size="sm"
                                    value={academicYearId}
                                    onChange={(val) => {
                                        setAcademicYearId(val);
                                        setPage(1);
                                    }}
                                    options={[
                                        { value: "", label: "All Years" },
                                        ...academicYears.map((y) => ({ value: y.id, label: String(y.name) }))
                                    ]}
                                />
                                <Select
                                    size="sm"
                                    value={classId}
                                    onChange={(val) => {
                                        setClassId(val);
                                        setPage(1);
                                    }}
                                    options={[
                                        { value: "", label: "All Classes" },
                                        ...classes.map((c) => ({ value: c.id, label: formatClassLabel(c.className) }))
                                    ]}
                                />
                                <Select
                                    size="sm"
                                    value={minOverdueDays}
                                    onChange={(val) => {
                                        setMinOverdueDays(val);
                                        setPage(1);
                                    }}
                                    options={[
                                        { value: "", label: "Any Days" },
                                        { value: "1", label: "1+ days" },
                                        { value: "7", label: "7+ days" },
                                        { value: "30", label: "30+ days" }
                                    ]}
                                />
                            </div>
                        }
                        serverSide={{
                            enabled: true,
                            page: pagination.page,
                            pageSize: pagination.limit,
                            totalItems: pagination.total,
                            totalPages: pagination.totalPages,
                            searchQuery: search,
                            isFetching,
                            onPageChange: setPage,
                            onPageSizeChange: (newSize) => {
                                setPageSize(newSize);
                                setPage(1);
                            },
                            onSearchChange: (val) => {
                                setSearch(val);
                                setPage(1);
                            },
                            onResetFilters: () => {
                                setSearch("");
                                setClassId("");
                                setAcademicYearId("");
                                setMinOverdueDays("");
                                setPage(1);
                            }
                        }}
                    />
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
