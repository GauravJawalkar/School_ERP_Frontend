"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
    Plus,
    Upload,
    TrendingUp,
    Download,
    RefreshCw,
    Landmark
} from "lucide-react";
import toast from "react-hot-toast";
import RouteGuard from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";
import { useDebounce } from "@/hooks/useDebounce";
import { useStudentSchoolContext } from "../hooks/useStudentSchoolContext";
import { useStudentsList, useStudentMutations } from "../hooks/useStudents";
import { studentsService } from "../api/students.service";
import { STUDENT_STATUS_OPTIONS } from "../constants/students.constants";
import type { StudentListItem, StudentStatus } from "../types/students.types";
import StudentsTable from "../components/StudentsTable";
import EditStudentDrawer from "../components/EditStudentDrawer";
import TransferStudentDrawer from "../components/TransferStudentDrawer";
import PromoteStudentDrawer from "../components/PromoteStudentDrawer";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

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
    const debouncedSearch = useDebounce(searchInput.trim(), 300);
    const [classId, setClassId] = useState<number | "">("");
    const [sectionId, setSectionId] = useState<number | "">("");
    const [status, setStatus] = useState<"ALL" | StudentStatus>("ACTIVE");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);

    const [editTarget, setEditTarget] = useState<StudentListItem | null>(null);
    const [transferTarget, setTransferTarget] = useState<StudentListItem | null>(null);
    const [promoteTarget, setPromoteTarget] = useState<StudentListItem | null>(null);
    const [isExporting, setIsExporting] = useState(false);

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
            limit: pageSize
        }),
        [isSuperAdmin, activeSchoolId, classId, sectionId, status, debouncedSearch, page, pageSize]
    );

    const { data, isLoading, isFetching, isRefetching, refetch } = useStudentsList(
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
    const pagination = data?.pagination || { total: 0, page: 1, limit: pageSize, totalPages: 1 };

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
                        <Select
                            size="sm"
                            value={selectedSchoolSlug}
                            onChange={(val) => {
                                setSelectedSchoolSlug(val);
                                setClassId("");
                                setSectionId("");
                                setPage(1);
                            }}
                            className="min-w-60"
                            options={[
                                { value: "", label: "Select Campus Location" },
                                ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                            ]}
                        />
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
                    <StudentsTable
                        students={students}
                        isLoading={isLoading}
                        onEdit={setEditTarget}
                        onTransfer={setTransferTarget}
                        onPromote={setPromoteTarget}
                        onToggleStatus={handleToggleStatus}
                        toolbarExtra={
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    size="sm"
                                    value={classId}
                                    onChange={(val) => {
                                        setClassId(val ? Number(val) : "");
                                        setSectionId("");
                                        setPage(1);
                                    }}
                                    options={[
                                        { value: "", label: "All Classes" },
                                        ...classes.map((cls) => ({ value: cls.id, label: formatClassLabel(cls.className) }))
                                    ]}
                                />

                                <Select
                                    size="sm"
                                    value={sectionId}
                                    onChange={(val) => {
                                        setSectionId(val ? Number(val) : "");
                                        setPage(1);
                                    }}
                                    disabled={!classId}
                                    options={[
                                        { value: "", label: "All Sections" },
                                        ...availableSections.map((sec) => ({ value: sec.id, label: `Section ${sec.name}` }))
                                    ]}
                                />

                                <Select
                                    size="sm"
                                    value={status}
                                    onChange={(val) => {
                                        setStatus(val as "ALL" | StudentStatus);
                                        setPage(1);
                                    }}
                                    options={[
                                        ...STUDENT_STATUS_OPTIONS.map((opt) => ({ value: opt.value, label: String(opt.label) }))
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
                            searchQuery: searchInput,
                            isFetching,
                            onPageChange: setPage,
                            onPageSizeChange: (newSize) => {
                                setPageSize(newSize);
                                setPage(1);
                            },
                            onSearchChange: (val) => {
                                setSearchInput(val);
                                setPage(1);
                            },
                            onResetFilters: () => {
                                setSearchInput("");
                                setClassId("");
                                setSectionId("");
                                setStatus("ACTIVE");
                                setPage(1);
                            }
                        }}
                    />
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
