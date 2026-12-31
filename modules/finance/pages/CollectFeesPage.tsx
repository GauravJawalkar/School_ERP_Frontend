"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
    IndianRupee,
    CheckCircle2,
    AlertCircle,
    Receipt,
    RotateCcw,
    Plus,
    Building2,
    Loader2
} from "lucide-react";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { DataTableStatusBadge } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";
import { useFinanceSchoolContext } from "../hooks/useFinanceSchoolContext";
import { useDebounce } from "@/hooks/useDebounce";
import {
    useFinanceMutations,
    useInstallments,
    useInvoices,
    useStudentFeesOverview
} from "../hooks/useFinance";
import {
    formatFinanceDate,
    formatINR,
    getTransactionStatusMeta
} from "../lib/finance.utils";
import { INVOICE_STATUS_FILTER_OPTIONS } from "../constants/finance.constants";
import type { FeeTransaction, InvoiceRecord } from "../types/finance.types";
import StudentFeeLookup from "../components/StudentFeeLookup";
import InvoicesTable from "../components/InvoicesTable";
import CollectPaymentDrawer from "../components/CollectPaymentDrawer";
import ReceiptPrintModal from "../components/ReceiptPrintModal";
import ApplyWaiverDrawer from "../components/ApplyWaiverDrawer";
import RefundPaymentDrawer from "../components/RefundPaymentDrawer";
import { Select } from "@/shared_components/Commons/Select";

