"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, Loader2, Search, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { LibraryBook, LibraryBorrowerType } from "../../types/library.types";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

interface IssueBookDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
    books: LibraryBook[];
    defaultLoanDays: number;
    preselectedBookId?: number;
}

function addDaysISO(base: string, days: number) {
    const d = new Date(`${base}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().split("T")[0]!;
}

export default function IssueBookDrawer({
    isOpen,
    onClose,
    instituteId,
    books,
    defaultLoanDays,
    preselectedBookId
}: IssueBookDrawerProps) {
    const qc = useQueryClient();
    const today = new Date().toISOString().split("T")[0]!;

    const [bookId, setBookId] = useState("");
    const [borrowerType, setBorrowerType] = useState<LibraryBorrowerType>("STUDENT");
    const [searchText, setSearchText] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [selectedBorrower, setSelectedBorrower] = useState<{ id: number; label: string } | null>(
        null
    );
    const [issueDate, setIssueDate] = useState(today);
    const [dueDate, setDueDate] = useState(addDaysISO(today, defaultLoanDays));
    const [remarks, setRemarks] = useState("");

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(searchText.trim()), 250);
        return () => clearTimeout(t);
    }, [searchText]);

    useEffect(() => {
        if (!isOpen) return;
        const available = books.filter((b) => b.isActive && b.availableCopies > 0);
        setBookId(
            preselectedBookId
                ? String(preselectedBookId)
                : available[0]?.id
                  ? String(available[0].id)
                  : ""
        );
        setBorrowerType("STUDENT");
        setSearchText("");
        setSelectedBorrower(null);
        setIssueDate(today);
        setDueDate(addDaysISO(today, defaultLoanDays));
        setRemarks("");
    }, [isOpen, books, defaultLoanDays, preselectedBookId, today]);

    const { data: borrowerResults = [], isFetching } = useQuery<
        Array<{ id: number; label: string; sub: string }>
    >({
        queryKey: ["libraryBorrowerSearch", instituteId, borrowerType, debouncedSearch],
        queryFn: async () => {
            if (borrowerType === "STUDENT") {
                const res = await ApiClient.get(`${BASE_URL}/student`, {
                    params: {
                        instituteId,
                        status: "ACTIVE",
                        limit: 12,
                        ...(debouncedSearch ? { search: debouncedSearch } : {})
                    }
                });
                return (res.data?.data || []).map((s: any) => ({
                    id: Number(s.id),
                    label: `${s.firstName} ${s.lastName}`,
                    sub: s.className ? formatClassLabel(s.className) : "Student"
                }));
            }
            const res = await ApiClient.get(`${BASE_URL}/admin/getStaff`, {
                params: { instituteId }
            });
            const list = res.data?.data || [];
            const filtered = debouncedSearch
                ? list.filter((m: any) =>
                      `${m.firstName || ""} ${m.lastName || ""} ${m.name || ""}`
                          .toLowerCase()
                          .includes(debouncedSearch.toLowerCase())
                  )
                : list;
            return filtered.slice(0, 12).map((m: any) => ({
                id: Number(m.id || m.staffId),
                label: m.name || `${m.firstName || ""} ${m.lastName || ""}`.trim() || "Staff",
                sub: m.designation || m.roleName || "Staff"
            })).filter((x: any) => x.id > 0);
        },
        enabled: isOpen && Boolean(instituteId) && !selectedBorrower,
        staleTime: 15_000,
        refetchOnWindowFocus: false
    });

    const issueMutation = useMutation({
        mutationFn: async () =>
            ApiClient.post(`${BASE_URL}/library/issues`, {
                instituteId,
                bookId: Number(bookId),
                borrowerType,
                studentId: borrowerType === "STUDENT" ? selectedBorrower!.id : null,
                staffId: borrowerType === "STAFF" ? selectedBorrower!.id : null,
                issueDate,
                dueDate,
                remarks: remarks.trim() || null
            }),
        onSuccess: () => {
            toast.success("Book issued successfully");
            qc.invalidateQueries({ queryKey: ["library"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to issue book"))
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!bookId) return toast.error("Select a book");
        if (!selectedBorrower) return toast.error("Select a borrower");
        if (dueDate < issueDate) return toast.error("Due date must be on or after issue date");
        issueMutation.mutate();
    };

    const availableBooks = books.filter((b) => b.isActive && b.availableCopies > 0);

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Issue Book"
            subtitle="Stock decrements atomically upon issuing."
            icon={<ArrowUpRight size={15} />}
            size="md"
            onSubmit={handleSubmit}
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
                        disabled={issueMutation.isPending || !bookId || !selectedBorrower}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {issueMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        Issue Book
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                <div>
                    <label className="font-semibold block mb-1">Book *</label>
                    <Select
                        size="sm"
                        value={bookId}
                        onChange={setBookId}
                        required={true}
                        className="w-full"
                        options={[
                            { value: "", label: "Select available book..." },
                            ...availableBooks.map((b) => ({ value: b.id, label: `${b.title}(${b.availableCopies}avail)` }))
                        ]}
                    />
                </div>

                <div>
                    <label className="font-semibold block mb-1">Borrower Type</label>
                    <div className="grid grid-cols-2 gap-2">
                        {(["STUDENT", "STAFF"] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => {
                                    setBorrowerType(t);
                                    setSelectedBorrower(null);
                                }}
                                className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                                    borrowerType === t
                                        ? "bg-black text-white border-black"
                                        : "bg-white text-black border-light-border hover:bg-neutral-50"
                                }`}
                            >
                                {t === "STUDENT" ? "Student" : "Staff"}
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <label className="font-semibold block mb-1">
                        Select {borrowerType === "STUDENT" ? "Student" : "Staff"} *
                    </label>
                    {selectedBorrower ? (
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-black/15 bg-neutral-50">
                            <span className="font-semibold text-black">
                                {selectedBorrower.label}
                            </span>
                            <button
                                type="button"
                                onClick={() => setSelectedBorrower(null)}
                                className="p-1 rounded hover:bg-neutral-200 cursor-pointer"
                            >
                                <X size={13} />
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="relative">
                                <Search
                                    size={13}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
                                />
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder={`Search ${borrowerType.toLowerCase()}...`}
                                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-light-border"
                                />
                            </div>
                            <div className="max-h-40 overflow-y-auto rounded-lg border border-light-border divide-y divide-light-border bg-white">
                                {isFetching ? (
                                    <div className="p-3 text-black/50 flex items-center gap-2">
                                        <Loader2 size={12} className="animate-spin" /> Loading...
                                    </div>
                                ) : borrowerResults.length === 0 ? (
                                    <div className="p-3 text-black/45">No matches found.</div>
                                ) : (
                                    borrowerResults.map((b) => (
                                        <button
                                            key={b.id}
                                            type="button"
                                            onClick={() =>
                                                setSelectedBorrower({ id: b.id, label: b.label })
                                            }
                                            className="w-full px-3 py-2 text-left hover:bg-neutral-50 flex items-center justify-between cursor-pointer"
                                        >
                                            <span className="font-medium text-black">{b.label}</span>
                                            <span className="text-[11px] text-black/45">
                                                {b.sub}
                                            </span>
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Issue Date *</label>
                        <input
                            type="date"
                            value={issueDate}
                            onChange={(e) => setIssueDate(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg border border-light-border tabular-nums"
                            required
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Due Date *</label>
                        <input
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg border border-light-border tabular-nums"
                            required
                        />
                    </div>
                </div>

                <div>
                    <label className="font-semibold block mb-1">Remarks</label>
                    <input
                        type="text"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Optional condition note"
                        className="w-full h-9 px-3 rounded-lg border border-light-border"
                    />
                </div>
            </div>
        </SlideOverDrawer>
    );
}
