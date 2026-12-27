"use client";

import React, { useMemo, useState } from "react";
import { Building2, Play, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import { ReportHeader } from "../components/shared/ReportHeader";
import { downloadReportCsv } from "../lib/csvDownload";

const DATASET_COLUMNS: Record<string, string[]> = {
    students: ["admissionNo", "name", "className", "sectionName", "gender", "status"],
    attendance: ["date", "studentName", "className", "status", "remarks"],
    fees: ["invoiceNo", "studentName", "totalAmount", "paidAmount", "balanceAmount", "status"],
    library: ["bookTitle", "borrowerType", "issueDate", "dueDate", "status", "fineAmount"],
    transport: ["studentName", "routeCode", "routeName", "assignedDate"],
    visitors: ["visitorName", "phone", "purpose", "hostName", "checkInAt", "status"]
};

function CustomReportContent() {
    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [dataset, setDataset] = useState("students");
    const [selectedCols, setSelectedCols] = useState<string[]>(DATASET_COLUMNS.students!);
    const [preview, setPreview] = useState<{ columns: string[]; rows: any[] } | null>(null);

    const availableCols = DATASET_COLUMNS[dataset] || [];

    const handleDatasetChange = (next: string) => {
        setDataset(next);
        setSelectedCols(DATASET_COLUMNS[next] || []);
        setPreview(null);
    };

    const toggleCol = (col: string) => {
        setSelectedCols((prev) =>
            prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
        );
    };

    const runMutation = useMutation({
        mutationFn: async () =>
            (
                await ApiClient.post(`${BASE_URL}/reports/custom`, {
                    ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}),
                    dataset,
                    columns: selectedCols,
                    format: "json"
                })
            ).data?.data,
        onSuccess: (res) => {
            setPreview(res);
            toast.success(`Loaded ${res?.rows?.length || 0} preview rows`);
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to run report"))
    });

    const columns: DataTableColumn<any>[] = useMemo(
        () =>
            (preview?.columns || []).map((col) => ({
                id: col,
                header: col,
                accessorKey: col,
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums">{String(row[col] ?? "—")}</span>
                )
            })),
        [preview?.columns]
    );

    return (
        <div className="space-y-6">
            <ReportHeader
                title="Custom Report Builder"
                subtitle="Pick a dataset, choose columns, preview up to 100 rows, or export CSV (up to 5,000 rows)."
                isSuperAdmin={isSuperAdmin}
                schools={schools}
                selectedSchoolSlug={selectedSchoolSlug}
                onSelectSchool={setSelectedSchoolSlug}
                activeSchoolId={activeSchoolId}
                onExportCsv={() =>
                    downloadReportCsv(`${BASE_URL}/reports/custom`, `custom-${dataset}.csv`, {
                        method: "post",
                        data: {
                            ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}),
                            dataset,
                            columns: selectedCols,
                            format: "csv"
                        }
                    })
                }
            />
            {needsSchoolSelection ? (
                <div className="rounded-xl border border-dashed border-light-border bg-neutral-50/50 py-16 text-center">
                    <Building2 size={28} className="mx-auto text-black/25 mb-2" />
                    <p className="text-sm font-semibold text-black/70">Select a school campus</p>
                </div>
            ) : (
                <>
                    <div className="p-5 rounded-xl border border-light-border bg-white space-y-4 text-xs">
                        <div className="flex flex-wrap items-end gap-3">
                            <div>
                                <label className="font-semibold block mb-1">Dataset</label>
                                <select
                                    value={dataset}
                                    onChange={(e) => handleDatasetChange(e.target.value)}
                                    className="h-9 px-3 rounded-lg border border-light-border bg-white min-w-[180px]"
                                >
                                    {Object.keys(DATASET_COLUMNS).map((k) => (
                                        <option key={k} value={k}>
                                            {k.charAt(0).toUpperCase() + k.slice(1)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <button
                                type="button"
                                disabled={runMutation.isPending || selectedCols.length === 0}
                                onClick={() => runMutation.mutate()}
                                className="h-9 px-4 rounded-lg bg-black text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                {runMutation.isPending ? (
                                    <Loader2 size={13} className="animate-spin" />
                                ) : (
                                    <Play size={13} />
                                )}
                                Run Preview
                            </button>
                        </div>
                        <div>
                            <p className="font-semibold mb-2">Columns</p>
                            <div className="flex flex-wrap gap-2">
                                {availableCols.map((col) => (
                                    <label
                                        key={col}
                                        className={`px-3 py-1.5 rounded-lg border cursor-pointer inline-flex items-center gap-1.5 ${
                                            selectedCols.includes(col)
                                                ? "bg-black text-white border-black"
                                                : "bg-neutral-50 text-black/70 border-light-border"
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedCols.includes(col)}
                                            onChange={() => toggleCol(col)}
                                            className="hidden"
                                        />
                                        {col}
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>

                    {preview && (
                        <DataTable<any>
                            tableId={`custom-report-${dataset}`}
                            data={preview.rows || []}
                            columns={columns}
                            getRowId={(_, i) => i}
                            emptyState={{ title: "No matching records", description: "Try another dataset." }}
                        />
                    )}
                </>
            )}
        </div>
    );
}

export default function CustomReportPage() {
    return (
        <RouteGuard permission="report.custom">
            <CustomReportContent />
        </RouteGuard>
    );
}
