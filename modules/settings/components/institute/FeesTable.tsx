"use client";

import React, { useMemo, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2, Coins, PlusCircle } from "lucide-react";

import MapClassFeeDrawer from "./MapClassFeeDrawer";
import AddFeeCategoryDrawer from "./AddFeeCategoryDrawer";
import EditClassFeeDrawer from "./EditClassFeeDrawer";
import DeleteFeeStructureDrawer from "./DeleteFeeStructureDrawer";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { Action } from "@/interfaces/interface";
import { FeeStructure } from "../../types/settings.types";

interface FeesTableProps {
    feeStructures: FeeStructure[];
    classes: any[];
    schoolId: number;
    canEdit: boolean;
    refetchSchoolDetails: () => void;
}

export default function FeesTable({
    feeStructures = [],
    classes = [],
    schoolId,
    canEdit,
    refetchSchoolDetails
}: FeesTableProps) {
    // Drawer open/close states
    const [isStructureDrawerOpen, setIsStructureDrawerOpen] = useState(false);
    const [isFeeHeadDrawerOpen, setIsFeeHeadDrawerOpen] = useState(false);
    const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
    const [selectedStructure, setSelectedStructure] = useState<FeeStructure | null>(null);

    // Delete drawer states
    const [isDeleteDrawerOpen, setIsDeleteDrawerOpen] = useState(false);
    const [feeToDelete, setFeeToDelete] = useState<FeeStructure | null>(null);

    // 1. Query: Fetch Fee Heads for this school
    const { data: feeHeads = [], refetch: refetchFeeHeads } = useQuery({
        queryKey: ["getFeeHeadsList", schoolId],
        queryFn: async () => {
            const response = await ApiClient.get(`${BASE_URL}/finance/feeHeads?instituteId=${schoolId}`);
            return response.data?.data || [];
        },
        enabled: !!schoolId
    });

    // 2. Query: Fetch Academic Years for this school
    const { data: academicYears = [] } = useQuery({
        queryKey: ["getAcademicYearsList", schoolId],
        queryFn: async () => {
            const response = await ApiClient.get(`${BASE_URL}/admin/academicYears?instituteId=${schoolId}`);
            return response.data?.data || [];
        },
        enabled: !!schoolId
    });

    // 3. Mutation: Create Fee Head (Category)
    const createFeeHeadMutation = useMutation({
        mutationFn: async (payload: {
            feeName: string;
            feeType: string;
            description: string;
        }) => {
            const response = await ApiClient.post(`${BASE_URL}/finance/createFeeHead`, {
                ...payload,
                instituteId: schoolId
            });
            return response.data;
        },
        onSuccess: () => {
            toast.success("Fee category created successfully");
            refetchFeeHeads();
            setIsFeeHeadDrawerOpen(false);
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.message || "Failed to create fee head");
        }
    });

    // 4. Mutation: Create Fee Structure Mapping
    const createFeeStructureMutation = useMutation({
        mutationFn: async (payload: {
            classId: number;
            feeHeadId: number;
            amount: number;
            frequency: string;
            isCompulsory: boolean;
            dueDay: number | null;
        }) => {
            const response = await ApiClient.post(`${BASE_URL}/finance/createFeeStructure`, {
                ...payload,
                instituteId: schoolId
            });
            return response.data;
        },
        onSuccess: () => {
            toast.success("Fee structure mapped successfully");
            refetchSchoolDetails();
            setIsStructureDrawerOpen(false);
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.message || "Failed to create fee structure mapping");
        }
    });

    // 5. Mutation: Update Fee Structure
    const updateFeeStructureMutation = useMutation({
        mutationFn: async ({ id, payload }: { id: number; payload: any }) => {
            const response = await ApiClient.patch(`${BASE_URL}/finance/feeStructure/${id}`, payload);
            return response.data;
        },
        onSuccess: () => {
            toast.success("Fee structure updated successfully");
            refetchSchoolDetails();
            setIsEditDrawerOpen(false);
            setSelectedStructure(null);
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.message || "Failed to update fee structure");
        }
    });

    // 6. Mutation: Delete Fee Structure
    const deleteFeeStructureMutation = useMutation({
        mutationFn: async (id: number) => {
            const response = await ApiClient.delete(`${BASE_URL}/finance/feeStructure/${id}`);
            return response.data;
        },
        onSuccess: () => {
            toast.success("Fee structure deleted successfully");
            refetchSchoolDetails();
            setIsDeleteDrawerOpen(false);
            setFeeToDelete(null);
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.message || "Failed to delete fee structure");
        }
    });

    const handleCreateFeeHead = (payload: any) => {
        createFeeHeadMutation.mutate(payload);
    };

    const handleCreateFeeStructure = (payload: any) => {
        createFeeStructureMutation.mutate(payload);
    };

    const handleUpdateFeeStructure = (payload: any) => {
        if (!selectedStructure) return;
        updateFeeStructureMutation.mutate({
            id: selectedStructure.id,
            payload
        });
    };

    const triggerDeleteFeeStructure = (fee: FeeStructure) => {
        setFeeToDelete(fee);
        setIsDeleteDrawerOpen(true);
    };

    const handleConfirmDeleteFeeStructure = () => {
        if (!feeToDelete) return;
        deleteFeeStructureMutation.mutate(feeToDelete.id);
    };

    const openEditDrawer = (struct: FeeStructure) => {
        setSelectedStructure(struct);
        setIsEditDrawerOpen(true);
    };

    const columns: DataTableColumn<FeeStructure>[] = useMemo(
        () => [
            {
                id: "category",
                header: "Fee Category",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "feeHeadName",
                cell: ({ row }) => (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-black">
                            {row.feeHeadName || "Unspecified Category"}
                        </span>
                        {row.feeType && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-neutral-100 text-[9px] font-semibold text-neutral-600 uppercase tracking-wide">
                                {row.feeType}
                            </span>
                        )}
                    </div>
                )
            },
            {
                id: "targetClass",
                header: "Target Classroom",
                sortable: true,
                accessorFn: (row) => {
                    const matchedClass = classes.find((c: any) => c.id === row.classId);
                    return matchedClass?.className || "General / Unknown";
                },
                cell: ({ value }) => (
                    <span className="font-semibold text-black/70">Class {value}</span>
                )
            },
            {
                id: "amount",
                header: "Total Amount",
                sortable: true,
                accessorFn: (row) => Number(row.amount),
                cell: ({ row }) => (
                    <span className="font-bold text-black/85 tabular-nums">
                        ₹{Number(row.amount).toLocaleString("en-IN")}
                    </span>
                )
            },
            {
                id: "frequency",
                header: "Due Frequency",
                sortable: true,
                accessorKey: "frequency",
                cell: ({ row }) => (
                    <span className="font-semibold text-black/60 capitalize">
                        {row.frequency.toLowerCase()}
                    </span>
                )
            },
            {
                id: "compulsory",
                header: "Compulsory?",
                sortable: true,
                accessorKey: "isCompulsory",
                cell: ({ row }) => (
                    <DataTable.StatusBadge
                        status={row.isCompulsory ? "Compulsory" : "Optional"}
                        variant={row.isCompulsory ? "active" : "neutral"}
                    />
                )
            },
            {
                id: "dueDay",
                header: "Monthly Due Date",
                sortable: true,
                accessorKey: "dueDay",
                cell: ({ row }) => (
                    <span className="font-semibold text-black/60 tabular-nums">
                        Day {row.dueDay ?? "N/A"}
                    </span>
                )
            }
        ],
        [classes]
    );

    const getRowActions = (fee: FeeStructure): Action[] => [
        {
            label: "Edit Fee Mapping",
            icon: <Pencil size={14} />,
            onClick: () => openEditDrawer(fee)
        },
        {
            label: "Remove Mapping",
            icon: <Trash2 size={14} />,
            danger: true,
            onClick: () => triggerDeleteFeeStructure(fee)
        }
    ];

    return (
        <div className="space-y-4">
            {/* Header / Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-sm font-bold text-black uppercase tracking-wider flex items-center gap-1.5 select-none">
                        <Coins size={14} />
                        Campus Fee Profiles
                    </h2>
                    <p className="text-[11px] text-black/45 font-medium mt-0.5">
                        Configure billing heads, associate compulsory / optional class-level dues, and set due schedules.
                    </p>
                </div>
                {canEdit && (
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                        <button
                            type="button"
                            onClick={() => setIsFeeHeadDrawerOpen(true)}
                            className="h-8 px-3 rounded-lg border border-light-border bg-white hover:bg-neutral-50 font-bold text-xs text-black transition cursor-pointer flex items-center gap-1"
                        >
                            <PlusCircle size={14} />
                            Add Fee Category
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsStructureDrawerOpen(true)}
                            className="h-8 px-3 rounded-lg bg-black text-white hover:bg-black/90 font-bold text-xs transition cursor-pointer flex items-center gap-1"
                        >
                            <Plus size={14} />
                            Map Class Fee
                        </button>
                    </div>
                )}
            </div>

            {/* Fees DataTable */}
            <DataTable<FeeStructure>
                data={feeStructures}
                columns={columns}
                tableId="settings-fees-table"
                getRowId={(row, index) => (row.id ? `fee-${row.id}` : `fee-idx-${index}`)}
                searchPlaceholder="Search fee categories or classes..."
                searchFn={(row, query) => {
                    const matchedClass = classes.find((c: any) => c.id === row.classId);
                    return (
                        (row.feeHeadName || "").toLowerCase().includes(query) ||
                        (row.feeType || "").toLowerCase().includes(query) ||
                        (matchedClass?.className || "").toLowerCase().includes(query) ||
                        row.frequency.toLowerCase().includes(query)
                    );
                }}
                actions={canEdit ? getRowActions : undefined}
                footerText="Campus Fee Structure"
                emptyState={{
                    icon: <Coins size={24} className="text-black/20" />,
                    title: "No active fee structure configurations mapped to this school profile.",
                    description: "Add a fee category or map a class fee to get started."
                }}
                pagination={{ pageSize: 15 }}
            />

            {/* Modular Slide-over Drawers */}
            <MapClassFeeDrawer
                isOpen={isStructureDrawerOpen}
                onClose={() => setIsStructureDrawerOpen(false)}
                onSave={handleCreateFeeStructure}
                isPending={createFeeStructureMutation.isPending}
                academicYears={academicYears}
                classes={classes}
                feeHeads={feeHeads}
                onCreateFeeHeadClick={() => {
                    setIsStructureDrawerOpen(false);
                    setTimeout(() => {
                        setIsFeeHeadDrawerOpen(true);
                    }, 350);
                }}
            />

            <AddFeeCategoryDrawer
                isOpen={isFeeHeadDrawerOpen}
                onClose={() => setIsFeeHeadDrawerOpen(false)}
                onSave={handleCreateFeeHead}
                isPending={createFeeHeadMutation.isPending}
            />

            <EditClassFeeDrawer
                isOpen={isEditDrawerOpen}
                onClose={() => setIsEditDrawerOpen(false)}
                onSave={handleUpdateFeeStructure}
                isPending={updateFeeStructureMutation.isPending}
                selectedStructure={selectedStructure}
                classes={classes}
            />

            {/* Delete Fee Drawer */}
            {feeToDelete && (
                <DeleteFeeStructureDrawer
                    isOpen={isDeleteDrawerOpen}
                    feeHeadName={feeToDelete.feeHeadName || "Unspecified Category"}
                    className={
                        classes.find((c) => c.id === feeToDelete.classId)?.className ||
                        "General / Unknown"
                    }
                    amount={Number(feeToDelete.amount)}
                    frequency={feeToDelete.frequency}
                    onClose={() => {
                        setIsDeleteDrawerOpen(false);
                        setFeeToDelete(null);
                    }}
                    onConfirm={handleConfirmDeleteFeeStructure}
                    isPending={deleteFeeStructureMutation.isPending}
                />
            )}
        </div>
    );
}