function CollectFeesContent() {
    const searchParams = useSearchParams();
    const initialStudentId = searchParams.get("studentId")
        ? Number(searchParams.get("studentId"))
        : undefined;

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        academicYears,
        classes,
        needsSchoolSelection
    } = useFinanceSchoolContext();

    const [selectedStudentId, setSelectedStudentId] = useState<number | undefined>(
        initialStudentId && !isNaN(initialStudentId) ? initialStudentId : undefined
    );

    useEffect(() => {
        if (initialStudentId && !isNaN(initialStudentId)) {
            setSelectedStudentId(initialStudentId);
        }
    }, [initialStudentId]);

    // Recent invoices server-side pagination & filter state (when no student is selected)
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [searchFilter, setSearchFilter] = useState("");
    const debouncedSearch = useDebounce(searchFilter.trim(), 300);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);

    // Action drawers / modals
    const [collectInvoice, setCollectInvoice] = useState<InvoiceRecord | null>(null);
    const [waiverInvoice, setWaiverInvoice] = useState<InvoiceRecord | null>(null);
    const [refundTx, setRefundTx] = useState<FeeTransaction | null>(null);
    const [receiptNo, setReceiptNo] = useState<string | null>(null);
    const [selectedInstallmentId, setSelectedInstallmentId] = useState<string>("");

    const {
        data: studentOverview,
        isLoading: studentLoading
    } = useStudentFeesOverview(selectedStudentId, activeSchoolId);

    const effectiveInstId = studentOverview?.student.instituteId || activeSchoolId;

    const { data: installments = [] } = useInstallments({ instituteId: effectiveInstId });
    const {
        data: invoicesRes,
        isLoading: invoicesLoading,
        isFetching: invoicesFetching
    } = useInvoices({
        instituteId: activeSchoolId,
        status: statusFilter,
        search: debouncedSearch || undefined,
        page,
        limit: pageSize
    });
    const invoicePagination = invoicesRes?.pagination || {
        total: 0,
        page,
        limit: pageSize,
        totalPages: 1
    };

    const { assignFees, generateInvoice } = useFinanceMutations();

    const activeYearId =
        academicYears.find((y) => y.isActive)?.id || academicYears[0]?.id;

    const handleAssignCompulsory = async () => {
        if (!studentOverview || !activeYearId) return;
        await assignFees.mutateAsync({
            studentId: studentOverview.student.id,
            payload: {
                classId: studentOverview.student.currentClassId,
                academicYearId: activeYearId,
                instituteId: studentOverview.student.instituteId
            }
        });
    };

    const handleGenerateInvoice = async () => {
        if (!studentOverview || !selectedInstallmentId) return;
        await generateInvoice.mutateAsync({
            studentId: studentOverview.student.id,
            installmentId: Number(selectedInstallmentId),
            instituteId: studentOverview.student.instituteId
        });
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Fee Collection</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Collect partial or full payments, apply waivers, issue printable receipts, and manage refunds.
                    </p>
                </div>

                {isSuperAdmin && (
                    <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-black/50" />
                        <Select
                            size="sm"
                            value={selectedSchoolSlug}
                            onChange={(val) => {
                                setSelectedSchoolSlug(val);
                                setSelectedStudentId(undefined);
                            }}
                            className="min-w-[200px]"
                            options={[
                                { value: "", label: "Select School Campus..." },
                                ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                            ]}
                        />
                    </div>
                )}
            </div>

            {needsSchoolSelection && !selectedStudentId ? (
                <div className="bg-white border border-light-border rounded-xl p-12 text-center space-y-2">
                    <Building2 size={28} className="mx-auto text-black/30" />
                    <p className="text-sm font-bold text-black">Select a School First</p>
                    <p className="text-xs text-black/50">
                        Choose a school campus from the dropdown above to search students and collect fees.
                    </p>
                </div>
            ) : (
                <>
                    {/* Student Search Bar */}
                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <StudentFeeLookup
                            instituteId={activeSchoolId}
                            selectedStudentId={selectedStudentId}
                            onSelectStudent={(id) => setSelectedStudentId(id)}
                            disabled={!activeSchoolId}
                        />
                        {selectedStudentId && (
                            <button
                                type="button"
                                onClick={() => setSelectedStudentId(undefined)}
                                className="h-9 px-3 rounded-lg border border-light-border text-xs font-semibold hover:bg-neutral-50 cursor-pointer shrink-0"
                            >
                                Clear Student / Show All Invoices
                            </button>
                        )}
                    </div>

                    {/* Selected Student Fee Workspace */}
                    {selectedStudentId ? (
                        studentLoading ? (
                            <div className="py-16 flex flex-col items-center gap-2 text-xs text-black/50 bg-white rounded-xl border border-light-border">
                                <Loader2 size={20} className="animate-spin" />
                                Loading student fee account...
                            </div>
                        ) : !studentOverview ? (
                            <div className="py-12 text-center text-xs text-rose-600 bg-white rounded-xl border border-light-border">
                                Student fee profile could not be loaded.
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {/* Student Banner */}
                                <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-base font-bold text-black">
                                                {studentOverview.student.firstName}{" "}
                                                {studentOverview.student.lastName}
                                            </h2>
                                            <DataTableStatusBadge
                                                status={
                                                    studentOverview.summary.isCleared
                                                        ? "Fees Cleared"
                                                        : studentOverview.summary.totalBalance > 0
                                                          ? "Balance Pending"
                                                          : "No Invoices"
                                                }
                                                variant={
                                                    studentOverview.summary.isCleared
                                                        ? "active"
                                                        : studentOverview.summary.totalBalance > 0
                                                          ? "warning"
                                                          : "neutral"
                                                }
                                            />
                                        </div>
                                        <p className="text-xs text-black/55 tabular-nums mt-0.5">
                                            Class {studentOverview.student.className || "—"}
                                            {studentOverview.student.sectionName
                                                ? ` • Sec ${studentOverview.student.sectionName}`
                                                : ""}
                                            {studentOverview.student.admissionNo
                                                ? ` • Adm #${studentOverview.student.admissionNo}`
                                                : ""}
                                            {studentOverview.student.primaryPhone
                                                ? ` • Parent: ${studentOverview.student.primaryPhone}`
                                                : ""}
                                        </p>
                                    </div>

                                    {/* Quick Assign / Generate Controls */}
                                    <CanAccess permission="fees.create">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {studentOverview.assignments.length === 0 &&
                                                activeYearId && (
                                                    <button
                                                        type="button"
                                                        onClick={handleAssignCompulsory}
                                                        disabled={assignFees.isPending}
                                                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                                    >
                                                        <Plus size={13} /> Assign Compulsory Fees
                                                    </button>
                                                )}
                                            <Select
                                                size="sm"
                                                value={selectedInstallmentId}
                                                onChange={setSelectedInstallmentId}
                                                options={[
                                                    { value: "", label: "Select installment..." },
                                                    ...installments.map((inst) => ({ value: inst.id, label: `#${inst.installmentNumber}${inst.installmentName}` }))
                                                ]}
                                            />
                                            <button
                                                type="button"
                                                disabled={
                                                    !selectedInstallmentId ||
                                                    generateInvoice.isPending
                                                }
                                                onClick={handleGenerateInvoice}
                                                className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                            >
                                                <Plus size={13} /> Generate Invoice
                                            </button>
                                        </div>
                                    </CanAccess>
                                </div>

                                {/* Summary KPIs */}
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                            Total Billed
                                        </p>
                                        <p className="text-xl font-bold text-black mt-1 tabular-nums">
                                            {formatINR(studentOverview.summary.totalBilled)}
                                        </p>
                                    </div>
                                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                            Total Paid
                                        </p>
                                        <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                                            {formatINR(studentOverview.summary.totalPaid)}
                                        </p>
                                    </div>
                                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                            Remaining Balance
                                        </p>
                                        <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                                            {formatINR(studentOverview.summary.totalBalance)}
                                        </p>
                                    </div>
                                    <div className="bg-white border border-light-border rounded-xl p-4 shadow-xs">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-black/45">
                                            Est. Late Fine
                                        </p>
                                        <p className="text-xl font-bold text-amber-700 mt-1 tabular-nums">
                                            {formatINR(
                                                studentOverview.summary.totalAdditionalSuggestedFine
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Invoices Table */}
                                <div className="space-y-2.5">
                                    <h3 className="text-sm font-bold text-black flex items-center gap-1.5">
                                        <IndianRupee size={14} /> Student Invoices
                                    </h3>
                                    <InvoicesTable
                                        invoices={studentOverview.invoices}
                                        onCollect={(inv) => setCollectInvoice(inv)}
                                        onWaive={(inv) => setWaiverInvoice(inv)}
                                    />
                                </div>

                                {/* Payment History */}
                                <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-3">
                                    <h3 className="text-sm font-bold text-black flex items-center gap-1.5">
                                        <Receipt size={14} /> Payment History & Receipts
                                    </h3>
                                    {studentOverview.transactions.length === 0 ? (
                                        <p className="text-xs text-black/45 py-4">
                                            No payments recorded for this student yet.
                                        </p>
                                    ) : (
                                        <div className="overflow-x-auto border border-light-border rounded-lg">
                                            <table className="w-full text-xs">
                                                <thead>
                                                    <tr className="bg-neutral-50 border-b border-light-border text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                                        <th className="px-3.5 py-2.5 whitespace-nowrap">
                                                            Receipt No
                                                        </th>
                                                        <th className="px-3.5 py-2.5 whitespace-nowrap">
                                                            Invoice
                                                        </th>
                                                        <th className="px-3.5 py-2.5 whitespace-nowrap">
                                                            Date
                                                        </th>
                                                        <th className="px-3.5 py-2.5 whitespace-nowrap">
                                                            Mode
                                                        </th>
                                                        <th className="px-3.5 py-2.5 text-right whitespace-nowrap">
                                                            Amount
                                                        </th>
                                                        <th className="px-3.5 py-2.5 text-center whitespace-nowrap">
                                                            Status
                                                        </th>
                                                        <th className="px-3.5 py-2.5 text-right whitespace-nowrap">
                                                            Actions
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-light-border">
                                                    {studentOverview.transactions.map((tx) => {
                                                        const meta = getTransactionStatusMeta(
                                                            tx.status
                                                        );
                                                        return (
                                                            <tr key={tx.id}>
                                                                <td className="px-3.5 py-2.5 font-semibold tabular-nums whitespace-nowrap">
                                                                    {tx.receiptNo || tx.transactionId}
                                                                </td>
                                                                <td className="px-3.5 py-2.5 text-black/65 tabular-nums whitespace-nowrap">
                                                                    {tx.invoiceNo}
                                                                </td>
                                                                <td className="px-3.5 py-2.5 text-black/65 tabular-nums whitespace-nowrap">
                                                                    {formatFinanceDate(
                                                                        tx.transactionDate
                                                                    )}
                                                                </td>
                                                                <td className="px-3.5 py-2.5 text-black/75 whitespace-nowrap">
                                                                    {tx.paymentMode.replace(/_/g, " ")}
                                                                </td>
                                                                <td className="px-3.5 py-2.5 text-right font-bold tabular-nums whitespace-nowrap">
                                                                    {formatINR(tx.amount)}
                                                                </td>
                                                                <td className="px-3.5 py-2.5 text-center">
                                                                    <DataTableStatusBadge
                                                                        status={meta.label}
                                                                        variant={meta.variant}
                                                                    />
                                                                </td>
                                                                <td className="px-3.5 py-2.5 text-right whitespace-nowrap space-x-2">
                                                                    {tx.receiptNo && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                setReceiptNo(
                                                                                    tx.receiptNo
                                                                                )
                                                                            }
                                                                            className="px-2 py-1 rounded border border-light-border hover:bg-neutral-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                                                        >
                                                                            <Receipt size={12} />{" "}
                                                                            Receipt
                                                                        </button>
                                                                    )}
                                                                    <CanAccess permission="fees.refund">
                                                                        {tx.status === "SUCCESS" && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    setRefundTx(tx)
                                                                                }
                                                                                className="px-2 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                                                            >
                                                                                <RotateCcw
                                                                                    size={12}
                                                                                />{" "}
                                                                                Refund
                                                                            </button>
                                                                        )}
                                                                    </CanAccess>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    ) : (
                        /* All Recent Invoices View */
                        <div className="space-y-4">
                            <h2 className="text-sm font-bold text-black">
                                Recent Invoices
                            </h2>

                            <InvoicesTable
                                invoices={invoicesRes?.data || []}
                                isLoading={invoicesLoading}
                                showStudentColumn
                                searchPlaceholder="Search invoice #, student, or installment..."
                                toolbarExtra={
                                    <Select
                                        size="sm"
                                        value={statusFilter}
                                        onChange={(val) => {
                                            setStatusFilter(val);
                                            setPage(1);
                                        }}
                                        options={[
                                            ...INVOICE_STATUS_FILTER_OPTIONS.map((opt) => ({ value: opt.value, label: String(opt.label) }))
                                        ]}
                                    />
                                }
                                serverSide={{
                                    enabled: true,
                                    page: invoicePagination.page,
                                    pageSize: invoicePagination.limit,
                                    totalItems: invoicePagination.total,
                                    totalPages: invoicePagination.totalPages,
                                    searchQuery: searchFilter,
                                    isFetching: invoicesFetching,
                                    onPageChange: setPage,
                                    onPageSizeChange: (newSize) => {
                                        setPageSize(newSize);
                                        setPage(1);
                                    },
                                    onSearchChange: (val) => {
                                        setSearchFilter(val);
                                        setPage(1);
                                    },
                                    onResetFilters: () => {
                                        setSearchFilter("");
                                        setStatusFilter("ALL");
                                        setPage(1);
                                    }
                                }}
                                onCollect={(inv) => setCollectInvoice(inv)}
                                onWaive={(inv) => setWaiverInvoice(inv)}
                            />
                            {classes.length === 0 && (
                                <p className="text-[11px] text-black/45 flex items-center gap-1">
                                    <AlertCircle size={12} /> Configure fee heads, structures, and installments in Fee Structure before generating invoices.
                                </p>
                            )}
                            {invoicesRes && invoicesRes.data.some((i) => i.status === "PAID") && (
                                <p className="text-[11px] text-emerald-700 flex items-center gap-1">
                                    <CheckCircle2 size={12} /> Invoices remain Partial until the entire balance (including any applied late fine) reaches ₹0.
                                </p>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* Drawers & Modals */}
            <CollectPaymentDrawer
                open={Boolean(collectInvoice)}
                invoice={collectInvoice}
                instituteId={effectiveInstId}
                onClose={() => setCollectInvoice(null)}
                onSuccessReceipt={(rcp) => setReceiptNo(rcp)}
            />

            <ApplyWaiverDrawer
                open={Boolean(waiverInvoice)}
                invoice={waiverInvoice}
                instituteId={effectiveInstId}
                onClose={() => setWaiverInvoice(null)}
            />

            <RefundPaymentDrawer
                open={Boolean(refundTx)}
                transaction={refundTx}
                instituteId={effectiveInstId}
                onClose={() => setRefundTx(null)}
            />

            <ReceiptPrintModal
                receiptNo={receiptNo}
                instituteId={effectiveInstId}
                onClose={() => setReceiptNo(null)}
            />
        </div>
    );
}

export default function CollectFeesPage() {
    return (
        <RouteGuard permission="fees.view">
            <CollectFeesContent />
        </RouteGuard>
    );
}
