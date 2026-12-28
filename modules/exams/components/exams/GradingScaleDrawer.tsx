"use client";

import React, { useEffect, useState } from "react";
import { Award, Plus, Trash2, Loader2 } from "lucide-react";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import type { GradingBand } from "../../types/exams.types";
import { useExamMutations, useGradingScale } from "../../hooks/useExams";

interface GradingScaleDrawerProps {
    isOpen: boolean;
    instituteId: number;
    onClose: () => void;
}

export default function GradingScaleDrawer({
    isOpen,
    instituteId,
    onClose
}: GradingScaleDrawerProps) {
    const { data, isLoading } = useGradingScale(isOpen ? instituteId : undefined);
    const { saveGradingScale } = useExamMutations();

    const [bands, setBands] = useState<GradingBand[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen || !data?.bands) return;
        setBands(data.bands.map((b) => ({ ...b })));
        setError(null);
    }, [isOpen, data]);

    const updateBand = (index: number, patch: Partial<GradingBand>) => {
        setBands((prev) => prev.map((b, i) => (i === index ? { ...b, ...patch } : b)));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (bands.length === 0) {
            setError("Add at least one grade band.");
            return;
        }
        const sorted = [...bands].sort((a, b) => Number(a.minPercentage) - Number(b.minPercentage));
        for (let i = 0; i < sorted.length; i++) {
            const cur = sorted[i]!;
            if (!cur.grade.trim()) {
                setError("Every band requires a grade label.");
                return;
            }
            if (Number(cur.maxPercentage) < Number(cur.minPercentage)) {
                setError(`Band ${cur.grade}: max % must be >= min %.`);
                return;
            }
            if (i > 0 && Number(cur.minPercentage) <= Number(sorted[i - 1]!.maxPercentage)) {
                setError(`Overlapping bands detected between ${sorted[i - 1]!.grade} and ${cur.grade}.`);
                return;
            }
        }

        try {
            await saveGradingScale.mutateAsync({
                instituteId,
                bands: bands.map((b) => ({
                    grade: b.grade.trim().toUpperCase(),
                    minPercentage: Number(b.minPercentage),
                    maxPercentage: Number(b.maxPercentage),
                    gradePoint: Number(b.gradePoint),
                    remarks: b.remarks || "",
                    isPass: Boolean(b.isPass)
                }))
            });
            onClose();
        } catch {}
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="School Grading Scale"
            subtitle={
                data?.isDefault
                    ? "Currently using default CBSE A1–E scale — customize & save for your school"
                    : "Custom grading scale active for this school"
            }
            icon={<Award size={15} />}
            size="xl"
            onSubmit={handleSave}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saveGradingScale.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {saveGradingScale.isPending && (
                            <Loader2 size={13} className="animate-spin" />
                        )}
                        Save Grading Scale
                    </button>
                </>
            }
        >
            {isLoading ? (
                <div className="py-12 flex justify-center">
                    <Loader2 size={20} className="animate-spin text-black/40" />
                </div>
            ) : (
                <div className="space-y-4 text-xs">
                    <div className="flex items-center justify-between">
                        <p className="text-black/60">
                            Define non-overlapping percentage bands from 0 to 100.
                        </p>
                        <button
                            type="button"
                            onClick={() =>
                                setBands((prev) => [
                                    ...prev,
                                    {
                                        grade: "",
                                        minPercentage: 0,
                                        maxPercentage: 0,
                                        gradePoint: 0,
                                        remarks: "",
                                        isPass: true
                                    }
                                ])
                            }
                            className="h-8 px-2.5 rounded-lg border border-light-border bg-white font-semibold hover:bg-neutral-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                            <Plus size={12} /> Add Band
                        </button>
                    </div>

                    <div className="border border-light-border rounded-xl overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-neutral-50 border-b border-light-border text-left text-[11px] font-bold uppercase tracking-wider text-black/50">
                                    <th className="px-3 py-2.5 whitespace-nowrap">Grade</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Min %</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Max %</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Point</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Remarks</th>
                                    <th className="px-3 py-2.5 text-center whitespace-nowrap">Pass</th>
                                    <th className="px-2 py-2.5 w-10" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-light-border">
                                {bands.map((b, idx) => (
                                    <tr key={idx}>
                                        <td className="px-2 py-2">
                                            <input
                                                type="text"
                                                value={b.grade}
                                                onChange={(e) =>
                                                    updateBand(idx, { grade: e.target.value })
                                                }
                                                className="w-14 h-8 px-2 rounded border border-light-border font-bold"
                                            />
                                        </td>
                                        <td className="px-2 py-2">
                                            <input
                                                type="number"
                                                step="0.01"
                                                value={b.minPercentage}
                                                onChange={(e) =>
                                                    updateBand(idx, {
                                                        minPercentage: Number(e.target.value)
                                                    })
                                                }
                                                className="w-16 h-8 px-2 rounded border border-light-border tabular-nums"
                                            />
                                        </td>
                                        <td className="px-2 py-2">
                                            <input
                                                type="number"
                                                step="0.01"
                                                value={b.maxPercentage}
                                                onChange={(e) =>
                                                    updateBand(idx, {
                                                        maxPercentage: Number(e.target.value)
                                                    })
                                                }
                                                className="w-16 h-8 px-2 rounded border border-light-border tabular-nums"
                                            />
                                        </td>
                                        <td className="px-2 py-2">
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={b.gradePoint}
                                                onChange={(e) =>
                                                    updateBand(idx, {
                                                        gradePoint: Number(e.target.value)
                                                    })
                                                }
                                                className="w-14 h-8 px-2 rounded border border-light-border tabular-nums"
                                            />
                                        </td>
                                        <td className="px-2 py-2">
                                            <input
                                                type="text"
                                                value={b.remarks}
                                                onChange={(e) =>
                                                    updateBand(idx, { remarks: e.target.value })
                                                }
                                                className="w-32 h-8 px-2 rounded border border-light-border"
                                            />
                                        </td>
                                        <td className="px-2 py-2 text-center">
                                            <input
                                                type="checkbox"
                                                checked={b.isPass}
                                                onChange={(e) =>
                                                    updateBand(idx, { isPass: e.target.checked })
                                                }
                                                className="accent-black"
                                            />
                                        </td>
                                        <td className="px-2 py-2 text-right">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setBands((prev) =>
                                                        prev.filter((_, i) => i !== idx)
                                                    )
                                                }
                                                className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {error && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                            {error}
                        </div>
                    )}
                </div>
            )}
        </SlideOverDrawer>
    );
}
