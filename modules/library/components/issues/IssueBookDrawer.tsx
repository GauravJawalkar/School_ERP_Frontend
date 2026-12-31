"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { LibraryBook, LibraryBorrowerType } from "../../types/library.types";
import { Select, SelectOption } from "@/shared_components/Commons/Select";
import { useInfiniteSelectOptions } from "@/hooks/useInfiniteSelectOptions";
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
    const [pinnedBook, setPinnedBook] = useState<SelectOption | null>(null);
    const [borrowerType, setBorrowerType] = useState<LibraryBorrowerType>("STUDENT");
    const [borrowerId, setBorrowerId] = useState("");
    const [pinnedBorrower, setPinnedBorrower] = useState<SelectOption | null>(null);
    const [issueDate, setIssueDate] = useState(today);
    const [dueDate, setDueDate] = useState(addDaysISO(today, defaultLoanDays));
    const [remarks, setRemarks] = useState("");

    useEffect(() => {
        if (!isOpen) return;
        if (preselectedBookId) {
            const match = books.find((b) => b.id === preselectedBookId);
            setBookId(String(preselectedBookId));
            setPinnedBook(
                match
                    ? {
                          value: match.id,
                          label: match.title,
                          description: `${match.availableCopies} available${match.isbn ? ` • ${match.isbn}` : ""}`
                      }
                    : null
            );
        } else {
            setBookId("");
            setPinnedBook(null);
        }
        setBorrowerType("STUDENT");
        setBorrowerId("");
        setPinnedBorrower(null);
        setIssueDate(today);
        setDueDate(addDaysISO(today, defaultLoanDays));
        setRemarks("");
    }, [isOpen, books, defaultLoanDays, preselectedBookId, today]);

    const fetchBooksPage = useCallback(
        async ({ search, page, limit }: { search: string; page: number; limit: number }) => {
            const res = await ApiClient.get(`${BASE_URL}/library/books`, {
                params: {
                    instituteId,
                    activeOnly: "true",
                    page,
                    limit,
                    ...(search ? { search } : {})
                }
            });
            return {
                data: (res.data?.data || []) as LibraryBook[],
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page,
                    limit,
                    totalPages: 1
                }
            };
        },
        [instituteId]
    );

    const mapBookOption = useCallback(
        (b: LibraryBook): SelectOption => ({
            value: b.id,
            label: b.title,
            description: `${b.availableCopies} of ${b.totalCopies} available${b.author ? ` • ${b.author}` : ""}`,
            disabled: b.availableCopies <= 0
        }),
        []
    );

    const bookSelect = useInfiniteSelectOptions<LibraryBook>({
        queryKey: ["library", "bookSelect", instituteId],
        fetchPage: fetchBooksPage,
        mapOption: mapBookOption,
        limit: 20,
        enabled: isOpen && Boolean(instituteId),
        pinnedOption: pinnedBook
    });

    const fetchBorrowersPage = useCallback(
        async ({ search, page, limit }: { search: string; page: number; limit: number }) => {
            if (borrowerType === "STUDENT") {
                const res = await ApiClient.get(`${BASE_URL}/student`, {
                    params: {
                        instituteId,
                        status: "ACTIVE",
                        page,
                        limit,
                        ...(search ? { search } : {})
                    }
                });
                return {
                    data: (res.data?.data || []).map((s: any) => ({
                        id: Number(s.id),
                        label: `${s.firstName} ${s.lastName}`,
                        sub: s.className ? formatClassLabel(s.className) : "Student"
                    })),
                    pagination: res.data?.pagination || {
                        total: (res.data?.data || []).length,
                        page,
                        limit,
                        totalPages: 1
                    }
                };
            }
            const res = await ApiClient.get(`${BASE_URL}/admin/staff`, {
                params: {
                    instituteId,
                    status: "ACTIVE",
                    page,
                    limit,
                    ...(search ? { search } : {})
                }
            });
            return {
                data: (res.data?.data || [])
                    .filter((m: any) => Number(m.id || m.staffId) > 0)
                    .map((m: any) => ({
                        id: Number(m.id || m.staffId),
                        label:
                            m.name ||
                            `${m.firstName || ""} ${m.lastName || ""}`.trim() ||
                            "Staff",
                        sub: m.designation || m.roleName || "Staff"
                    })),
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page,
                    limit,
                    totalPages: 1
                }
            };
        },
        [instituteId, borrowerType]
    );

    const mapBorrowerOption = useCallback(
        (b: { id: number; label: string; sub: string }): SelectOption => ({
            value: b.id,
            label: b.label,
            description: b.sub
        }),
        []
    );

    const borrowerSelect = useInfiniteSelectOptions<{ id: number; label: string; sub: string }>({
        queryKey: ["libraryBorrowerSearch", instituteId, borrowerType],
        fetchPage: fetchBorrowersPage,
        mapOption: mapBorrowerOption,
        limit: 20,
        enabled: isOpen && Boolean(instituteId),
        pinnedOption: pinnedBorrower
    });

    const issueMutation = useMutation({
        mutationFn: async () =>
            ApiClient.post(`${BASE_URL}/library/issues`, {
                instituteId,
                bookId: Number(bookId),
                borrowerType,
                studentId: borrowerType === "STUDENT" ? Number(borrowerId) : null,
                staffId: borrowerType === "STAFF" ? Number(borrowerId) : null,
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
        if (!borrowerId) return toast.error("Select a borrower");
        if (dueDate < issueDate) return toast.error("Due date must be on or after issue date");
        issueMutation.mutate();
    };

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
                        disabled={issueMutation.isPending || !bookId || !borrowerId}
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
                        required
                        className="w-full"
                        placeholder="Select available book..."
                        searchPlaceholder="Search by title, author, ISBN..."
                        options={bookSelect.options}
                        selectedOption={bookSelect.selectedOption}
                        searchValue={bookSelect.searchQuery}
                        onSearchChange={bookSelect.onSearchChange}
                        isSearching={bookSelect.isFetching && !bookSelect.isLoadingMore}
                        hasMore={bookSelect.hasMore}
                        isLoadingMore={bookSelect.isLoadingMore}
                        onLoadMore={bookSelect.onLoadMore}
                        emptyText="No matching books found"
                        onChange={(val) => {
                            setBookId(val);
                            const found = bookSelect.options.find((o) => String(o.value) === val);
                            setPinnedBook(found || null);
                        }}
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
                                    setBorrowerId("");
                                    setPinnedBorrower(null);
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
                    <Select
                        size="sm"
                        value={borrowerId}
                        required
                        className="w-full"
                        placeholder={`Search ${borrowerType.toLowerCase()}...`}
                        searchPlaceholder={`Type ${borrowerType.toLowerCase()} name, email, or phone...`}
                        options={borrowerSelect.options}
                        selectedOption={borrowerSelect.selectedOption}
                        searchValue={borrowerSelect.searchQuery}
                        onSearchChange={borrowerSelect.onSearchChange}
                        isSearching={borrowerSelect.isFetching && !borrowerSelect.isLoadingMore}
                        hasMore={borrowerSelect.hasMore}
                        isLoadingMore={borrowerSelect.isLoadingMore}
                        onLoadMore={borrowerSelect.onLoadMore}
                        emptyText={`No matching ${borrowerType.toLowerCase()} found`}
                        onChange={(val) => {
                            setBorrowerId(val);
                            const found = borrowerSelect.options.find(
                                (o) => String(o.value) === val
                            );
                            setPinnedBorrower(found || null);
                        }}
                    />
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
