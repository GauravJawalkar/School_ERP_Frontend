"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { X, Users, AlertTriangle, ArrowUpRight, GraduationCap } from "lucide-react";

interface PlanSummary {
    dbPlanId: number;
    name: string;
    studentLimit: number;
    staffLimit: number;
}

interface SaaSQuotaOverrideDrawerProps {
    plan: PlanSummary | null;
    schoolName?: string;
    isOpen: boolean;
    isSaving?: boolean;
    onClose: () => void;
    onSave: (payload: {
        dbPlanId: number;
        maxStudents: number;
        maxStaff: number;
    }) => Promise<any> | void;
}

export default function SaaSQuotaOverrideDrawer({
    plan,
    schoolName,
    isOpen,
    isSaving = false,
    onClose,
    onSave
}: SaaSQuotaOverrideDrawerProps) {
    const [maxStudents, setMaxStudents] = useState<number>(500);
    const [unlimitedStudents, setUnlimitedStudents] = useState<boolean>(false);
    const [maxStaff, setMaxStaff] = useState<number>(50);
    const [unlimitedStaff, setUnlimitedStaff] = useState<boolean>(false);
    const [animateIn, setAnimateIn] = useState(false);

    useEffect(() => {
        if (plan && isOpen) {
            const studUnlimited = plan.studentLimit === -1;
            const stfUnlimited = plan.staffLimit === -1;
            setUnlimitedStudents(studUnlimited);
            setMaxStudents(studUnlimited ? 1000 : plan.studentLimit);
            setUnlimitedStaff(stfUnlimited);
            setMaxStaff(stfUnlimited ? 100 : plan.staffLimit);
            const timer = setTimeout(() => setAnimateIn(true), 50);
            return () => clearTimeout(timer);
        } else {
            setAnimateIn(false);
        }
    }, [plan, isOpen]);

    if (!plan || !isOpen) return null;

    const handleClose = () => {
        if (isSaving) return;
        setAnimateIn(false);
        setTimeout(onClose, 300);
    };

    const handleApply = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSaving) return;

        try {
            await onSave({
                dbPlanId: plan.dbPlanId,
                maxStudents: unlimitedStudents ? -1 : Math.max(0, maxStudents),
                maxStaff: unlimitedStaff ? -1 : Math.max(0, maxStaff)
            });
            handleClose();
        } catch {
            // Keep open if mutation fails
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
                    className={`w-screen max-w-md bg-white border-l border-light-border shadow-2xl flex flex-col justify-between transform transition-transform duration-300 ease-in-out ${
                        animateIn ? "translate-x-0" : "translate-x-full"
                    }`}
                >
                    {/* Header */}
                    <div className="p-6 border-b border-light-border flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center border border-light-border text-black">
                                <Users size={15} />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold tracking-tight text-black">
                                    Edit Plan Seat Limits
                                </h3>
                                <p className="text-xs text-black/55 font-medium">
                                    Configure capacity for {plan.name}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSaving}
                            className="h-8 w-8 rounded-lg border border-light-border bg-white flex items-center justify-center text-black/50 hover:text-black transition hover:bg-neutral-50 shadow-xs cursor-pointer disabled:opacity-50"
                        >
                            <X size={14} />
                        </button>
                    </div>

                    {/* Body */}
                    <form
                        onSubmit={handleApply}
                        className="flex-1 overflow-y-auto p-6 space-y-5"
                    >
                        <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/70 flex gap-2.5 text-xs text-amber-900 leading-relaxed">
                            <AlertTriangle
                                size={16}
                                className="shrink-0 text-amber-700 mt-0.5"
                            />
                            <span>
                                These seat limits belong to the{" "}
                                <strong>{plan.name}</strong> plan and apply to{" "}
                                <strong>all schools</strong> on this plan
                                {schoolName ? ` (including ${schoolName})` : ""}. To give a single school a different limit, assign it to a different plan.
                            </span>
                        </div>

                        {/* Student Seats */}
                        <div className="space-y-2 border border-light-border rounded-lg p-4 bg-gray-50/40">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-black/80 uppercase tracking-wider flex items-center gap-1.5">
                                    <GraduationCap size={14} />
                                    Student Seats Limit
                                </label>
                                <label className="text-xs font-medium text-black/80 inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={unlimitedStudents}
                                        onChange={(e) =>
                                            setUnlimitedStudents(e.target.checked)
                                        }
                                        className="accent-black h-3.5 w-3.5"
                                    />
                                    Unlimited
                                </label>
                            </div>
                            <input
                                type="number"
                                min={0}
                                value={maxStudents}
                                disabled={unlimitedStudents || isSaving}
                                onChange={(e) => setMaxStudents(Number(e.target.value))}
                                className="w-full border border-input-border bg-white text-xs p-2.5 outline-none rounded-lg font-bold focus:ring-2 focus:ring-black/10 transition tabular-nums disabled:opacity-50 disabled:bg-neutral-100"
                            />
                        </div>

                        {/* Staff Seats */}
                        <div className="space-y-2 border border-light-border rounded-lg p-4 bg-gray-50/40">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-black/80 uppercase tracking-wider flex items-center gap-1.5">
                                    <Users size={14} />
                                    Staff Accounts Limit
                                </label>
                                <label className="text-xs font-medium text-black/80 inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={unlimitedStaff}
                                        onChange={(e) =>
                                            setUnlimitedStaff(e.target.checked)
                                        }
                                        className="accent-black h-3.5 w-3.5"
                                    />
                                    Unlimited
                                </label>
                            </div>
                            <input
                                type="number"
                                min={0}
                                value={maxStaff}
                                disabled={unlimitedStaff || isSaving}
                                onChange={(e) => setMaxStaff(Number(e.target.value))}
                                className="w-full border border-input-border bg-white text-xs p-2.5 outline-none rounded-lg font-bold focus:ring-2 focus:ring-black/10 transition tabular-nums disabled:opacity-50 disabled:bg-neutral-100"
                            />
                        </div>

                        <Link
                            href="/saas/subscriptions"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-black/70 hover:text-black hover:underline"
                        >
                            Manage all plans & pricing in SaaS Subscriptions
                            <ArrowUpRight size={13} />
                        </Link>
                    </form>

                    {/* Footer */}
                    <div className="p-6 border-t border-light-border bg-gray-50/50 flex gap-3">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSaving}
                            className="w-1/2 py-2.5 rounded-lg border border-light-border bg-white text-xs font-semibold text-black hover:bg-neutral-50 transition cursor-pointer disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            onClick={handleApply}
                            disabled={isSaving}
                            className="w-1/2 py-2.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-black/90 transition cursor-pointer disabled:opacity-50"
                        >
                            {isSaving ? "Saving..." : "Update Plan Limits"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
