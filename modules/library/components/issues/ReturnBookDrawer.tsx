"use client";

import React, { useEffect, useMemo, useState } from "react";
import { RotateCcw, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { LibraryFineStatus, LibraryIssue, LibrarySettings } from "../../types/library.types";
import { Select } from "@/shared_components/Commons/Select";

interface ReturnBookDrawerProps {
    issue: LibraryIssue | null;
    settings: LibrarySettings;
    canManageFine: boolean;
    onClose: () => void;
}

function diffDays(from: string, to: string) {
    const a = new Date(`${from}T00:00:00Z`).getTime();
    const b = new Date(`${to}T00:00:00Z`).getTime();
    return Math.max(0, Math.floor((b - a) / 86_400_000));
}

export default function ReturnBookDrawer({
    issue,
    settings,
    canManageFine,
    onClose
}: ReturnBookDrawerProps) {
    const qc = useQueryClient();
    const today = new Date().toISOString().split("T")[0]!;

    const [status, setStatus] = useState<"RETURNED" | "LOST">("RETURNED");
    const [returnDate, setReturnDate] = useState(today);
    const [fineAmount, setFineAmount] = useState("0");
    const [fineStatus, setFineStatus] = useState<LibraryFineStatus>("NONE");
    const [fineNote, setFineNote] = useState("");

    const overdueDays = useMemo(() => {
        if (!issue) return 0;
        return diffDays(String(issue.dueDate), returnDate);
    }, [issue, returnDate]);

    const autoFine = useMemo(() => {
        if (overdueDays <= 0) return 0;
        return Math.min(settings.maxFine, Math.round(overdueDays * settings.finePerDay * 100) / 100);
    }, [overdueDays, settings]);

    useEffect(() => {
        if (!issue) return;
        setStatus("RETURNED");
        setReturnDate(today);
        setFineNote("");
    }, [issue, today]);

    useEffect(() => {
        setFineAmount(String(autoFine));
        setFineStatus(autoFine > 0 ? "UNPAID" : "NONE");
    }, [autoFine]);

    const returnMutation = useMutation({
        mutationFn: async () =>
            ApiClient.patch(`${BASE_URL}/library/issues/${issue!.id}/return`, {
                status,
                returnDate,
                ...(canManageFine
                    ? {
                          fineAmount: Number(fineAmount) || 0,
                          fineStatus,
                          fineNote: fineNote.trim() || null
                      }
                    : {})
            }),
        onSuccess: () => {
            toast.success(status === "LOST" ? "Book marked as lost" : "Book returned");
            qc.invalidateQueries({ queryKey: ["library"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to process return"))
    });

    return (
        <SlideOverDrawer
            isOpen={Boolean(issue)}
            onClose={onClose}
            title="Return Book"
            subtitle={issue ? `${issue.bookTitle} · ${issue.borrowerName}` : undefined}
            icon={<RotateCcw size={15} />}
            size="md"
            onSubmit={(e) => {
                e.preventDefault();
                returnMutation.mutate();
            }}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-medium cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={returnMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {returnMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        Confirm {status === "LOST" ? "Lost" : "Return"}
                    </button>
                </>
            }
        >
            {issue && (
                <div className="space-y-4 text-xs">
                    <div className="p-3 rounded-lg bg-neutral-50 border border-light-border space-y-1">
                        <p className="font-semibold text-black">{issue.bookTitle}</p>
                        <p className="text-black/60">
                            Borrower: <span className="font-medium text-black">{issue.borrowerName}</span>
                        </p>
                        <p className="text-black/60 tabular-nums">
                            Due Date: <span className="font-medium text-black">{issue.dueDate}</span>
                            {overdueDays > 0 && (
                                <span className="ml-2 text-rose-600 font-semibold">
                                    ({overdueDays}d overdue)
                                </span>
                            )}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1">Outcome</label>
                            <Select
                                size="sm"
                                value={status}
                                onChange={(val) => setStatus(val as "RETURNED" | "LOST")}
                                className="w-full"
                                options={[
                                    { value: "RETURNED", label: "Returned (restock +1)" },
                                    { value: "LOST", label: "Lost (keep stock)" }
                                ]}
                            />
                        </div>
                        <div>
                            <label className="font-semibold block mb-1">Return Date *</label>
                            <input
                                type="date"
                                value={returnDate}
                                onChange={(e) => setReturnDate(e.target.value)}
                                className="w-full h-9 px-2.5 rounded-lg border border-light-border tabular-nums"
                                required
                            />
                        </div>
                    </div>

                    <div className="p-3 rounded-lg border border-light-border bg-white space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="font-semibold text-black">Overdue Fine</span>
                            <span className="text-[11px] text-black/50 tabular-nums">
                                Rate: ₹{settings.finePerDay}/day (cap ₹{settings.maxFine})
                            </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-medium text-black/80 block text-[11px] mb-1">
                                    Amount (₹)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    disabled={!canManageFine}
                                    value={fineAmount}
                                    onChange={(e) => setFineAmount(e.target.value)}
                                    className="w-full h-9 px-2.5 rounded-lg border border-light-border tabular-nums disabled:bg-neutral-50"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-black/80 block text-[11px] mb-1">
                                    Fine Status
                                </label>
                                <Select
                                    size="sm"
                                    value={fineStatus}
                                    onChange={(val) => setFineStatus(val as LibraryFineStatus)}
                                    disabled={!canManageFine}
                                    className="w-full"
                                    options={[
                                        { value: "NONE", label: "No Fine" },
                                        { value: "UNPAID", label: "Unpaid" },
                                        { value: "PAID", label: "Paid Now" },
                                        { value: "WAIVED", label: "Waived" }
                                    ]}
                                />
                            </div>
                        </div>
                        {canManageFine && (
                            <input
                                type="text"
                                value={fineNote}
                                onChange={(e) => setFineNote(e.target.value)}
                                placeholder="Optional waiver / override reason"
                                className="w-full h-9 px-3 rounded-lg border border-light-border"
                            />
                        )}
                    </div>
                </div>
            )}
        </SlideOverDrawer>
    );
}
