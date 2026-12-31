"use client";

import React, { useMemo, useState } from "react";
import {
    BookOpen,
    Building2,
    Download,
    Plus,
    Pencil,
    Trash2,
    ArrowUpRight,
    RotateCcw,
    Settings2
} from "lucide-react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import toast from "react-hot-toast";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import {
    DataTable,
    DataTableColumn,
    DataTableStatusBadge
} from "@/shared_components/Commons/DataTable";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { usePermission } from "@/hooks/usePermission";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import type {
    LibraryBook,
    LibraryIssue,
    LibraryReportData,
    LibrarySettings
} from "../types/library.types";
import BookFormDrawer from "../components/books/BookFormDrawer";
import IssueBookDrawer from "../components/issues/IssueBookDrawer";
import ReturnBookDrawer from "../components/issues/ReturnBookDrawer";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

function LibraryContent() {
    const qc = useQueryClient();
    const { can } = usePermission();
    const canAddBook = can("library.book.add");
    const canUpdateBook = can("library.book.update");
    const canDeleteBook = can("library.book.delete");
    const canIssue = can("library.book.issue");
    const canReturn = can("library.book.return");
    const canFine = can("library.fine");
    const canReport = can("library.report");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [activeTab, setActiveTab] = useState<"books" | "issues" | "reports">("books");
    const [showBookDrawer, setShowBookDrawer] = useState(false);
    const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);
    const [showIssueDrawer, setShowIssueDrawer] = useState(false);
    const [preselectedBookId, setPreselectedBookId] = useState<number | undefined>();
    const [returningIssue, setReturningIssue] = useState<LibraryIssue | null>(null);
    const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
    const [settingsDraft, setSettingsDraft] = useState<LibrarySettings>({
        finePerDay: 5,
        maxFine: 500,
        defaultLoanDays: 14
    });

    // Server-side pagination & search states for Books & Issues
    const [booksPage, setBooksPage] = useState(1);
    const [booksPageSize, setBooksPageSize] = useState(15);
    const [booksSearch, setBooksSearch] = useState("");
    const debouncedBooksSearch = useDebounce(booksSearch.trim(), 300);

    const [issuesPage, setIssuesPage] = useState(1);
    const [issuesPageSize, setIssuesPageSize] = useState(15);
    const [issuesSearch, setIssuesSearch] = useState("");
    const debouncedIssuesSearch = useDebounce(issuesSearch.trim(), 300);

    const params = isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {};

    const { data: settings = { finePerDay: 5, maxFine: 500, defaultLoanDays: 14 } } =
        useQuery<LibrarySettings>({
            queryKey: ["library", "settings", activeSchoolId],
            queryFn: async () => {
                const res = await ApiClient.get(`${BASE_URL}/library/settings`, { params });
                return res.data?.data;
            },
            enabled: Boolean(activeSchoolId),
            staleTime: 60_000,
            refetchOnWindowFocus: false
        });

    const {
        data: booksRes,
        isLoading: booksLoading,
        isFetching: booksFetching
    } = useQuery({
        queryKey: ["library", "books", activeSchoolId, booksPage, booksPageSize, debouncedBooksSearch],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/library/books`, {
                params: {
                    ...params,
                    page: booksPage,
                    limit: booksPageSize,
                    ...(debouncedBooksSearch ? { search: debouncedBooksSearch } : {})
                }
            });
            return {
                data: (res.data?.data || []) as LibraryBook[],
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page: booksPage,
                    limit: booksPageSize,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        enabled: Boolean(activeSchoolId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
    const books = booksRes?.data || [];
    const booksPagination = booksRes?.pagination || { total: 0, page: booksPage, limit: booksPageSize, totalPages: 1 };

    const {
        data: issuesRes,
        isLoading: issuesLoading,
        isFetching: issuesFetching
    } = useQuery({
        queryKey: ["library", "issues", activeSchoolId, issuesPage, issuesPageSize, debouncedIssuesSearch],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/library/issues`, {
                params: {
                    ...params,
                    page: issuesPage,
                    limit: issuesPageSize,
                    ...(debouncedIssuesSearch ? { search: debouncedIssuesSearch } : {})
                }
            });
            return {
                data: (res.data?.data || []) as LibraryIssue[],
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page: issuesPage,
                    limit: issuesPageSize,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        enabled: Boolean(activeSchoolId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });
    const issues = issuesRes?.data || [];
    const issuesPagination = issuesRes?.pagination || { total: 0, page: issuesPage, limit: issuesPageSize, totalPages: 1 };

    const { data: report } = useQuery<LibraryReportData>({
        queryKey: ["library", "report", activeSchoolId],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/library/reports`, { params });
            return res.data?.data;
        },
        enabled: Boolean(activeSchoolId && canReport && activeTab === "reports"),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const deleteBookMutation = useMutation({
        mutationFn: (id: number) => ApiClient.delete(`${BASE_URL}/library/books/${id}`),
        onSuccess: (res) => {
            toast.success(res.data?.message || "Book removed");
            qc.invalidateQueries({ queryKey: ["library"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to delete book"))
    });

    const saveSettingsMutation = useMutation({
        mutationFn: () =>
            ApiClient.put(`${BASE_URL}/library/settings`, {
                ...settingsDraft,
                ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {})
            }),
        onSuccess: () => {
            toast.success("Fine settings updated");
            qc.invalidateQueries({ queryKey: ["library"] });
            setShowSettingsDrawer(false);
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save settings"))
    });

    const markFineMutation = useMutation({
        mutationFn: ({ id, fineStatus }: { id: number; fineStatus: "PAID" | "WAIVED" }) =>
            ApiClient.patch(`${BASE_URL}/library/issues/${id}/fine`, { fineStatus }),
        onSuccess: () => {
            toast.success("Fine status updated");
            qc.invalidateQueries({ queryKey: ["library"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to update fine"))
    });

    const bookColumns: DataTableColumn<LibraryBook>[] = useMemo(
        () => [
            {
                id: "title",
                header: "Book",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "title",
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-black text-xs">{row.title}</p>
                        <p className="text-[11px] text-black/50 mt-0.5">
                            {row.author}
                            {row.isbn ? ` · ISBN ${row.isbn}` : ""}
                        </p>
                    </div>
                )
            },
            {
                id: "category",
                header: "Category",
                accessorKey: "category",
                cell: ({ row }) => (
                    <span className="text-xs text-black/70">{row.category || "—"}</span>
                )
            },
            {
                id: "rackLocation",
                header: "Rack",
                accessorKey: "rackLocation",
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums text-black/70">
                        {row.rackLocation || "—"}
                    </span>
                )
            },
            {
                id: "stock",
                header: "Stock (Avail / Total)",
                align: "center",
                cell: ({ row }) => (
                    <span className="text-xs font-semibold tabular-nums">
                        <span
                            className={
                                row.availableCopies === 0 ? "text-rose-600" : "text-emerald-700"
                            }
                        >
                            {row.availableCopies}
                        </span>
                        <span className="text-black/40"> / {row.totalCopies}</span>
                    </span>
                )
            },
            {
                id: "status",
                header: "Status",
                cell: ({ row }) => (
                    <DataTableStatusBadge
                        status={row.isActive ? (row.availableCopies > 0 ? "Available" : "Out of Stock") : "Archived"}
                        variant={row.isActive ? (row.availableCopies > 0 ? "active" : "warning") : "inactive"}
                    />
                )
            }
        ],
        []
    );

    const issueColumns: DataTableColumn<LibraryIssue>[] = useMemo(
        () => [
            {
                id: "bookTitle",
                header: "Book",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "bookTitle",
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-black text-xs">{row.bookTitle}</p>
                        <p className="text-[11px] text-black/50">{row.bookAuthor}</p>
                    </div>
                )
            },
            {
                id: "borrower",
                header: "Borrower",
                accessorKey: "borrowerName",
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-black text-xs">{row.borrowerName}</p>
                        <p className="text-[11px] text-black/50">
                            {row.borrowerType === "STUDENT"
                                ? row.className
                                    ? `Student · ${formatClassLabel(row.className)}`
                                    : "Student"
                                : "Staff"}
                        </p>
                    </div>
                )
            },
            {
                id: "dates",
                header: "Issued / Due",
                cell: ({ row }) => (
                    <div className="text-xs tabular-nums">
                        <p className="text-black/80">{row.issueDate}</p>
                        <p className={row.overdueDays > 0 ? "text-rose-600 font-semibold" : "text-black/50"}>
                            Due {row.dueDate}
                            {row.overdueDays > 0 ? ` (${row.overdueDays}d late)` : ""}
                        </p>
                    </div>
                )
            },
            {
                id: "fine",
                header: "Fine",
                align: "right",
                cell: ({ row }) => {
                    const amount = row.status === "ISSUED" ? row.suggestedFine : row.fineAmount;
                    if (!amount && row.fineStatus === "NONE") {
                        return <span className="text-xs text-black/35">—</span>;
                    }
                    return (
                        <div className="text-right tabular-nums">
                            <p className="text-xs font-semibold text-black">₹{amount.toFixed(2)}</p>
                            <p className="text-[10px] text-black/50 uppercase">
                                {row.status === "ISSUED" ? "Projected" : row.fineStatus}
                            </p>
                        </div>
                    );
                }
            },
            {
                id: "status",
                header: "Status",
                cell: ({ row }) => (
                    <DataTableStatusBadge
                        status={row.overdueDays > 0 && row.status === "ISSUED" ? "Overdue" : row.status}
                        variant={
                            row.status === "RETURNED"
                                ? "approved"
                                : row.status === "LOST"
                                  ? "rejected"
                                  : row.overdueDays > 0
                                    ? "expired"
                                    : "pending"
                        }
                    />
                )
            }
        ],
        []
    );

    const kpis = useMemo(() => {
        const totalCopies = books.reduce((a, b) => a + b.totalCopies, 0);
        const availableCopies = books.reduce((a, b) => a + b.availableCopies, 0);
        const currentlyIssued = issues.filter((i) => i.status === "ISSUED").length;
        const overdue = issues.filter((i) => i.status === "ISSUED" && i.overdueDays > 0).length;
        const unpaidFines = issues
            .filter((i) => i.fineStatus === "UNPAID")
            .reduce((a, i) => a + i.fineAmount, 0);
        return { totalCopies, availableCopies, currentlyIssued, overdue, unpaidFines };
    }, [books, issues]);

    const handleDownloadCsv = async () => {
        try {
            const res = await ApiClient.get(`${BASE_URL}/library/reports`, {
                params: { ...params, format: "csv" },
                responseType: "blob"
            });
            const url = URL.createObjectURL(res.data);
            const a = document.createElement("a");
            a.href = url;
            a.download = "library-report.csv";
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            toast.error(extractApiErrorMessage(err, "Failed to export CSV"));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Library</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Manage catalog stock, book issues, returns, and overdue fines.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <Select
                                size="sm"
                                value={selectedSchoolSlug}
                                onChange={setSelectedSchoolSlug}
                                className="min-w-[190px]"
                                options={[
                                    { value: "", label: "Select School Campus..." },
                                    ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                                ]}
                            />
                        </div>
                    )}
                    {activeSchoolId && canFine && (
                        <button
                            type="button"
                            onClick={() => {
                                setSettingsDraft(settings);
                                setShowSettingsDrawer(true);
                            }}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-50"
                        >
                            <Settings2 size={14} /> Fine Rules
                        </button>
                    )}
                    {activeSchoolId && (
                        <CanAccess permission="library.book.issue">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreselectedBookId(undefined);
                                    setShowIssueDrawer(true);
                                }}
                                className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-800"
                            >
                                <ArrowUpRight size={14} /> Issue Book
                            </button>
                        </CanAccess>
                    )}
                </div>
            </div>

            {needsSchoolSelection ? (
                <div className="rounded-xl border border-dashed border-light-border bg-neutral-50/50 py-16 text-center">
                    <Building2 size={28} className="mx-auto text-black/25 mb-2" />
                    <p className="text-sm font-semibold text-black/70">Select a school campus</p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                        {[
                            { label: "Total Copies", value: kpis.totalCopies },
                            { label: "Available", value: kpis.availableCopies },
                            { label: "Issued", value: kpis.currentlyIssued },
                            { label: "Overdue", value: kpis.overdue },
                            { label: "Unpaid Fines", value: `₹${kpis.unpaidFines.toFixed(0)}` }
                        ].map((k) => (
                            <div
                                key={k.label}
                                className="p-4 rounded-xl border border-light-border bg-white"
                            >
                                <p className="text-[11px] text-black/50 font-medium">{k.label}</p>
                                <p className="text-xl font-bold text-black tabular-nums mt-1">
                                    {k.value}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-center gap-1 border-b border-light-border">
                        {[
                            { id: "books", label: "Books Catalog" },
                            { id: "issues", label: "Issued & Returns" },
                            ...(canReport ? [{ id: "reports", label: "Reports" }] : [])
                        ].map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setActiveTab(t.id as any)}
                                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                                    activeTab === t.id
                                        ? "border-black text-black"
                                        : "border-transparent text-black/50 hover:text-black"
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {activeTab === "books" && (
                        <DataTable<LibraryBook>
                            tableId="library-books-table"
                            data={books}
                            columns={bookColumns}
                            isLoading={booksLoading}
                            getRowId={(r) => r.id}
                            searchPlaceholder="Search title, author, ISBN, category..."
                            serverSide={{
                                enabled: true,
                                page: booksPagination.page,
                                pageSize: booksPagination.limit,
                                totalItems: booksPagination.total,
                                totalPages: booksPagination.totalPages,
                                searchQuery: booksSearch,
                                isFetching: booksFetching,
                                onPageChange: setBooksPage,
                                onPageSizeChange: (newSize) => {
                                    setBooksPageSize(newSize);
                                    setBooksPage(1);
                                },
                                onSearchChange: (val) => {
                                    setBooksSearch(val);
                                    setBooksPage(1);
                                },
                                onResetFilters: () => {
                                    setBooksSearch("");
                                    setBooksPage(1);
                                }
                            }}
                            primaryAction={
                                canAddBook
                                    ? {
                                          label: "Add Book",
                                          icon: <Plus size={14} />,
                                          onClick: () => {
                                              setEditingBook(null);
                                              setShowBookDrawer(true);
                                          }
                                      }
                                    : undefined
                            }
                            actions={(row) => [
                                ...(canIssue && row.isActive && row.availableCopies > 0
                                    ? [
                                          {
                                              label: "Issue Copy",
                                              icon: <ArrowUpRight size={14} />,
                                              onClick: () => {
                                                  setPreselectedBookId(row.id);
                                                  setShowIssueDrawer(true);
                                              }
                                          }
                                      ]
                                    : []),
                                ...(canUpdateBook
                                    ? [
                                          {
                                              label: "Edit Book",
                                              icon: <Pencil size={14} />,
                                              onClick: () => {
                                                  setEditingBook(row);
                                                  setShowBookDrawer(true);
                                              }
                                          }
                                      ]
                                    : []),
                                ...(canDeleteBook
                                    ? [
                                          {
                                              label: "Delete / Archive",
                                              icon: <Trash2 size={14} />,
                                              danger: true,
                                              onClick: () => {
                                                  if (window.confirm(`Remove "${row.title}"?`)) {
                                                      deleteBookMutation.mutate(row.id);
                                                  }
                                              }
                                          }
                                      ]
                                    : [])
                            ]}
                            emptyState={{
                                title: "No books in catalog",
                                description: "Add your first book to start issuing copies."
                            }}
                        />
                    )}

                    {activeTab === "issues" && (
                        <DataTable<LibraryIssue>
                            tableId="library-issues-table"
                            data={issues}
                            columns={issueColumns}
                            isLoading={issuesLoading}
                            getRowId={(r) => r.id}
                            searchPlaceholder="Search book, ISBN, student, or staff..."
                            serverSide={{
                                enabled: true,
                                page: issuesPagination.page,
                                pageSize: issuesPagination.limit,
                                totalItems: issuesPagination.total,
                                totalPages: issuesPagination.totalPages,
                                searchQuery: issuesSearch,
                                isFetching: issuesFetching,
                                onPageChange: setIssuesPage,
                                onPageSizeChange: (newSize) => {
                                    setIssuesPageSize(newSize);
                                    setIssuesPage(1);
                                },
                                onSearchChange: (val) => {
                                    setIssuesSearch(val);
                                    setIssuesPage(1);
                                },
                                onResetFilters: () => {
                                    setIssuesSearch("");
                                    setIssuesPage(1);
                                }
                            }}
                            actions={(row) => [
                                ...(canReturn && row.status === "ISSUED"
                                    ? [
                                          {
                                              label: "Return / Mark Lost",
                                              icon: <RotateCcw size={14} />,
                                              onClick: () => setReturningIssue(row)
                                          }
                                      ]
                                    : []),
                                ...(canFine && row.fineStatus === "UNPAID"
                                    ? [
                                          {
                                              label: "Mark Fine Paid",
                                              icon: <BookOpen size={14} />,
                                              onClick: () =>
                                                  markFineMutation.mutate({
                                                      id: row.id,
                                                      fineStatus: "PAID"
                                                  })
                                          },
                                          {
                                              label: "Waive Fine",
                                              icon: <BookOpen size={14} />,
                                              onClick: () =>
                                                  markFineMutation.mutate({
                                                      id: row.id,
                                                      fineStatus: "WAIVED"
                                                  })
                                          }
                                      ]
                                    : [])
                            ]}
                            emptyState={{
                                title: "No borrow records yet",
                                description: "Issued and returned books will appear here."
                            }}
                        />
                    )}

                    {activeTab === "reports" && canReport && (
                        <div className="space-y-4">
                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleDownloadCsv}
                                    className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-50"
                                >
                                    <Download size={14} /> Export CSV
                                </button>
                            </div>
                            <div className="p-5 rounded-xl border border-light-border bg-white">
                                <h3 className="text-sm font-bold text-black mb-4">
                                    Copies by Category
                                </h3>
                                <div className="h-72">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={report?.categoryBreakdown || []}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                                            <XAxis dataKey="category" fontSize={11} />
                                            <YAxis fontSize={11} />
                                            <Tooltip />
                                            <Bar dataKey="copies" fill="#111111" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            <BookFormDrawer
                isOpen={showBookDrawer}
                onClose={() => setShowBookDrawer(false)}
                instituteId={activeSchoolId}
                editingBook={editingBook}
            />

            <IssueBookDrawer
                isOpen={showIssueDrawer}
                onClose={() => setShowIssueDrawer(false)}
                instituteId={activeSchoolId}
                books={books}
                defaultLoanDays={settings.defaultLoanDays}
                preselectedBookId={preselectedBookId}
            />

            <ReturnBookDrawer
                issue={returningIssue}
                settings={settings}
                canManageFine={canFine}
                onClose={() => setReturningIssue(null)}
            />

            <SlideOverDrawer
                isOpen={showSettingsDrawer}
                onClose={() => setShowSettingsDrawer(false)}
                title="Library Fine Rules"
                subtitle="Configure default loan duration and overdue fine calculation."
                icon={<Settings2 size={15} />}
                size="md"
                onSubmit={(e) => {
                    e.preventDefault();
                    saveSettingsMutation.mutate();
                }}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowSettingsDrawer(false)}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-medium cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saveSettingsMutation.isPending}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold cursor-pointer"
                        >
                            Save Rules
                        </button>
                    </>
                }
            >
                <div className="space-y-4 text-xs">
                    <div>
                        <label className="font-semibold block mb-1">Fine Per Overdue Day (₹)</label>
                        <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={settingsDraft.finePerDay}
                            onChange={(e) =>
                                setSettingsDraft({
                                    ...settingsDraft,
                                    finePerDay: Number(e.target.value)
                                })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Maximum Fine Cap (₹)</label>
                        <input
                            type="number"
                            min={0}
                            value={settingsDraft.maxFine}
                            onChange={(e) =>
                                setSettingsDraft({
                                    ...settingsDraft,
                                    maxFine: Number(e.target.value)
                                })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Default Loan Period (Days)</label>
                        <input
                            type="number"
                            min={1}
                            max={365}
                            value={settingsDraft.defaultLoanDays}
                            onChange={(e) =>
                                setSettingsDraft({
                                    ...settingsDraft,
                                    defaultLoanDays: Number(e.target.value)
                                })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
            </SlideOverDrawer>
        </div>
    );
}

export default function LibraryPage() {
    return (
        <RouteGuard permission="library.view">
            <LibraryContent />
        </RouteGuard>
    );
}
