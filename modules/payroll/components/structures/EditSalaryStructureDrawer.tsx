"use client";

import React, { useEffect, useState } from "react";
import { Wallet, Loader2 } from "lucide-react";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import type { SalaryStructureRow } from "../../types/payroll.types";
import { usePayrollMutations } from "../../hooks/usePayroll";

interface EditSalaryStructureDrawerProps {
    isOpen: boolean;
    staff: SalaryStructureRow | null;
    instituteId: number;
    onClose: () => void;
}

export default function EditSalaryStructureDrawer({
    isOpen,
    staff,
    instituteId,
    onClose
}: EditSalaryStructureDrawerProps) {
    const { upsertStructure } = usePayrollMutations();
    const [form, setForm] = useState({
        basicSalary: "0",
        hra: "0",
        da: "0",
        otherAllowances: "0",
        pfDeduction: "0",
        taxDeduction: "0",
        otherDeductions: "0"
    });

    useEffect(() => {
        if (!isOpen || !staff) return;
        setForm({
            basicSalary: String(staff.basicSalary),
            hra: String(staff.hra),
            da: String(staff.da),
            otherAllowances: String(staff.otherAllowances),
            pfDeduction: String(staff.pfDeduction),
            taxDeduction: String(staff.taxDeduction),
            otherDeductions: String(staff.otherDeductions)
        });
    }, [isOpen, staff]);

    const gross =
        Number(form.basicSalary || 0) +
        Number(form.hra || 0) +
        Number(form.da || 0) +
        Number(form.otherAllowances || 0);
    const ded =
        Number(form.pfDeduction || 0) +
        Number(form.taxDeduction || 0) +
        Number(form.otherDeductions || 0);
    const net = Math.max(0, gross - ded);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!staff) return;
        try {
            await upsertStructure.mutateAsync({
                staffId: staff.staffId,
                payload: {
                    instituteId,
                    basicSalary: Number(form.basicSalary || 0),
                    hra: Number(form.hra || 0),
                    da: Number(form.da || 0),
                    otherAllowances: Number(form.otherAllowances || 0),
                    pfDeduction: Number(form.pfDeduction || 0),
                    taxDeduction: Number(form.taxDeduction || 0),
                    otherDeductions: Number(form.otherDeductions || 0)
                }
            });
            onClose();
        } catch {}
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen && Boolean(staff)}
            onClose={onClose}
            title="Edit Salary Structure"
            subtitle={staff ? `${staff.staffName} • ${staff.employeeCode}` : undefined}
            icon={<Wallet size={15} />}
            onSubmit={handleSubmit}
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
                        disabled={upsertStructure.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {upsertStructure.isPending && <Loader2 size={13} className="animate-spin" />}
                        Save Structure
                    </button>
                </>
            }
        >
            <div className="space-y-5 text-xs">
                <div className="space-y-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                        Earnings (₹)
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { key: "basicSalary", label: "Basic Salary" },
                            { key: "hra", label: "HRA" },
                            { key: "da", label: "DA" },
                            { key: "otherAllowances", label: "Other Allowances" }
                        ].map((f) => (
                            <div key={f.key}>
                                <label className="font-semibold block mb-1">{f.label}</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={(form as any)[f.key]}
                                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                                    className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                                />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                        Deductions (₹)
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { key: "pfDeduction", label: "PF Deduction" },
                            { key: "taxDeduction", label: "Tax / TDS" },
                            { key: "otherDeductions", label: "Other Deductions" }
                        ].map((f) => (
                            <div key={f.key}>
                                <label className="font-semibold block mb-1">{f.label}</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={(form as any)[f.key]}
                                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                                    className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                                />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-xl border border-light-border bg-neutral-50 p-4 space-y-1.5 tabular-nums">
                    <div className="flex justify-between text-black/60">
                        <span>Gross Salary</span>
                        <span className="font-semibold text-black">
                            ₹{gross.toLocaleString("en-IN")}
                        </span>
                    </div>
                    <div className="flex justify-between text-black/60">
                        <span>Total Deductions</span>
                        <span className="font-semibold text-rose-700">
                            -₹{ded.toLocaleString("en-IN")}
                        </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-light-border text-sm font-bold text-black">
                        <span>Net Monthly Pay</span>
                        <span>₹{net.toLocaleString("en-IN")}</span>
                    </div>
                </div>
            </div>
        </SlideOverDrawer>
    );
}
