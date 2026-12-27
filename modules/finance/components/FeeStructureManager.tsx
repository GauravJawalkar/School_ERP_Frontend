"use client";

import React, { useMemo, useState } from "react";
import { Plus, Trash2, Pencil, Layers, CalendarClock, ReceiptText, Loader2 } from "lucide-react";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { usePermission } from "@/hooks/usePermission";
import {
    DEFAULT_LATE_FINE_PER_DAY,
    FEE_FREQUENCY_OPTIONS,
    FEE_TYPE_OPTIONS
} from "../constants/finance.constants";
import {
    feeHeadFormSchema,
    feeStructureFormSchema,
    formatFinanceDate,
    formatFrequencyLabel,
    formatINR,
    installmentFormSchema
} from "../lib/finance.utils";
import type {
    BulkGenerateResult,
    FeeFrequency,
    FeeHead,
    FeeInstallment,
    FeeStructure,
    FeeType
} from "../types/finance.types";
import {
    useFeeHeads,
    useFeeStructures,
    useFinanceMutations,
    useInstallments
} from "../hooks/useFinance";

interface FeeStructureManagerProps {
    instituteId: number;
    classes: Array<{ id: number; className: string; academicYearId: number; sections?: Array<{ id: number; name: string }> }>;
    academicYears: Array<{ id: number; name: string; isActive: boolean }>;
}

type ActiveTab = "heads" | "structures" | "installments";

