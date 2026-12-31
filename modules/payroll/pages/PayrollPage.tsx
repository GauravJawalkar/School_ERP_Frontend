"use client";

import React, { useMemo, useState } from "react";
import { Building2, CalendarCheck, Plus, Wallet, Eye, Pencil, Loader2 } from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { usePermission } from "@/hooks/usePermission";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import { usePayrollMutations, usePayrollRunsPage, useSalaryStructuresPage } from "../hooks/usePayroll";
import { useDebounce } from "@/hooks/useDebounce";
import type { PayrollRunRow, SalaryStructureRow } from "../types/payroll.types";
import EditSalaryStructureDrawer from "../components/structures/EditSalaryStructureDrawer";
import PayrollRunDetailDrawer from "../components/runs/PayrollRunDetailDrawer";
import PayslipPrintDrawer from "../components/runs/PayslipPrintDrawer";
import { Select } from "@/shared_components/Commons/Select";

function currentMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function PayrollContent() {
    const { can } = usePermission();
    const canProcess = can("staff.salary.process");
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [activeTab, setActiveTab] = useState<"runs" | "structures">("runs");
    const [showGenerate, setShowGenerate] = useState(false);
    const [genMonth, setGenMonth] = useState(currentMonth());
    const [editingStaff, setEditingStaff] = useState<SalaryStructureRow | null>(null);
    const [selectedRunId, setSelectedRunId] = useState<number | undefined>();
    const [printPayslipId, setPrintPayslipId] = useState<number | undefined>();
    const [runsPage, setRunsPage] = useState(1);
    const [runsPageSize, setRunsPageSize] = useState(15);
    const [runsSearch, setRunsSearch] = useState("");
    const debouncedRunsSearch = useDebounce(runsSearch.trim(), 300);

    const [structPage, setStructPage] = useState(1);
    const [structPageSize, setStructPageSize] = useState(15);
    const [structSearch, setStructSearch] = useState("");
    const debouncedStructSearch = useDebounce(structSearch.trim(), 300);

    const { data: runsRes, isLoading: runsLoading, isFetching: runsFetching } = usePayrollRunsPage({
        instituteId: activeSchoolId,
        page: runsPage,
        limit: runsPageSize,
        search: debouncedRunsSearch || undefined
    });
    const runs = runsRes?.data || [];
    const runsPagination = runsRes?.pagination || { total: 0, page: runsPage, limit: runsPageSize, totalPages: 1 };

    const { data: structuresRes, isLoading: structuresLoading, isFetching: structuresFetching } =
        useSalaryStructuresPage({
            instituteId: activeSchoolId,
            page: structPage,
            limit: structPageSize,
            search: debouncedStructSearch || undefined
        });
    const structures = structuresRes?.data || [];
    const structPagination = structuresRes?.pagination || { total: 0, page: structPage, limit: structPageSize, totalPages: 1 };
    const { generateRun } = usePayrollMutations();

    const runColumns: DataTableColumn<PayrollRunRow>[] = useMemo(
        () => [
            {
                id: "month",
                header: "Month",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "month",
                cell: ({ row }) => (
                    <span className="font-bold text-black tabular-nums">{row.month}</span>
                )
            },
            {
                id: "staffCount",
                header: "Staff",
                align: "center",
                cell: ({ row }) => (
                    <span className="tabular-nums font-semibold">
                        {row.paidCount} / {row.staffCount} paid
                    </span>
                )
            },
            {
                id: "totalGross",
                header: "Gross",
                align: "right",
                cell: ({ row }) => (
                    <span className="tabular-nums">
                        ₹{Number(row.totalGross).toLocaleString("en-IN")}
                    </span>
                )
            },
            {
                id: "totalDeductions",
                header: "Deductions",
                align: "right",
                cell: ({ row }) => (
                    <span className="tabular-nums text-rose-700">
                        -₹{Number(row.totalDeductions).toLocaleString("en-IN")}
                    </span>
                )
            },
            {
                id: "totalNet",
                header: "Net Payable",
                align: "right",
                cell: ({ row }) => (
                    <span className="tabular-nums font-bold text-black">
                        ₹{Number(row.totalNet).toLocaleString("en-IN")}
                    </span>
                )
            },
            {
                id: "status",
                header: "Status",
                align: "center",
                cell: ({ row }) => (
                    <DataTable.StatusBadge
                        status={row.status}
                        variant={row.status === "PAID" ? "active" : "warning"}
                    />
                )
            }
        ],
        []
    );

    const structureColumns: DataTableColumn<SalaryStructureRow>[] = useMemo(
        () => [
            {
                id: "staffName",
                header: "Staff Member",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "staffName",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">{row.staffName}</span>
                        <span className="text-[10px] text-black/45 tabular-nums block">
                            {row.employeeCode} • {row.designation}
                        </span>
                    </div>
                )
            },
            {
                id: "basicSalary",
                header: "Basic",
                align: "right",
                cell: ({ row }) => (
                    <span className="tabular-nums">
                        ₹{row.basicSalary.toLocaleString("en-IN")}
                    </span>
                )
            },
            {
                id: "grossSalary",
                header: "Gross",
                align: "right",
                cell: ({ row }) => (
                    <span className="tabular-nums font-medium">
                        ₹{row.grossSalary.toLocaleString("en-IN")}
                    </span>
                )
            },
            {
                id: "totalDeductions",
                header: "Deductions",
                align: "right",
                cell: ({ row }) => (
                    <span className="tabular-nums text-rose-700">
                        -₹{row.totalDeductions.toLocaleString("en-IN")}
                    </span>
                )
            },
            {
                id: "netSalary",
                header: "Net Pay",
                align: "right",
                cell: ({ row }) => (
                    <span className="tabular-nums font-bold text-black">
                        ₹{row.netSalary.toLocaleString("en-IN")}
                    </span>
                )
            }
        ],
        []
    );

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeSchoolId || !genMonth) return;
        try {
            const res = await generateRun.mutateAsync({
                instituteId: activeSchoolId,
                month: genMonth
            });
            setShowGenerate(false);
            if (res?.data?.id) setSelectedRunId(res.data.id);
        } catch {}
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Staff Payroll &amp; Salary</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Configure salary structures, generate monthly payroll runs, mark payments, and print payslips.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <Select
                                size="sm"
                                value={selectedSchoolSlug}
                                onChange={setSelectedSchoolSlug}
                                className="min-w-[190px]"
                                options={[
                                    { value: "", label: "Select School Campus..." },
                                    ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                                ]}
                            />
                        </div>
                    )}
                    {activeSchoolId && (
                        <CanAccess permission="staff.salary.process">
                            <button
                                type="button"
                                onClick={() => setShowGenerate(true)}
                                className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                                <Plus size={14} /> Run Monthly Payroll
                            </button>
                        </CanAccess>
                    )}
                </div>
            </div>

            {needsSchoolSelection || !activeSchoolId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                </div>
            ) : (
                <>
                    <div className="inline-flex bg-neutral-100 p-1 rounded-xl border border-light-border">
                        <button
                            type="button"
                            onClick={() => setActiveTab("runs")}
                            className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                                activeTab === "runs"
                                    ? "bg-white text-black shadow-xs border border-light-border"
                                    : "text-black/55"
                            }`}
                        >
                            <CalendarCheck size={13} /> Payroll Runs
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("structures")}
                            className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                                activeTab === "structures"
                                    ? "bg-white text-black shadow-xs border border-light-border"
                                    : "text-black/55"
                            }`}
                        >
                            <Wallet size={13} /> Salary Structures
                        </button>
                    </div>

                    {activeTab === "runs" ? (
                        <DataTable<PayrollRunRow>
                            tableId="payroll-runs"
                            data={runs}
                            columns={runColumns}
                            isLoading={runsLoading}
                            getRowId={(r) => `pr-${r.id}`}
                            searchPlaceholder="Search month (YYYY-MM) or notes..."
                            serverSide={{
                                enabled: true,
                                page: runsPagination.page,
                                pageSize: runsPagination.limit,
                                totalItems: runsPagination.total,
                                totalPages: runsPagination.totalPages,
                                searchQuery: runsSearch,
                                isFetching: runsFetching,
                                onPageChange: setRunsPage,
                                onPageSizeChange: (newSize) => {
                                    setRunsPageSize(newSize);
                                    setRunsPage(1);
                                },
                                onSearchChange: (val) => {
                                    setRunsSearch(val);
                                    setRunsPage(1);
                                },
                                onResetFilters: () => {
                                    setRunsSearch("");
                                    setRunsPage(1);
                                }
                            }}
                            actions={(row) => [
                                {
                                    label: "View Payslips",
                                    icon: <Eye size={14} />,
                                    onClick: () => setSelectedRunId(row.id)
                                }
                            ]}
                            emptyState={{
                                title: "No payroll runs generated yet.",
                                description: "Click Run Monthly Payroll to generate staff payslips."
                            }}
                        />
                    ) : (
                        <DataTable<SalaryStructureRow>
                            tableId="payroll-structures"
                            data={structures}
                            columns={structureColumns}
                            isLoading={structuresLoading}
                            getRowId={(r) => `ss-${r.staffId}`}
                            searchPlaceholder="Search staff name, code, dept..."
                            serverSide={{
                                enabled: true,
                                page: structPagination.page,
                                pageSize: structPagination.limit,
                                totalItems: structPagination.total,
                                totalPages: structPagination.totalPages,
                                searchQuery: structSearch,
                                isFetching: structuresFetching,
                                onPageChange: setStructPage,
                                onPageSizeChange: (newSize) => {
                                    setStructPageSize(newSize);
                                    setStructPage(1);
                                },
                                onSearchChange: (val) => {
                                    setStructSearch(val);
                                    setStructPage(1);
                                },
                                onResetFilters: () => {
                                    setStructSearch("");
                                    setStructPage(1);
                                }
                            }}
                            actions={
                                canProcess
                                    ? (row) => [
                                          {
                                              label: "Edit Structure",
                                              icon: <Pencil size={14} />,
                                              onClick: () => setEditingStaff(row)
                                          }
                                      ]
                                    : undefined
                            }
                            emptyState={{ title: "No active staff members found." }}
                        />
                    )}

                    <SlideOverDrawer
                        isOpen={showGenerate}
                        onClose={() => setShowGenerate(false)}
                        title="Generate Monthly Payroll"
                        subtitle="Creates payslips for all active staff using saved structures"
                        icon={<CalendarCheck size={15} />}
                        onSubmit={handleGenerate}
                        footer={
                            <>
                                <button
                                    type="button"
                                    onClick={() => setShowGenerate(false)}
                                    className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={generateRun.isPending}
                                    className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                    {generateRun.isPending && (
                                        <Loader2 size={13} className="animate-spin" />
                                    )}
                                    Generate Payroll
                                </button>
                            </>
                        }
                    >
                        <div className="space-y-4 text-xs">
                            <p className="text-black/60 leading-relaxed">
                                Generates pending payslips for all active staff members. Basic pay defaults to each staff member&apos;s profile salary if no custom structure is saved yet.
                            </p>
                            <div>
                                <label className="font-semibold block mb-1.5">Payroll Month *</label>
                                <input
                                    type="month"
                                    value={genMonth}
                                    onChange={(e) => setGenMonth(e.target.value)}
                                    className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums"
                                />
                            </div>
                        </div>
                    </SlideOverDrawer>

                    <EditSalaryStructureDrawer
                        isOpen={Boolean(editingStaff)}
                        staff={editingStaff}
                        instituteId={activeSchoolId}
                        onClose={() => setEditingStaff(null)}
                    />

                    <PayrollRunDetailDrawer
                        runId={selectedRunId}
                        onClose={() => setSelectedRunId(undefined)}
                        onPrintPayslip={(id) => setPrintPayslipId(id)}
                    />

                    <PayslipPrintDrawer
                        payslipId={printPayslipId}
                        onClose={() => setPrintPayslipId(undefined)}
                    />
                </>
            )}
        </div>
    );
}

export default function PayrollPage() {
    return (
        <RouteGuard permission="staff.salary.view">
            <PayrollContent />
        </RouteGuard>
    );
}
