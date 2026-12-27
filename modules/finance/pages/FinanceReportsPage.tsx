"use client";

import React, { useState } from "react";
import { Building2, Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { useFinanceSchoolContext } from "../hooks/useFinanceSchoolContext";
import { useFinanceReports } from "../hooks/useFinance";
import { financeService } from "../api/finance.service";
import { formatINR } from "../lib/finance.utils";
import FinanceReportsCharts from "../components/FinanceReportsCharts";

function FinanceReportsContent() {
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

    const [academicYearId, setAcademicYearId] = useState("");
    const [classId, setClassId] = useState("");
    const [exporting, setExporting] = useState(false);

    const { data: report, isLoading } = useFinanceReports({
        instituteId: activeSchoolId,
        academicYearId: academicYearId ? Number(academicYearId) : undefined,
        classId: classId ? Number(classId) : undefined
    });

    const handleExportCsv = async () => {
        if (!activeSchoolId) return;
        setExporting(true);
        try {
            const blob = await financeService.exportReportCsv({
                instituteId: activeSchoolId,
                academicYearId: academicYearId ? Number(academicYearId) : undefined,
                classId: classId ? Number(classId) : undefined
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `finance-report-${new Date().toISOString().split("T")[0]}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Finance report exported");
        } catch {
            toast.error("Failed to export report CSV");
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Finance & Collection Reports</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Live revenue analytics, payment mode trends, and class-wise billing reconciliation.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <select
                                value={selectedSchoolSlug}
                                onChange={(e) => setSelectedSchoolSlug(e.target.value)}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-medium min-w-[190px]"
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
                    {activeSchoolId && (
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            disabled={exporting}
                            className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {exporting ? (
                                <Loader2 size={13} className="animate-spin" />
                            ) : (
                                <Download size={13} />
                            )}
                            Export CSV
                        </button>
                    )}
                </div>
            </div>

            {needsSchoolSelection ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                    <p className="text-xs text-black/50">
                        Choose a school campus above to view live fee analytics.
                    </p>
                </div>
            ) : (
                <>
                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-3">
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
                    </div>

                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                Total Billed
                            </p>
                            <p className="text-xl font-bold text-black mt-1 tabular-nums">
                                {formatINR(report?.summary.totalBilled ?? 0)}
                            </p>
                            <p className="text-[11px] text-black/50 mt-0.5 tabular-nums">
                                {report?.summary.invoiceCount ?? 0} invoice(s)
                            </p>
                        </div>
                        <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                Total Collected
                            </p>
                            <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                                {formatINR(report?.summary.totalCollected ?? 0)}
                            </p>
                            <p className="text-[11px] text-emerald-700 mt-0.5 tabular-nums">
                                {report?.summary.collectionRatePct ?? 0}% collection rate
                            </p>
                        </div>
                        <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                Total Pending
                            </p>
                            <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                                {formatINR(report?.summary.totalPending ?? 0)}
                            </p>
                        </div>
                        <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                Refunded
                            </p>
                            <p className="text-xl font-bold text-black/75 mt-1 tabular-nums">
                                {formatINR(report?.summary.totalRefunded ?? 0)}
                            </p>
                        </div>
                    </div>

                    <FinanceReportsCharts report={report} isLoading={isLoading} />
                </>
            )}
        </div>
    );
}

export default function FinanceReportsPage() {
    return (
        <RouteGuard permission="fees.report">
            <FinanceReportsContent />
        </RouteGuard>
    );
}
