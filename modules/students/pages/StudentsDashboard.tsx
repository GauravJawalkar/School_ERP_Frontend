"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
    Plus,
    Upload,
    TrendingUp,
    Download,
    RefreshCw,
    Search,
    Landmark,
    ChevronLeft,
    ChevronRight
} from "lucide-react";
import toast from "react-hot-toast";
import RouteGuard from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";
import { useStudentSchoolContext } from "../hooks/useStudentSchoolContext";
import { useStudentsList, useStudentMutations } from "../hooks/useStudents";
import { studentsService } from "../api/students.service";
import { STUDENT_STATUS_OPTIONS } from "../constants/students.constants";
import type { StudentListItem, StudentStatus } from "../types/students.types";
import StudentsTable from "../components/StudentsTable";
import EditStudentDrawer from "../components/EditStudentDrawer";
import TransferStudentDrawer from "../components/TransferStudentDrawer";
import PromoteStudentDrawer from "../components/PromoteStudentDrawer";

export default function StudentsDashboard() {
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

    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [classId, setClassId] = useState<number | "">("");
    const [sectionId, setSectionId] = useState<number | "">("");
    const [status, setStatus] = useState<"ALL" | StudentStatus>("ACTIVE");
    const [page, setPage] = useState(1);

    const [editTarget, setEditTarget] = useState<StudentListItem | null>(null);
    const [transferTarget, setTransferTarget] = useState<StudentListItem | null>(null);
    const [promoteTarget, setPromoteTarget] = useState<StudentListItem | null>(null);
    const [isExporting, setIsExporting] = useState(false);

    // Debounce server-side search by 300ms
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const availableSections = useMemo(() => {
        const cls = classes.find((c) => c.id === Number(classId));
        return cls?.sections || [];
    }, [classes, classId]);

    const filters = useMemo(
        () => ({
            instituteId: isSuperAdmin ? activeSchoolId : undefined,
            classId: classId ? Number(classId) : undefined,
            sectionId: sectionId ? Number(sectionId) : undefined,
            status,
            search: debouncedSearch || undefined,
            page,
            limit: 15
        }),
        [isSuperAdmin, activeSchoolId, classId, sectionId, status, debouncedSearch, page]
    );

    const { data, isLoading, isRefetching, refetch } = useStudentsList(
        filters,
        !needsSchoolSelection
    );

    const {
        updateStudent,
        updateStudentStatus,
        transferStudent,
        promoteStudent
    } = useStudentMutations();

    const students = data?.data || [];
    const pagination = data?.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 };

    const handleExport = async () => {
        try {
            setIsExporting(true);
            const blob = await studentsService.exportCsv(filters);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `students-${Date.now()}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Students CSV exported.");
        } catch {
            toast.error("Failed to export students CSV.");
        } finally {
            setIsExporting(false);
        }
    };

    const handleToggleStatus = (student: StudentListItem) => {
        const nextStatus: StudentStatus = student.status === "ACTIVE" ? "WITHDRAWN" : "ACTIVE";
        const label = nextStatus === "WITHDRAWN" ? "withdraw" : "reactivate";
        if (!window.confirm(`Are you sure you want to ${label} ${student.firstName} ${student.lastName}?`)) {
            return;
        }
        updateStudentStatus.mutate({
            studentId: student.id,
            status: nextStatus,
            instituteId: isSuperAdmin ? activeSchoolId : undefined
        });
    };

    if (isSuperAdmin && isSchoolsLoading) {
        return <LoadingSpinner message="Loading campus directory..." containerHeight="h-[60vh]" />;
    }

    return (
        <RouteGuard permission="student.view">
            <div className="space-y-6 pb-12">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-light-border pb-5">
                    <div>
                        <h1 className="text-xl font-bold text-black flex items-center gap-2">
                            Students Directory
                            {isRefetching && <RefreshCw size={14} className="animate-spin text-black/40" />}
                        </h1>
                        <p className="text-xs text-black/50 font-medium">
                            Manage enrollments, profiles, section transfers, promotions, and bulk imports.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => refetch()}
                            disabled={needsSchoolSelection}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold text-black/75 hover:bg-neutral-50 transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                        >
                            <RefreshCw size={13} className={isRefetching ? "animate-spin" : ""} />
                            Sync
                        </button>

                        <CanAccess permission="student.export">
                            <button
                                type="button"
                                onClick={handleExport}
                                disabled={needsSchoolSelection || isExporting}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold text-black/75 hover:bg-neutral-50 transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                            >
                                <Download size={13} />
                                {isExporting ? "Exporting..." : "Export CSV"}
                            </button>
                        </CanAccess>

                        <CanAccess permission="student.bulk_import">
                            <Link
                                href="/students/import"
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold text-black/75 hover:bg-neutral-50 transition inline-flex items-center gap-1.5"
                            >
                                <Upload size={13} /> Import
                            </Link>
                        </CanAccess>

                        <CanAccess permission="student.promote">
                            <Link
                                href="/students/promote"
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold text-black/75 hover:bg-neutral-50 transition inline-flex items-center gap-1.5"
                            >
                                <TrendingUp size={13} /> Promote
                            </Link>
                        </CanAccess>

                        <CanAccess permission="student.create">
                            <Link
                                href="/students/new"
                                className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition inline-flex items-center gap-1.5 shadow-xs"
                            >
                                <Plus size={14} /> Add Student
                            </Link>
                        </CanAccess>
                    </div>
                </div>

                {/* Super Admin Campus Selector */}
                {isSuperAdmin && (
                    <div className="p-4 bg-white border border-light-border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                        <div>
                            <span className="text-[10px] font-bold text-black/45 uppercase tracking-widest block">
                                Administrative Scope Selector
                            </span>
                            <span className="text-xs font-semibold text-black/70">
                                Select campus to view and manage students
                            </span>
                        </div>
                        <select
                            value={selectedSchoolSlug}
                            onChange={(e) => {
                                setSelectedSchoolSlug(e.target.value);
                                setClassId("");
                                setSectionId("");
                                setPage(1);
                            }}
                            className="border border-input-border text-xs px-3 py-2 outline-none rounded-lg bg-white font-semibold cursor-pointer min-w-60 focus:ring-2 focus:ring-black/10"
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
                    <div className="h-[40vh] w-full flex flex-col items-center justify-center border border-dashed border-light-border rounded-xl p-8 bg-neutral-50/20 text-center">
                        <Landmark size={36} className="text-black/20 mb-3" />
                        <h3 className="font-semibold text-xs text-black uppercase tracking-wider">
                            No Campus Selected
                        </h3>
                        <p className="text-[11px] text-black/45 mt-1 max-w-xs">
                            Choose a campus from the selector above to load its student registry.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Server-Side Filter Bar */}
                        <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div className="relative">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
                                <input
                                    type="text"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Search name, email, roll or adm no..."
                                    className="w-full border border-input-border text-xs pl-9 pr-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-black/10"
                                />
                            </div>

                            <select
                                value={classId}
                                onChange={(e) => {
                                    setClassId(e.target.value ? Number(e.target.value) : "");
                                    setSectionId("");
                                    setPage(1);
                                }}
                                className="border border-input-border text-xs px-3 py-2 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10 font-medium"
                            >
                                <option value="">All Classes</option>
                                {classes.map((cls) => (
                                    <option key={cls.id} value={cls.id}>
                                        Class {cls.className}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={sectionId}
                                onChange={(e) => {
                                    setSectionId(e.target.value ? Number(e.target.value) : "");
                                    setPage(1);
                                }}
                                disabled={!classId}
                                className="border border-input-border text-xs px-3 py-2 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10 font-medium disabled:opacity-50"
                            >
                                <option value="">All Sections</option>
                                {availableSections.map((sec) => (
                                    <option key={sec.id} value={sec.id}>
                                        Section {sec.name}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value as "ALL" | StudentStatus);
                                    setPage(1);
                                }}
                                className="border border-input-border text-xs px-3 py-2 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10 font-medium"
                            >
                                {STUDENT_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <StudentsTable
                            students={students}
                            isLoading={isLoading}
                            onEdit={setEditTarget}
                            onTransfer={setTransferTarget}
                            onPromote={setPromoteTarget}
                            onToggleStatus={handleToggleStatus}
                        />

                        {/* Server-Side Pagination Bar */}
                        {pagination.total > 0 && (
                            <div className="bg-white border border-light-border rounded-xl px-4 py-3 flex items-center justify-between text-[11px] font-medium text-black/60 shadow-xs">
                                <span className="tabular-nums">
                                    Showing{" "}
                                    <strong className="text-black">
                                        {(pagination.page - 1) * pagination.limit + 1}
                                    </strong>{" "}
                                    to{" "}
                                    <strong className="text-black">
                                        {Math.min(pagination.page * pagination.limit, pagination.total)}
                                    </strong>{" "}
                                    of <strong className="text-black">{pagination.total}</strong> students
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        disabled={pagination.page <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        className="p-1.5 rounded-md border border-light-border bg-white hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    <span className="px-2 font-semibold text-black tabular-nums">
                                        {pagination.page} / {pagination.totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={pagination.page >= pagination.totalPages}
                                        onClick={() =>
                                            setPage((p) => Math.min(pagination.totalPages, p + 1))
                                        }
                                        className="p-1.5 rounded-md border border-light-border bg-white hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}

                <EditStudentDrawer
                    student={editTarget}
                    isOpen={Boolean(editTarget)}
                    isPending={updateStudent.isPending}
                    instituteId={isSuperAdmin ? activeSchoolId : undefined}
                    onClose={() => setEditTarget(null)}
                    onSave={(studentId, payload) =>
                        updateStudent.mutateAsync({ studentId, payload })
                    }
                />

                <TransferStudentDrawer
                    student={transferTarget}
                    classes={classes}
                    isOpen={Boolean(transferTarget)}
                    isPending={transferStudent.isPending}
                    instituteId={isSuperAdmin ? activeSchoolId : undefined}
                    onClose={() => setTransferTarget(null)}
                    onConfirm={(payload) => transferStudent.mutateAsync(payload)}
                />

                <PromoteStudentDrawer
                    student={promoteTarget}
                    academicYears={academicYears}
                    classes={classes}
                    isOpen={Boolean(promoteTarget)}
                    isPending={promoteStudent.isPending}
                    instituteId={isSuperAdmin ? activeSchoolId : undefined}
                    onClose={() => setPromoteTarget(null)}
                    onConfirm={(payload) => promoteStudent.mutateAsync(payload)}
                />
            </div>
        </RouteGuard>
    );
}
