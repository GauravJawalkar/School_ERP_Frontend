"use client";

import { useState, useEffect, useMemo } from "react";
import { X, ArrowLeftRight } from "lucide-react";
import toast from "react-hot-toast";
import type { ClassOption, StudentListItem } from "../types/students.types";

interface TransferStudentDrawerProps {
    student: StudentListItem | null;
    classes: ClassOption[];
    isOpen: boolean;
    isPending?: boolean;
    instituteId?: number;
    onClose: () => void;
    onConfirm: (payload: {
        studentId: number;
        newSectionId: number;
        reason?: string;
        instituteId?: number;
    }) => Promise<any>;
}

export default function TransferStudentDrawer({
    student,
    classes = [],
    isOpen,
    isPending = false,
    instituteId,
    onClose,
    onConfirm
}: TransferStudentDrawerProps) {
    const [targetClassId, setTargetClassId] = useState<number | "">("");
    const [newSectionId, setNewSectionId] = useState<number | "">("");
    const [reason, setReason] = useState("");
    const [animateIn, setAnimateIn] = useState(false);

    useEffect(() => {
        if (student && isOpen) {
            setTargetClassId(student.currentClassId);
            setNewSectionId("");
            setReason("");
            const t = setTimeout(() => setAnimateIn(true), 40);
            return () => clearTimeout(t);
        } else {
            setAnimateIn(false);
        }
    }, [student, isOpen]);

    const availableSections = useMemo(() => {
        const cls = classes.find((c) => c.id === Number(targetClassId));
        return cls?.sections || [];
    }, [classes, targetClassId]);

    if (!student || !isOpen) return null;

    const handleClose = () => {
        if (isPending) return;
        setAnimateIn(false);
        setTimeout(onClose, 250);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newSectionId) {
            toast.error("Please select a target section.");
            return;
        }
        try {
            await onConfirm({
                studentId: student.id,
                newSectionId: Number(newSectionId),
                reason: reason.trim() || undefined,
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
                                <ArrowLeftRight size={15} />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-black">Transfer Student</h3>
                                <p className="text-[11px] text-black/45">
                                    Move {student.firstName} {student.lastName} to another section
                                </p>
                            </div>
                        </div>
                        <button type="button" onClick={handleClose} disabled={isPending} className="h-8 w-8 rounded-lg border border-light-border bg-white flex items-center justify-center text-black/50 hover:text-black cursor-pointer">
                            <X size={14} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                        <div className="p-3 rounded-lg bg-neutral-50 border border-light-border text-xs text-black/70">
                            Current Placement:{" "}
                            <strong className="text-black">
                                Class {student.className || student.currentClassId}
                                {student.sectionName ? ` — Sec ${student.sectionName}` : ""}
                            </strong>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Target Class</label>
                            <select
                                value={targetClassId}
                                onChange={(e) => {
                                    setTargetClassId(e.target.value ? Number(e.target.value) : "");
                                    setNewSectionId("");
                                }}
                                className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none bg-white focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select Class</option>
                                {classes.map((cls) => (
                                    <option key={cls.id} value={cls.id}>
                                        Class {cls.className}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Target Section</label>
                            <select
                                value={newSectionId}
                                onChange={(e) => setNewSectionId(e.target.value ? Number(e.target.value) : "")}
                                className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none bg-white focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select Section</option>
                                {availableSections.map((sec) => (
                                    <option key={sec.id} value={sec.id}>
                                        Section {sec.name}
                                        {sec.capacity ? ` (Cap: ${sec.capacity})` : ""}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-black/70 uppercase tracking-wider">Reason (Optional)</label>
                            <textarea
                                rows={3}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="e.g. Parent request for morning shift section"
                                className="w-full border border-input-border text-xs p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    </form>

                    <div className="p-6 border-t border-light-border bg-gray-50/50 flex gap-3">
                        <button type="button" onClick={handleClose} disabled={isPending} className="w-1/2 py-2.5 rounded-lg border border-light-border bg-white text-xs font-semibold cursor-pointer">
                            Cancel
                        </button>
                        <button type="submit" onClick={handleSubmit} disabled={isPending || !newSectionId} className="w-1/2 py-2.5 rounded-lg bg-black text-white text-xs font-semibold cursor-pointer disabled:opacity-50">
                            {isPending ? "Transferring..." : "Confirm Transfer"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