export default function FeeStructureManager({
    instituteId,
    classes,
    academicYears
}: FeeStructureManagerProps) {
    const { can } = usePermission();
    const canCreate = can("fees.create");
    const canUpdate = can("fees.update");

    const [activeTab, setActiveTab] = useState<ActiveTab>("structures");
    const [filterYearId, setFilterYearId] = useState<string>("");
    const [filterClassId, setFilterClassId] = useState<string>("");

    const { data: feeHeads = [], isLoading: headsLoading } = useFeeHeads(instituteId);
    const { data: feeStructures = [], isLoading: structuresLoading } = useFeeStructures({
        instituteId,
        academicYearId: filterYearId ? Number(filterYearId) : undefined,
        classId: filterClassId ? Number(filterClassId) : undefined
    });
    const { data: installments = [], isLoading: installmentsLoading } = useInstallments({
        instituteId,
        academicYearId: filterYearId ? Number(filterYearId) : undefined
    });

    const {
        createFeeHead,
        createFeeStructure,
        updateFeeStructure,
        deleteFeeStructure,
        createInstallment,
        updateInstallment,
        bulkGenerateInvoices
    } = useFinanceMutations();

    // Modal states
    const [showHeadModal, setShowHeadModal] = useState(false);
    const [showStructureModal, setShowStructureModal] = useState(false);
    const [editingStructure, setEditingStructure] = useState<FeeStructure | null>(null);
    const [showInstallmentModal, setShowInstallmentModal] = useState(false);
    const [editingInstallment, setEditingInstallment] = useState<FeeInstallment | null>(null);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [bulkResult, setBulkResult] = useState<BulkGenerateResult | null>(null);

    // Fee Head form state
    const [headForm, setHeadForm] = useState({
        feeName: "",
        feeType: "ACADEMIC" as FeeType,
        ledgerName: "",
        description: "",
        taxPercentage: "0",
        isRefundable: false
    });
    const [headError, setHeadError] = useState<string | null>(null);

    // Structure form state
    const defaultYearId = useMemo(
        () => String(academicYears.find((y) => y.isActive)?.id || academicYears[0]?.id || ""),
        [academicYears]
    );
    const [structForm, setStructForm] = useState({
        academicYearId: "",
        classId: "",
        feeHeadId: "",
        amount: "",
        frequency: "QUARTERLY" as FeeFrequency,
        isCompulsory: true,
        dueDay: ""
    });
    const [structError, setStructError] = useState<string | null>(null);

    // Installment form state
    const [instForm, setInstForm] = useState({
        academicYearId: "",
        name: "",
        installmentNumber: "1",
        dueDate: "",
        lateFeeStartDate: "",
        finePerDay: String(DEFAULT_LATE_FINE_PER_DAY),
        maxFine: "",
        description: ""
    });
    const [instError, setInstError] = useState<string | null>(null);

    // Bulk generate form state
    const [bulkForm, setBulkForm] = useState({
        academicYearId: "",
        classId: "",
        sectionId: "",
        installmentId: ""
    });
    const [bulkError, setBulkError] = useState<string | null>(null);

    const headColumns: DataTableColumn<FeeHead>[] = useMemo(
        () => [
            {
                id: "feeName",
                header: "Fee Head",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "feeName",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">{row.feeName}</span>
                        {row.description && (
                            <span className="text-[10px] text-black/45 block truncate max-w-xs">
                                {row.description}
                            </span>
                        )}
                    </div>
                )
            },
            {
                id: "feeType",
                header: "Type",
                align: "center",
                accessorKey: "feeType",
                cell: ({ row }) => (
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border border-light-border bg-neutral-50 text-black/75 whitespace-nowrap">
                        {row.feeType}
                    </span>
                )
            },
            {
                id: "taxPercentage",
                header: "Tax (%)",
                align: "right",
                accessorKey: "taxPercentage",
                cell: ({ row }) => (
                    <span className="tabular-nums font-medium text-black/75">
                        {Number(row.taxPercentage || 0).toFixed(2)}%
                    </span>
                )
            },
            {
                id: "isRefundable",
                header: "Refundable",
                align: "center",
                cell: ({ row }) => (
                    <DataTable.StatusBadge
                        status={row.isRefundable ? "Yes" : "No"}
                        variant={row.isRefundable ? "active" : "neutral"}
                    />
                )
            }
        ],
        []
    );

    const structureColumns: DataTableColumn<FeeStructure>[] = useMemo(
        () => [
            {
                id: "className",
                header: "Class",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "className",
                cell: ({ row }) => (
                    <span className="font-bold text-black whitespace-nowrap">
                        Class {row.className}
                    </span>
                )
            },
            {
                id: "feeName",
                header: "Fee Head",
                sortable: true,
                accessorKey: "feeName",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-semibold text-black block">{row.feeName}</span>
                        <span className="text-[10px] text-black/45 block">{row.academicYearName}</span>
                    </div>
                )
            },
            {
                id: "frequency",
                header: "Frequency",
                align: "center",
                accessorKey: "frequency",
                cell: ({ row }) => (
                    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border border-light-border bg-neutral-50 text-black/75 whitespace-nowrap">
                        {formatFrequencyLabel(row.frequency)}
                    </span>
                )
            },
            {
                id: "amount",
                header: "Amount",
                align: "right",
                sortable: true,
                accessorFn: (row) => Number(row.amount),
                cell: ({ row }) => (
                    <span className="font-bold text-black tabular-nums whitespace-nowrap">
                        {formatINR(row.amount)}
                    </span>
                )
            },
            {
                id: "isCompulsory",
                header: "Compulsory",
                align: "center",
                cell: ({ row }) => (
                    <DataTable.StatusBadge
                        status={row.isCompulsory ? "Required" : "Optional"}
                        variant={row.isCompulsory ? "active" : "neutral"}
                    />
                )
            }
        ],
        []
    );

    const installmentColumns: DataTableColumn<FeeInstallment>[] = useMemo(
        () => [
            {
                id: "installmentName",
                header: "Installment",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "installmentName",
                cell: ({ row }) => (
                    <div className="whitespace-nowrap">
                        <span className="font-bold text-black block">
                            #{row.installmentNumber} — {row.installmentName}
                        </span>
                        <span className="text-[10px] text-black/45 block">
                            {row.academicYearName}
                        </span>
                    </div>
                )
            },
            {
                id: "dueDate",
                header: "Due Date",
                sortable: true,
                accessorKey: "dueDate",
                cell: ({ row }) => (
                    <span className="tabular-nums font-medium text-black/80 whitespace-nowrap">
                        {formatFinanceDate(row.dueDate)}
                    </span>
                )
            },
            {
                id: "lateFeeStartDate",
                header: "Fine Starts",
                accessorKey: "lateFeeStartDate",
                cell: ({ row }) => (
                    <span className="tabular-nums text-black/60 whitespace-nowrap">
                        {row.lateFeeStartDate
                            ? formatFinanceDate(row.lateFeeStartDate)
                            : formatFinanceDate(row.dueDate)}
                    </span>
                )
            },
            {
                id: "finePerDay",
                header: "Fine / Day",
                align: "right",
                accessorKey: "finePerDay",
                cell: ({ row }) => (
                    <span className="font-semibold text-amber-800 tabular-nums whitespace-nowrap">
                        {formatINR(row.finePerDay ?? DEFAULT_LATE_FINE_PER_DAY)}/day
                    </span>
                )
            },
            {
                id: "maxFine",
                header: "Max Fine Cap",
                align: "right",
                accessorKey: "maxFine",
                cell: ({ row }) => (
                    <span className="tabular-nums text-black/65 whitespace-nowrap">
                        {row.maxFine ? formatINR(row.maxFine) : "No cap"}
                    </span>
                )
            }
        ],
        []
    );

    const handleCreateHead = async (e: React.FormEvent) => {
        e.preventDefault();
        setHeadError(null);
        const parsed = feeHeadFormSchema.safeParse(headForm);
        if (!parsed.success) {
            setHeadError(parsed.error.issues[0]?.message || "Invalid fee head details");
            return;
        }
        try {
            await createFeeHead.mutateAsync({ ...parsed.data, instituteId });
            setShowHeadModal(false);
            setHeadForm({
                feeName: "",
                feeType: "ACADEMIC",
                ledgerName: "",
                description: "",
                taxPercentage: "0",
                isRefundable: false
            });
        } catch {}
    };

    const handleSaveStructure = async (e: React.FormEvent) => {
        e.preventDefault();
        setStructError(null);
        if (editingStructure) {
            const amountNum = Number(structForm.amount);
            if (!amountNum || amountNum <= 0) {
                setStructError("Amount must be greater than 0");
                return;
            }
            try {
                await updateFeeStructure.mutateAsync({
                    id: editingStructure.id,
                    payload: {
                        amount: amountNum,
                        frequency: structForm.frequency,
                        isCompulsory: structForm.isCompulsory,
                        dueDay: structForm.dueDay ? Number(structForm.dueDay) : null
                    }
                });
                setShowStructureModal(false);
                setEditingStructure(null);
            } catch {}
            return;
        }

        const parsed = feeStructureFormSchema.safeParse(structForm);
        if (!parsed.success) {
            setStructError(parsed.error.issues[0]?.message || "Invalid fee structure details");
            return;
        }
        try {
            await createFeeStructure.mutateAsync({
                ...parsed.data,
                dueDay: parsed.data.dueDay ? Number(parsed.data.dueDay) : null,
                instituteId
            });
            setShowStructureModal(false);
        } catch {}
    };

    const handleSaveInstallment = async (e: React.FormEvent) => {
        e.preventDefault();
        setInstError(null);
        const parsed = installmentFormSchema.safeParse({
            ...instForm,
            academicYearId: editingInstallment?.academicYearId || instForm.academicYearId,
            installmentNumber: editingInstallment?.installmentNumber || instForm.installmentNumber
        });
        if (!parsed.success) {
            setInstError(parsed.error.issues[0]?.message || "Invalid installment details");
            return;
        }
        const maxFineVal =
            parsed.data.maxFine !== "" && parsed.data.maxFine !== undefined
                ? Number(parsed.data.maxFine)
                : null;
        try {
            if (editingInstallment) {
                await updateInstallment.mutateAsync({
                    id: editingInstallment.id,
                    payload: {
                        name: parsed.data.name,
                        dueDate: parsed.data.dueDate,
                        lateFeeStartDate: parsed.data.lateFeeStartDate || null,
                        finePerDay: parsed.data.finePerDay,
                        maxFine: maxFineVal,
                        description: parsed.data.description || null
                    }
                });
            } else {
                await createInstallment.mutateAsync({
                    ...parsed.data,
                    lateFeeStartDate: parsed.data.lateFeeStartDate || null,
                    maxFine: maxFineVal,
                    description: parsed.data.description || null,
                    instituteId
                });
            }
            setShowInstallmentModal(false);
            setEditingInstallment(null);
        } catch {}
    };

    const handleBulkGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setBulkError(null);
        if (!bulkForm.academicYearId || !bulkForm.classId || !bulkForm.installmentId) {
            setBulkError("Select academic year, class, and installment");
            return;
        }
        try {
            const res = await bulkGenerateInvoices.mutateAsync({
                academicYearId: Number(bulkForm.academicYearId),
                classId: Number(bulkForm.classId),
                installmentId: Number(bulkForm.installmentId),
                sectionId: bulkForm.sectionId ? Number(bulkForm.sectionId) : null,
                instituteId
            });
            setBulkResult(res);
        } catch {}
    };

    const selectedBulkClass = classes.find((c) => String(c.id) === bulkForm.classId);
    const bulkInstallments = installments.filter(
        (i) => !bulkForm.academicYearId || String(i.academicYearId) === bulkForm.academicYearId
    );

    return (
        <div className="space-y-5">
            {/* Tabs & Actions Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex bg-neutral-100 p-1 rounded-xl border border-light-border w-fit">
                    {[
                        { id: "structures", label: "Class Structures", icon: Layers },
                        { id: "heads", label: "Fee Heads", icon: ReceiptText },
                        { id: "installments", label: "Installments & Fine", icon: CalendarClock }
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id as ActiveTab)}
                                className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                                    active
                                        ? "bg-white text-black shadow-xs border border-light-border"
                                        : "text-black/55 hover:text-black"
                                }`}
                            >
                                <Icon size={13} /> {tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {canCreate && (
                        <button
                            type="button"
                            onClick={() => {
                                setBulkResult(null);
                                setBulkError(null);
                                setBulkForm({
                                    academicYearId: filterYearId || defaultYearId,
                                    classId: "",
                                    sectionId: "",
                                    installmentId: ""
                                });
                                setShowBulkModal(true);
                            }}
                            className="h-9 px-3.5 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 transition cursor-pointer whitespace-nowrap"
                        >
                            Bulk Generate Invoices
                        </button>
                    )}

                    {canCreate && activeTab === "heads" && (
                        <button
                            type="button"
                            onClick={() => {
                                setHeadError(null);
                                setShowHeadModal(true);
                            }}
                            className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                            <Plus size={14} /> Add Fee Head
                        </button>
                    )}

                    {canCreate && activeTab === "structures" && (
                        <button
                            type="button"
                            onClick={() => {
                                setEditingStructure(null);
                                setStructError(null);
                                setStructForm({
                                    academicYearId: filterYearId || defaultYearId,
                                    classId: filterClassId || "",
                                    feeHeadId: feeHeads[0]?.id ? String(feeHeads[0].id) : "",
                                    amount: "",
                                    frequency: "QUARTERLY",
                                    isCompulsory: true,
                                    dueDay: ""
                                });
                                setShowStructureModal(true);
                            }}
                            className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                            <Plus size={14} /> Add Fee Structure
                        </button>
                    )}

                    {canCreate && activeTab === "installments" && (
                        <button
                            type="button"
                            onClick={() => {
                                setEditingInstallment(null);
                                setInstError(null);
                                setInstForm({
                                    academicYearId: filterYearId || defaultYearId,
                                    name: "",
                                    installmentNumber: String(installments.length + 1),
                                    dueDate: "",
                                    lateFeeStartDate: "",
                                    finePerDay: String(DEFAULT_LATE_FINE_PER_DAY),
                                    maxFine: "",
                                    description: ""
                                });
                                setShowInstallmentModal(true);
                            }}
                            className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                            <Plus size={14} /> Add Installment
                        </button>
                    )}
                </div>
            </div>

            {/* Filters for Structures & Installments */}
            {activeTab !== "heads" && (
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value={filterYearId}
                        onChange={(e) => setFilterYearId(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-2 focus:ring-black/10"
                    >
                        <option value="">All Academic Years</option>
                        {academicYears.map((y) => (
                            <option key={y.id} value={y.id}>
                                {y.name} {y.isActive ? "(Active)" : ""}
                            </option>
                        ))}
                    </select>
                    {activeTab === "structures" && (
                        <select
                            value={filterClassId}
                            onChange={(e) => setFilterClassId(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-2 focus:ring-black/10"
                        >
                            <option value="">All Classes</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    Class {c.className}
                                </option>
                            ))}
                        </select>
                    )}
                    {activeTab === "installments" && (
                        <p className="text-[11px] text-black/50">
                            Default late fine is <span className="font-semibold text-black">₹{DEFAULT_LATE_FINE_PER_DAY}/day</span>. Edit any installment to customize rate or max cap.
                        </p>
                    )}
                </div>
            )}

            {/* Active Tab Table */}
            {activeTab === "heads" && (
                <DataTable<FeeHead>
                    tableId="finance-fee-heads"
                    data={feeHeads}
                    columns={headColumns}
                    isLoading={headsLoading}
                    getRowId={(r) => `fh-${r.id}`}
                    emptyState={{ title: "No fee heads configured yet.", description: "Create Tuition Fee, Transport Fee, etc." }}
                />
            )}

            {activeTab === "structures" && (
                <DataTable<FeeStructure>
                    tableId="finance-fee-structures"
                    data={feeStructures}
                    columns={structureColumns}
                    isLoading={structuresLoading}
                    getRowId={(r) => `fs-${r.id}`}
                    actions={
                        canUpdate
                            ? (row) => [
                                  {
                                      label: "Edit",
                                      icon: <Pencil size={14} />,
                                      onClick: () => {
                                          setEditingStructure(row);
                                          setStructError(null);
                                          setStructForm({
                                              academicYearId: String(row.academicYearId),
                                              classId: String(row.classId),
                                              feeHeadId: String(row.feeHeadId),
                                              amount: String(row.amount),
                                              frequency: row.frequency,
                                              isCompulsory: Boolean(row.isCompulsory),
                                              dueDay: row.dueDay ? String(row.dueDay) : ""
                                          });
                                          setShowStructureModal(true);
                                      }
                                  },
                                  {
                                      label: "Delete",
                                      icon: <Trash2 size={14} />,
                                      variant: "destructive",
                                      onClick: () => {
                                          if (
                                              window.confirm(
                                                  `Delete "${row.feeName}" for Class ${row.className}?`
                                              )
                                          ) {
                                              deleteFeeStructure.mutate(row.id);
                                          }
                                      }
                                  }
                              ]
                            : undefined
                    }
                    emptyState={{ title: "No fee structures configured yet." }}
                />
            )}

            {activeTab === "installments" && (
                <DataTable<FeeInstallment>
                    tableId="finance-installments"
                    data={installments}
                    columns={installmentColumns}
                    isLoading={installmentsLoading}
                    getRowId={(r) => `inst-${r.id}`}
                    actions={
                        canUpdate
                            ? (row) => [
                                  {
                                      label: "Edit Fine & Dates",
                                      icon: <Pencil size={14} />,
                                      onClick: () => {
                                          setEditingInstallment(row);
                                          setInstError(null);
                                          setInstForm({
                                              academicYearId: String(row.academicYearId),
                                              name: row.installmentName,
                                              installmentNumber: String(row.installmentNumber),
                                              dueDate: row.dueDate ? String(row.dueDate).slice(0, 10) : "",
                                              lateFeeStartDate: row.lateFeeStartDate
                                                  ? String(row.lateFeeStartDate).slice(0, 10)
                                                  : "",
                                              finePerDay: String(
                                                  row.finePerDay ?? DEFAULT_LATE_FINE_PER_DAY
                                              ),
                                              maxFine: row.maxFine ? String(row.maxFine) : "",
                                              description: row.description || ""
                                          });
                                          setShowInstallmentModal(true);
                                      }
                                  }
                              ]
                            : undefined
                    }
                    emptyState={{ title: "No installments created yet.", description: "Add quarterly, half-yearly, or annual schedules." }}
                />
            )}

            {/* Drawer: Add Fee Head */}
            <SlideOverDrawer
                isOpen={showHeadModal}
                onClose={() => setShowHeadModal(false)}
                title="Add Fee Head"
                subtitle="Define a fee component such as tuition, transport, or exam fee"
                icon={<ReceiptText size={15} />}
                onSubmit={handleCreateHead}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowHeadModal(false)}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createFeeHead.isPending}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {createFeeHead.isPending && <Loader2 size={13} className="animate-spin" />}
                            Save Fee Head
                        </button>
                    </>
                }
            >
                <div className="space-y-4 text-xs">
                    <div>
                        <label className="font-semibold block mb-1.5">Fee Name *</label>
                        <input
                            type="text"
                            value={headForm.feeName}
                            onChange={(e) => setHeadForm({ ...headForm, feeName: e.target.value })}
                            placeholder="e.g. Tuition Fee"
                            className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Fee Type *</label>
                            <select
                                value={headForm.feeType}
                                onChange={(e) => setHeadForm({ ...headForm, feeType: e.target.value as FeeType })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                {FEE_TYPE_OPTIONS.map((t) => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Tax (%)</label>
                            <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={headForm.taxPercentage}
                                onChange={(e) => setHeadForm({ ...headForm, taxPercentage: e.target.value })}
                                className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Description</label>
                        <input
                            type="text"
                            value={headForm.description}
                            onChange={(e) => setHeadForm({ ...headForm, description: e.target.value })}
                            placeholder="Optional description"
                            className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer pt-1">
                        <input
                            type="checkbox"
                            checked={headForm.isRefundable}
                            onChange={(e) => setHeadForm({ ...headForm, isRefundable: e.target.checked })}
                            className="accent-black"
                        />
                        Refundable (e.g. caution deposit)
                    </label>
                    {headError && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                            {headError}
                        </div>
                    )}
                </div>
            </SlideOverDrawer>

            {/* Drawer: Add/Edit Fee Structure */}
            <SlideOverDrawer
                isOpen={showStructureModal}
                onClose={() => setShowStructureModal(false)}
                title={editingStructure ? "Edit Fee Structure" : "Add Class Fee Structure"}
                subtitle="Configure fee amount and billing frequency for a class"
                icon={<Layers size={15} />}
                onSubmit={handleSaveStructure}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowStructureModal(false)}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createFeeStructure.isPending || updateFeeStructure.isPending}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {(createFeeStructure.isPending || updateFeeStructure.isPending) && (
                                <Loader2 size={13} className="animate-spin" />
                            )}
                            {editingStructure ? "Update Structure" : "Save Structure"}
                        </button>
                    </>
                }
            >
                <div className="space-y-4 text-xs">
                    {!editingStructure && (
                        <>
                            <div>
                                <label className="font-semibold block mb-1.5">Academic Year *</label>
                                <select
                                    value={structForm.academicYearId}
                                    onChange={(e) => setStructForm({ ...structForm, academicYearId: e.target.value })}
                                    className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                >
                                    <option value="">Select academic year</option>
                                    {academicYears.map((y) => (
                                        <option key={y.id} value={y.id}>{y.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-semibold block mb-1.5">Class *</label>
                                    <select
                                        value={structForm.classId}
                                        onChange={(e) => setStructForm({ ...structForm, classId: e.target.value })}
                                        className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                    >
                                        <option value="">Select class</option>
                                        {classes.map((c) => (
                                            <option key={c.id} value={c.id}>Class {c.className}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="font-semibold block mb-1.5">Fee Head *</label>
                                    <select
                                        value={structForm.feeHeadId}
                                        onChange={(e) => setStructForm({ ...structForm, feeHeadId: e.target.value })}
                                        className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                    >
                                        <option value="">Select fee head</option>
                                        {feeHeads.map((h) => (
                                            <option key={h.id} value={h.id}>{h.feeName}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Amount (₹) *</label>
                            <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={structForm.amount}
                                onChange={(e) => setStructForm({ ...structForm, amount: e.target.value })}
                                className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Frequency *</label>
                            <select
                                value={structForm.frequency}
                                onChange={(e) => setStructForm({ ...structForm, frequency: e.target.value as FeeFrequency })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                {FEE_FREQUENCY_OPTIONS.map((f) => (
                                    <option key={f.value} value={f.value}>{f.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer pt-1">
                        <input
                            type="checkbox"
                            checked={structForm.isCompulsory}
                            onChange={(e) => setStructForm({ ...structForm, isCompulsory: e.target.checked })}
                            className="accent-black"
                        />
                        Compulsory for all students in this class
                    </label>
                    {structError && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                            {structError}
                        </div>
                    )}
                </div>
            </SlideOverDrawer>

            {/* Drawer: Add/Edit Installment */}
            <SlideOverDrawer
                isOpen={showInstallmentModal}
                onClose={() => setShowInstallmentModal(false)}
                title={editingInstallment ? "Edit Installment & Late Fine" : "Add Fee Installment"}
                subtitle={`Default late fine is ₹${DEFAULT_LATE_FINE_PER_DAY}/day — customize per school`}
                icon={<CalendarClock size={15} />}
                onSubmit={handleSaveInstallment}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowInstallmentModal(false)}
                            className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createInstallment.isPending || updateInstallment.isPending}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {(createInstallment.isPending || updateInstallment.isPending) && (
                                <Loader2 size={13} className="animate-spin" />
                            )}
                            {editingInstallment ? "Update Installment" : "Save Installment"}
                        </button>
                    </>
                }
            >
                <div className="space-y-4 text-xs">
                    {!editingInstallment && (
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="font-semibold block mb-1.5">Academic Year *</label>
                                <select
                                    value={instForm.academicYearId}
                                    onChange={(e) => setInstForm({ ...instForm, academicYearId: e.target.value })}
                                    className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                >
                                    <option value="">Select year</option>
                                    {academicYears.map((y) => (
                                        <option key={y.id} value={y.id}>{y.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="font-semibold block mb-1.5">Installment # *</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={instForm.installmentNumber}
                                    onChange={(e) => setInstForm({ ...instForm, installmentNumber: e.target.value })}
                                    className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                                />
                            </div>
                        </div>
                    )}
                    <div>
                        <label className="font-semibold block mb-1.5">Installment Name *</label>
                        <input
                            type="text"
                            value={instForm.name}
                            onChange={(e) => setInstForm({ ...instForm, name: e.target.value })}
                            placeholder="e.g. Quarter 1 (Apr - Jun)"
                            className="w-full h-10 px-3 rounded-lg border border-light-border focus:outline-none focus:ring-2 focus:ring-black/10"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Due Date *</label>
                            <input
                                type="date"
                                value={instForm.dueDate}
                                onChange={(e) => setInstForm({ ...instForm, dueDate: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Late Fine Start Date</label>
                            <input
                                type="date"
                                value={instForm.lateFeeStartDate}
                                onChange={(e) => setInstForm({ ...instForm, lateFeeStartDate: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="font-semibold block mb-1.5">Fine Per Day (₹)</label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={instForm.finePerDay}
                                onChange={(e) => setInstForm({ ...instForm, finePerDay: e.target.value })}
                                className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                            <p className="text-[10px] text-black/45 mt-1">Default ₹{DEFAULT_LATE_FINE_PER_DAY}/day</p>
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Max Fine Cap (₹)</label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={instForm.maxFine}
                                onChange={(e) => setInstForm({ ...instForm, maxFine: e.target.value })}
                                placeholder="Optional cap"
                                className="w-full h-10 px-3 rounded-lg border border-light-border tabular-nums focus:outline-none focus:ring-2 focus:ring-black/10"
                            />
                        </div>
                    </div>
                    {instError && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                            {instError}
                        </div>
                    )}
                </div>
            </SlideOverDrawer>

            {/* Drawer: Bulk Generate Invoices */}
            <SlideOverDrawer
                isOpen={showBulkModal}
                onClose={() => setShowBulkModal(false)}
                title="Bulk Generate Invoices"
                subtitle="Issue installment invoices to an entire class or section"
                icon={<ReceiptText size={15} />}
                onSubmit={bulkResult ? undefined : handleBulkGenerate}
                footer={
                    bulkResult ? (
                        <button
                            type="button"
                            onClick={() => setShowBulkModal(false)}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
                        >
                            Done
                        </button>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => setShowBulkModal(false)}
                                className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={bulkGenerateInvoices.isPending}
                                className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                {bulkGenerateInvoices.isPending && (
                                    <Loader2 size={13} className="animate-spin" />
                                )}
                                Generate Invoices
                            </button>
                        </>
                    )
                }
            >
                {bulkResult ? (
                    <div className="space-y-4 text-xs">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                                <p className="text-[10px] font-bold uppercase text-emerald-700">Generated</p>
                                <p className="text-2xl font-bold text-emerald-800 tabular-nums mt-0.5">{bulkResult.generatedCount}</p>
                            </div>
                            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center">
                                <p className="text-[10px] font-bold uppercase text-amber-700">Skipped</p>
                                <p className="text-2xl font-bold text-amber-800 tabular-nums mt-0.5">{bulkResult.skippedCount}</p>
                            </div>
                        </div>
                        {bulkResult.skipped.length > 0 && (
                            <div className="space-y-2">
                                <p className="font-semibold text-black">Skipped Students</p>
                                <div className="max-h-72 overflow-y-auto border border-light-border rounded-lg divide-y divide-light-border">
                                    {bulkResult.skipped.map((s) => (
                                        <div key={s.studentId} className="px-3.5 py-2.5">
                                            <p className="font-semibold text-black">{s.studentName}</p>
                                            <p className="text-[11px] text-black/55">{s.reason}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4 text-xs">
                        <p className="text-black/60 leading-relaxed">
                            Generates invoices for all active students in the chosen class. Students who already have an invoice for this installment are skipped safely.
                        </p>
                        <div>
                            <label className="font-semibold block mb-1.5">Academic Year *</label>
                            <select
                                value={bulkForm.academicYearId}
                                onChange={(e) => setBulkForm({ ...bulkForm, academicYearId: e.target.value, installmentId: "" })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select academic year</option>
                                {academicYears.map((y) => (
                                    <option key={y.id} value={y.id}>{y.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="font-semibold block mb-1.5">Class *</label>
                                <select
                                    value={bulkForm.classId}
                                    onChange={(e) => setBulkForm({ ...bulkForm, classId: e.target.value, sectionId: "" })}
                                    className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                >
                                    <option value="">Select class</option>
                                    {classes.map((c) => (
                                        <option key={c.id} value={c.id}>Class {c.className}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="font-semibold block mb-1.5">Section (Optional)</label>
                                <select
                                    value={bulkForm.sectionId}
                                    onChange={(e) => setBulkForm({ ...bulkForm, sectionId: e.target.value })}
                                    className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                                >
                                    <option value="">All sections</option>
                                    {(selectedBulkClass?.sections || []).map((s) => (
                                        <option key={s.id} value={s.id}>Sec {s.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="font-semibold block mb-1.5">Installment *</label>
                            <select
                                value={bulkForm.installmentId}
                                onChange={(e) => setBulkForm({ ...bulkForm, installmentId: e.target.value })}
                                className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
                            >
                                <option value="">Select installment</option>
                                {bulkInstallments.map((inst) => (
                                    <option key={inst.id} value={inst.id}>
                                        #{inst.installmentNumber} {inst.installmentName}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {bulkError && (
                            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                                {bulkError}
                            </div>
                        )}
                    </div>
                )}
            </SlideOverDrawer>
        </div>
    );
}
