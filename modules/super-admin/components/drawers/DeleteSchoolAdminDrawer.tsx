"use client";

import React from "react";
import { AlertTriangle, Loader2, Trash2, UserX } from "lucide-react";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";

interface DeleteSchoolAdminDrawerProps {
    isOpen: boolean;
    adminName: string;
    adminEmail: string;
    schoolName: string;
    isActive: boolean;
    isPending: boolean;
    onClose: () => void;
    onConfirmSoftDelete: () => void;
    onConfirmHardDelete: () => void;
}

export default function DeleteSchoolAdminDrawer({
    isOpen,
    adminName,
    adminEmail,
    schoolName,
    isActive,
    isPending,
    onClose,
    onConfirmSoftDelete,
    onConfirmHardDelete
}: DeleteSchoolAdminDrawerProps) {
    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title={isActive ? "Deactivate School Admin" : "Delete School Admin Permanently"}
            subtitle={schoolName}
            icon={isActive ? <UserX size={16} /> : <Trash2 size={16} />}
            size="md"
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isPending}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold text-black hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    {isActive ? (
                        <button
                            type="button"
                            onClick={onConfirmSoftDelete}
                            disabled={isPending}
                            className="h-9 px-4 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {isPending && <Loader2 size={13} className="animate-spin" />}
                            Deactivate Admin
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={onConfirmHardDelete}
                            disabled={isPending}
                            className="h-9 px-4 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {isPending && <Loader2 size={13} className="animate-spin" />}
                            Delete Permanently
                        </button>
                    )}
                </>
            }
        >
            <div className="space-y-4">
                <div
                    className={`p-4 rounded-lg border space-y-2 ${
                        isActive
                            ? "bg-amber-50/70 border-amber-200"
                            : "bg-rose-50/70 border-rose-200"
                    }`}
                >
                    <div className="flex items-start gap-2.5">
                        <AlertTriangle
                            size={16}
                            className={`shrink-0 mt-0.5 ${
                                isActive ? "text-amber-700" : "text-rose-700"
                            }`}
                        />
                        <div>
                            <h3
                                className={`text-xs font-semibold leading-none ${
                                    isActive ? "text-amber-900" : "text-rose-900"
                                }`}
                            >
                                {isActive ? "Step 1 of 2 — Soft Removal" : "Step 2 of 2 — Permanent Deletion"}
                            </h3>
                            <p className="text-xs text-black/75 mt-1.5 leading-relaxed">
                                {isActive ? (
                                    <>
                                        Deactivating <strong className="text-black">{adminName}</strong>{" "}
                                        ({adminEmail}) will immediately sign them out of all active
                                        sessions and block future logins while preserving audit
                                        history. Once deactivated, you can permanently delete the
                                        account if needed.
                                    </>
                                ) : (
                                    <>
                                        This will permanently remove{" "}
                                        <strong className="text-black">{adminName}</strong> (
                                        {adminEmail}) and their role assignments. Historical
                                        invoices, admissions, and audit logs will remain safely
                                        preserved.
                                    </>
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="p-3 rounded-lg border border-light-border bg-neutral-50 space-y-1.5 text-xs">
                    <div className="flex justify-between gap-3">
                        <span className="text-black/50">Administrator</span>
                        <span className="font-semibold text-black">{adminName}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                        <span className="text-black/50">Email</span>
                        <span className="text-black/80">{adminEmail}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                        <span className="text-black/50">School</span>
                        <span className="text-black/80">{schoolName}</span>
                    </div>
                </div>
            </div>
        </SlideOverDrawer>
    );
}
