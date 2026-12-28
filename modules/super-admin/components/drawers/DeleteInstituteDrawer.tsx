"use client";

import { useState, useEffect } from "react";
import { X, AlertTriangle, Trash2, Archive } from "lucide-react";

interface DeleteInstituteDrawerProps {
    isOpen: boolean;
    schoolName: string;
    schoolStatus: string;
    onClose: () => void;
    onConfirmSoftDelete: () => void;
    onConfirmHardDelete: () => void;
    isPending?: boolean;
}

export default function DeleteInstituteDrawer({
    isOpen,
    schoolName,
    schoolStatus,
    onClose,
    onConfirmSoftDelete,
    onConfirmHardDelete,
    isPending = false
}: DeleteInstituteDrawerProps) {
    const [confirmText, setConfirmText] = useState("");
    const [animateIn, setAnimateIn] = useState(false);

    const isAlreadyInactive = (schoolStatus || "").toUpperCase() === "INACTIVE";
    const isMatched = confirmText.trim().toLowerCase() === schoolName.trim().toLowerCase();

    useEffect(() => {
        if (isOpen) {
            setConfirmText("");
            const timer = setTimeout(() => setAnimateIn(true), 40);
            return () => clearTimeout(timer);
        } else {
            setAnimateIn(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleClose = () => {
        if (isPending) return;
        setAnimateIn(false);
        setTimeout(onClose, 250);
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
                    <div className="p-6 border-b border-light-border flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center border border-rose-200 text-rose-600">
                                {isAlreadyInactive ? <Trash2 size={15} /> : <Archive size={15} />}
                            </div>
                            <div>
                                <h3 className="text-base font-semibold tracking-tight text-black">
                                    {isAlreadyInactive
                                        ? "Permanently Delete Institute"
                                        : "Deactivate Institute (Soft Delete)"}
                                </h3>
                                <p className="text-xs text-black/55">
                                    {isAlreadyInactive
                                        ? "This action cannot be undone"
                                        : "Preserves billing & historical records"}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isPending}
                            className="h-8 w-8 rounded-lg border border-light-border bg-white flex items-center justify-center text-black/50 hover:text-black hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
                        >
                            <X size={14} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-5">
                        <div
                            className={`p-3.5 rounded-lg border flex gap-2.5 text-xs leading-relaxed ${
                                isAlreadyInactive
                                    ? "bg-rose-50 border-rose-200 text-rose-800"
                                    : "bg-amber-50 border-amber-200 text-amber-900"
                            }`}
                        >
                            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                            <span>
                                {isAlreadyInactive ? (
                                    <>
                                        <strong>{schoolName}</strong> is already deactivated. Permanently deleting it will erase all students, staff, classes, fees, subscriptions, and payment history forever.
                                    </>
                                ) : (
                                    <>
                                        Deactivating <strong>{schoolName}</strong> blocks portal logins and cancels any active subscription while safely keeping all historical records. Once deactivated, permanent deletion becomes available.
                                    </>
                                )}
                            </span>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-black/75 block">
                                Type <strong className="text-black">{schoolName}</strong> to confirm:
                            </label>
                            <input
                                type="text"
                                value={confirmText}
                                onChange={(e) => setConfirmText(e.target.value)}
                                disabled={isPending}
                                placeholder={schoolName}
                                className="w-full border border-input-border focus:border-rose-600 outline-none p-2.5 rounded-lg text-xs font-semibold text-rose-700 placeholder:text-black/30 bg-white transition"
                            />
                        </div>
                    </div>

                    <div className="p-6 border-t border-light-border bg-gray-50/50 flex gap-3">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isPending}
                            className="w-1/2 py-2.5 rounded-lg border border-light-border bg-white text-xs font-semibold text-black hover:bg-neutral-50 transition cursor-pointer disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={!isMatched || isPending}
                            onClick={() =>
                                isAlreadyInactive
                                    ? onConfirmHardDelete()
                                    : onConfirmSoftDelete()
                            }
                            className="w-1/2 py-2.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {isPending
                                ? "Processing..."
                                : isAlreadyInactive
                                ? "Delete Permanently"
                                : "Deactivate School"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
