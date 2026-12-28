"use client";

import { useState, useEffect, useMemo } from "react";
import { X, TrendingUp } from "lucide-react";
import toast from "react-hot-toast";
import { PROMOTION_TYPE_OPTIONS } from "../constants/students.constants";
import type {
    AcademicYearOption,
    ClassOption,
    PromotionType,
    StudentListItem
} from "../types/students.types";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

interface PromoteStudentDrawerProps {
    student: StudentListItem | null;
    academicYears: AcademicYearOption[];
    classes: ClassOption[];
    isOpen: boolean;
    isPending?: boolean;
    instituteId?: number;
    onClose: () => void;
    onConfirm: (payload: {
        studentId: number;
        targetAcademicYearId: number;
        targetClassId?: number;
        targetSectionId?: number | null;
        promotionType: PromotionType;
        instituteId?: number;
    }) => Promise<any>;
}

export default function PromoteStudentDrawer({
    student,
    academicYears = [],
    classes = [],
    isOpen,
    isPending = false,
    instituteId,
    onClose,
    onConfirm
}: PromoteStudentDrawerProps) {
    const [targetAcademicYearId, setTargetAcademicYearId] = useState<number | "">("");
    const [targetClassId, setTargetClassId] = useState<number | "">("");
    const [targetSectionId, setTargetSectionId] = useState<number | "">("");
    const [promotionType, setPromotionType] = useState<PromotionType>("PROMOTED");
    const [animateIn, setAnimateIn] = useState(false);

    useEffect(() => {
        if (student && isOpen) {
            const activeYear = academicYears.find((y) => y.isActive) || academicYears[0];
            setTargetAcademicYearId(activeYear?.id || "");
            setTargetClassId("");
            setTargetSectionId("");
            setPromotionType("PROMOTED");
            const t = setTimeout(() => setAnimateIn(true), 40);
            return () => clearTimeout(t);
        } else {
            setAnimateIn(false);
        }
    }, [student, isOpen, academicYears]);

    const filteredClasses = useMemo(
        () =>
            targetAcademicYearId
                ? classes.filter((c) => c.academicYearId === Number(targetAcademicYearId))
                : classes,
        [classes, targetAcademicYearId]
    );

    const availableSections = useMemo(() => {
        const cls = filteredClasses.find((c) => c.id === Number(targetClassId));
        return cls?.sections || [];
    }, [filteredClasses, targetClassId]);

    if (!student || !isOpen) return null;

    const handleClose = () => {
        if (isPending) return;
        setAnimateIn(false);
        setTimeout(onClose, 250);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!targetAcademicYearId) {
            toast.error("Select a target academic year.");
            return;
        }
        try {
            await onConfirm({
                studentId: student.id,
                targetAcademicYearId: Number(targetAcademicYearId),
                targetClassId: targetClassId ? Number(targetClassId) : undefined,
                targetSectionId: targetSectionId ? Number(targetSectionId) : null,
                promotionType,
                instituteId
            });
            handleClose();
        } catch {
            // Keep open
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-hidden">
            <div
                className={`absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300 ${
                    animateIn ? "opacity-100" : "opacity-0"
                }`}
                onClick={handleClose}
            />
            <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
                <div
                    className={`w-screen max-w-md bg-white border-l border-light-border shadow-2xl flex flex-col justify-between transform transition-transform duration-300 ${
                        animateIn ? "translate-x-0" : "translate-x-full"
                    }`}
                >
                    <div className="p-6 border-b border-light-border flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center border border-light-border">
                                <TrendingUp size={15} />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-black">Promote / Detain Student</h3>
                                <p className="text-[11px] text-black/45">
                                    {student.firstName} {student.lastName}
                                </p>
                            </div>
                        </div>
                        <button type="button" onClick={handleClose} disabled={isPending} className="h-8 w-8 rounded-lg border border-light-border bg-white flex items-center justify-center text-black/50 hover:text-black cursor-pointer">
                            <X size={14} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                        <div className="p-3 rounded-lg bg-neutral-50 border border-light-border text-xs text-black/70">
                            Current Class:{" "}
                            <strong className="text-black">
                                Class {student.className || student.currentClassId}
                                {student.sectionName ? ` — Sec ${student.sectionName}` : ""}
                            </strong>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Action</label>
                            <div className="grid grid-cols-3 gap-2">
                                {PROMOTION_TYPE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setPromotionType(opt.value)}
                                        className={`py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                            promotionType === opt.value
                                                ? "bg-black text-white border-black"
                                                : "bg-white text-black/70 border-light-border hover:bg-neutral-50"
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Target Academic Year</label>
                            <Select
                                size="sm"
                                value={targetAcademicYearId}
                                onChange={(val) => {
                                    setTargetAcademicYearId(val ? Number(val) : "");
                                    setTargetClassId("");
                                    setTargetSectionId("");
                                }}
                                className="w-full"
                                options={[
                                    { value: "", label: "Select Academic Year" },
                                    ...academicYears.map((y) => ({ value: y.id, label: `${y.name}${y.isActive ? " (Active)" : ""}` }))
                                ]}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">
                                Target Class (Leave empty to auto-resolve)
                            </label>
                            <Select
                                size="sm"
                                value={targetClassId}
                                onChange={(val) => {
                                    setTargetClassId(val ? Number(val) : "");
                                    setTargetSectionId("");
                                }}
                                className="w-full"
                                options={[
                                    { value: "", label: "Auto-determine next class" },
                                    ...filteredClasses.map((cls) => ({ value: cls.id, label: formatClassLabel(cls.className) }))
                                ]}
                            />
                        </div>

                        {availableSections.length > 0 && (
                            <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Target Section (Optional)</label>
                                <Select
                                    size="sm"
                                    value={targetSectionId}
                                    onChange={(val) => setTargetSectionId(val ? Number(val) : "")}
                                    className="w-full"
                                    options={[
                                        { value: "", label: "First available section" },
                                        ...availableSections.map((sec) => ({ value: sec.id, label: `Section ${sec.name}` }))
                                    ]}
                                />
                            </div>
                        )}
                    </form>

                    <div className="p-6 border-t border-light-border bg-gray-50/50 flex gap-3">
                        <button type="button" onClick={handleClose} disabled={isPending} className="w-1/2 py-2.5 rounded-lg border border-light-border bg-white text-xs font-semibold cursor-pointer">
                            Cancel
                        </button>
                        <button type="submit" onClick={handleSubmit} disabled={isPending || !targetAcademicYearId} className="w-1/2 py-2.5 rounded-lg bg-black text-white text-xs font-semibold cursor-pointer disabled:opacity-50">
                            {isPending ? "Processing..." : "Confirm Promotion"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
