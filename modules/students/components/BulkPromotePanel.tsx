"use client";

import { useState, useMemo } from "react";
import { TrendingUp, CheckCircle2, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { PROMOTION_TYPE_OPTIONS } from "../constants/students.constants";
import type {
    AcademicYearOption,
    BulkPromoteResult,
    ClassOption,
    PromotionType,
    StudentListItem
} from "../types/students.types";
import { getStudentInitials } from "../lib/students.utils";

interface BulkPromotePanelProps {
    students: StudentListItem[];
    isLoadingStudents?: boolean;
    academicYears: AcademicYearOption[];
    classes: ClassOption[];
    sourceClassId: number | "";
    onSourceClassChange: (classId: number | "") => void;
    instituteId?: number;
    isPending?: boolean;
    onPromote: (payload: {
        studentIds: number[];
        targetAcademicYearId: number;
        targetClassId?: number;
        targetSectionId?: number | null;
        promotionType: PromotionType;
        instituteId?: number;
    }) => Promise<BulkPromoteResult>;
}

export default function BulkPromotePanel({
    students = [],
    isLoadingStudents = false,
    academicYears = [],
    classes = [],
    sourceClassId,
    onSourceClassChange,
    instituteId,
    isPending = false,
    onPromote
}: BulkPromotePanelProps) {
    const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
    const [targetAcademicYearId, setTargetAcademicYearId] = useState<number | "">("");
    const [targetClassId, setTargetClassId] = useState<number | "">("");
    const [targetSectionId, setTargetSectionId] = useState<number | "">("");
    const [promotionType, setPromotionType] = useState<PromotionType>("PROMOTED");
    const [result, setResult] = useState<BulkPromoteResult | null>(null);

    const targetClasses = useMemo(
        () =>
            targetAcademicYearId
                ? classes.filter((c) => c.academicYearId === Number(targetAcademicYearId))
                : [],
        [classes, targetAcademicYearId]
    );

    const targetSections = useMemo(() => {
        const cls = targetClasses.find((c) => c.id === Number(targetClassId));
        return cls?.sections || [];
    }, [targetClasses, targetClassId]);

    const columns: DataTableColumn<StudentListItem>[] = useMemo(
        () => [
            {
                id: "student",
                header: "Student",
                isAlwaysVisible: true,
                cell: ({ row }) => (
                    <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-neutral-900 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                            {getStudentInitials(row.firstName, row.lastName)}
                        </div>
                        <div>
                            <span className="font-semibold text-black block">
                                {row.firstName} {row.lastName}
                            </span>
                            <span className="text-[10px] text-black/45 tabular-nums">
                                Roll: {row.rollNo ?? "—"} • Adm: {row.admissionNo ?? "—"}
                            </span>
                        </div>
                    </div>
                )
            },
            {
                id: "current",
                header: "Current Placement",
                cell: ({ row }) => (
                    <span className="font-medium text-black/75">
                        Class {row.className || row.currentClassId}
                        {row.sectionName ? ` • Sec ${row.sectionName}` : ""}
                    </span>
                )
            }
        ],
        []
    );

    const handleCommit = async () => {
        if (selectedIds.size === 0) {
            toast.error("Select at least one student.");
            return;
        }
        if (!targetAcademicYearId) {
            toast.error("Select a target academic year.");
            return;
        }

        const studentIds = Array.from(selectedIds).map(Number);
        const res = await onPromote({
            studentIds,
            targetAcademicYearId: Number(targetAcademicYearId),
            targetClassId: targetClassId ? Number(targetClassId) : undefined,
            targetSectionId: targetSectionId ? Number(targetSectionId) : null,
            promotionType,
            instituteId
        });
        setResult(res);
        setSelectedIds(new Set());
    };

    return (
        <div className="space-y-6">
            {/* Step 1: Select Source & Target */}
            <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-black/50 uppercase tracking-wider">Source Class</label>
                    <select
                        value={sourceClassId}
                        onChange={(e) => {
                            onSourceClassChange(e.target.value ? Number(e.target.value) : "");
                            setSelectedIds(new Set());
                        }}
                        className="w-full border border-input-border text-xs p-2.5 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10"
                    >
                        <option value="">All Classes</option>
                        {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                                Class {c.className}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-black/50 uppercase tracking-wider">Action</label>
                    <select
                        value={promotionType}
                        onChange={(e) => setPromotionType(e.target.value as PromotionType)}
                        className="w-full border border-input-border text-xs p-2.5 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10"
                    >
                        {PROMOTION_TYPE_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-black/50 uppercase tracking-wider">Target Year</label>
                    <select
                        value={targetAcademicYearId}
                        onChange={(e) => {
                            setTargetAcademicYearId(e.target.value ? Number(e.target.value) : "");
                            setTargetClassId("");
                            setTargetSectionId("");
                        }}
                        className="w-full border border-input-border text-xs p-2.5 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10"
                    >
                        <option value="">Select Year</option>
                        {academicYears.map((y) => (
                            <option key={y.id} value={y.id}>
                                {y.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-black/50 uppercase tracking-wider">Target Class</label>
                    <select
                        value={targetClassId}
                        onChange={(e) => {
                            setTargetClassId(e.target.value ? Number(e.target.value) : "");
                            setTargetSectionId("");
                        }}
                        className="w-full border border-input-border text-xs p-2.5 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10"
                    >
                        <option value="">Auto-resolve</option>
                        {targetClasses.map((c) => (
                            <option key={c.id} value={c.id}>
                                Class {c.className}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-black/50 uppercase tracking-wider">Target Section</label>
                    <select
                        value={targetSectionId}
                        onChange={(e) => setTargetSectionId(e.target.value ? Number(e.target.value) : "")}
                        className="w-full border border-input-border text-xs p-2.5 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10"
                    >
                        <option value="">Auto / First</option>
                        {targetSections.map((s) => (
                            <option key={s.id} value={s.id}>
                                Sec {s.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {result && (
                <div className="p-4 rounded-xl border border-light-border bg-white shadow-xs space-y-2">
                    <div className="flex items-center gap-4 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                            <CheckCircle2 size={14} /> {result.succeeded.length} succeeded
                        </span>
                        {result.failed.length > 0 && (
                            <span className="inline-flex items-center gap-1.5 text-rose-600">
                                <AlertCircle size={14} /> {result.failed.length} failed
                            </span>
                        )}
                    </div>
                    {result.failed.length > 0 && (
                        <ul className="text-[11px] text-rose-700 space-y-1 list-disc pl-5">
                            {result.failed.map((f) => (
                                <li key={f.studentId}>
                                    Student #{f.studentId}: {f.reason}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            <DataTable<StudentListItem>
                data={students}
                columns={columns}
                tableId="bulk-promote-students-table"
                getRowId={(r) => r.id}
                isLoading={isLoadingStudents}
                selectable
                selectedIds={selectedIds}
                onSelectionChange={(next) => setSelectedIds(next)}
                batchActions={() => (
                    <button
                        type="button"
                        disabled={isPending || !targetAcademicYearId}
                        onClick={handleCommit}
                        className="px-3 py-1.5 rounded-md bg-white text-black text-xs font-bold hover:bg-neutral-100 cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                        <TrendingUp size={13} />
                        {isPending
                            ? "Processing..."
                            : `Apply ${promotionType} (${selectedIds.size})`}
                    </button>
                )}
                searchPlaceholder="Filter students by name..."
                searchKeys={["firstName", "lastName", "email"]}
                pagination={{ pageSize: 25 }}
            />
        </div>
    );
}
