"use client";

import { useState } from "react";
import { Upload, Download, AlertCircle, CheckCircle2, Info, FileSpreadsheet } from "lucide-react";
import toast from "react-hot-toast";
import {
    buildImportTemplateCsv,
    parseCsvToRows,
    studentFormSchema
} from "../lib/students.utils";
import type {
    AcademicYearOption,
    BulkImportResult,
    ClassOption,
    CreateStudentPayload
} from "../types/students.types";

interface ParsedPreviewRow {
    rowIndex: number;
    email: string;
    name: string;
    valid: boolean;
    error?: string;
    payload?: CreateStudentPayload;
}

interface BulkImportPanelProps {
    academicYears: AcademicYearOption[];
    classes: ClassOption[];
    instituteId?: number;
    isPending?: boolean;
    onImport: (payload: {
        instituteId?: number;
        academicYearId: number;
        rows: CreateStudentPayload[];
    }) => Promise<BulkImportResult>;
}

export default function BulkImportPanel({
    academicYears = [],
    classes = [],
    instituteId,
    isPending = false,
    onImport
}: BulkImportPanelProps) {
    const activeYear = academicYears.find((y) => y.isActive) || academicYears[0];
    const [academicYearId, setAcademicYearId] = useState<number | "">(activeYear?.id || "");
    const [fileName, setFileName] = useState<string>("");
    const [previewRows, setPreviewRows] = useState<ParsedPreviewRow[]>([]);
    const [serverResult, setServerResult] = useState<BulkImportResult | null>(null);

    const handleDownloadTemplate = () => {
        const firstClass = classes[0];
        const firstSection = firstClass?.sections?.[0];
        const csv = buildImportTemplateCsv(firstClass?.id || 1, firstSection?.id || 1);
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "students-import-template.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.name.toLowerCase().endsWith(".csv")) {
            toast.error("Please select a .csv file.");
            return;
        }
        if (!academicYearId) {
            toast.error("Select an academic year before uploading the CSV.");
            return;
        }

        setFileName(file.name);
        setServerResult(null);

        const text = await file.text();
        const rawRows = parseCsvToRows(text);
        if (rawRows.length === 0) {
            toast.error("No data rows found in the uploaded CSV.");
            setPreviewRows([]);
            return;
        }

        const seenEmails = new Set<string>();
        const parsed: ParsedPreviewRow[] = rawRows.map((raw, idx) => {
            const email = (raw.email || "").trim().toLowerCase();
            const fullName = `${raw.firstName || ""} ${raw.lastName || ""}`.trim() || "—";

            if (email && seenEmails.has(email)) {
                return {
                    rowIndex: idx + 1,
                    email,
                    name: fullName,
                    valid: false,
                    error: "Duplicate email inside this CSV file (will be skipped)."
                };
            }
            if (email) seenEmails.add(email);

            const candidate = {
                firstName: raw.firstName || "",
                lastName: raw.lastName || "",
                DOB: raw.DOB || "",
                gender: (raw.gender || "").toUpperCase(),
                category: raw.category ? raw.category.toUpperCase() : null,
                currentClassId: raw.currentClassId,
                currentSectionId: raw.currentSectionId ? Number(raw.currentSectionId) : null,
                academicYearId: Number(academicYearId),
                rollNo: raw.rollNo ? Number(raw.rollNo) : null,
                admissionNo: raw.admissionNo ? Number(raw.admissionNo) : null,
                email,
                phone: raw.phone || "",
                fatherName: raw.fatherName || "",
                motherName: raw.motherName || "",
                primaryPhone: raw.primaryPhone || raw.phone || "",
                address: raw.address || "",
                city: raw.city || null,
                state: raw.state || null,
                pincode: raw.pincode || null
            };

            const check = studentFormSchema.safeParse(candidate);
            if (!check.success) {
                return {
                    rowIndex: idx + 1,
                    email: email || "—",
                    name: fullName,
                    valid: false,
                    error: check.error.issues[0]?.message || "Invalid row"
                };
            }

            return {
                rowIndex: idx + 1,
                email,
                name: fullName,
                valid: true,
                payload: { ...check.data, password: undefined }
            };
        });

        setPreviewRows(parsed);
    };

    const validRows = previewRows.filter((r) => r.valid && r.payload);
    const invalidRows = previewRows.filter((r) => !r.valid);

    const handleSubmit = async () => {
        if (!academicYearId || validRows.length === 0) {
            toast.error("No valid rows ready to import.");
            return;
        }
        const res = await onImport({
            instituteId,
            academicYearId: Number(academicYearId),
            rows: validRows.map((r) => r.payload!)
        });
        setServerResult(res);
    };

    return (
        <div className="space-y-6">
            {/* Important Duplicate Handling Notice */}
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex gap-3 text-xs text-amber-900 leading-relaxed">
                <Info size={18} className="shrink-0 text-amber-700 mt-0.5" />
                <div>
                    <p className="font-bold">How duplicate & invalid rows are handled</p>
                    <p className="mt-0.5">
                        When you upload a CSV file, every row is validated before import. Any row with a{" "}
                        <strong>duplicate email</strong> (already inside this file or already registered in the database) or{" "}
                        <strong>invalid data</strong> will be <strong>skipped automatically</strong> — valid students are still imported, and you will see a full per-row error report right below.
                    </p>
                </div>
            </div>

            {/* Upload Controls */}
            <div className="bg-white border border-light-border rounded-xl p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1.5 w-full sm:max-w-xs">
                        <label className="text-[11px] font-bold text-black/60 uppercase tracking-wider">
                            Target Academic Year
                        </label>
                        <select
                            value={academicYearId}
                            onChange={(e) => setAcademicYearId(e.target.value ? Number(e.target.value) : "")}
                            className="w-full border border-input-border text-xs p-2.5 rounded-lg bg-white outline-none focus:ring-2 focus:ring-black/10"
                        >
                            <option value="">Select Academic Year</option>
                            {academicYears.map((y) => (
                                <option key={y.id} value={y.id}>
                                    {y.name}{y.isActive ? " (Active)" : ""}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        className="h-9 px-3.5 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 transition inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                    >
                        <Download size={14} /> Download CSV Template
                    </button>
                </div>

                <label className="border-2 border-dashed border-light-border hover:border-black/40 transition rounded-xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer bg-neutral-50/40 text-center">
                    <FileSpreadsheet size={28} className="text-black/35" />
                    <span className="text-xs font-semibold text-black">
                        {fileName ? `Selected: ${fileName}` : "Click to choose a CSV file"}
                    </span>
                    <span className="text-[11px] text-black/45">
                        Max 500 students per upload • UTF-8 .csv format
                    </span>
                    <input
                        type="file"
                        accept=".csv"
                        onChange={handleFileChange}
                        className="hidden"
                    />
                </label>

                {previewRows.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-border">
                        <div className="flex items-center gap-4 text-xs font-semibold tabular-nums">
                            <span className="text-emerald-700 inline-flex items-center gap-1">
                                <CheckCircle2 size={14} /> {validRows.length} valid
                            </span>
                            {invalidRows.length > 0 && (
                                <span className="text-rose-600 inline-flex items-center gap-1">
                                    <AlertCircle size={14} /> {invalidRows.length} will be skipped
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            disabled={isPending || validRows.length === 0}
                            onClick={handleSubmit}
                            className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                        >
                            <Upload size={14} />
                            {isPending
                                ? "Importing..."
                                : `Import ${validRows.length} Valid Student(s)`}
                        </button>
                    </div>
                )}
            </div>

            {/* Client Preview Table */}
            {previewRows.length > 0 && (
                <div className="bg-white border border-light-border rounded-xl overflow-hidden shadow-xs">
                    <div className="px-4 py-3 border-b border-light-border bg-neutral-50/50 text-xs font-bold text-black">
                        Upload Preview ({previewRows.length} rows)
                    </div>
                    <div className="overflow-x-auto max-h-72 slim-scrollbar">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b border-light-border bg-gray-50 text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                    <th className="px-4 py-2.5 whitespace-nowrap">Row</th>
                                    <th className="px-4 py-2.5 whitespace-nowrap">Student</th>
                                    <th className="px-4 py-2.5 whitespace-nowrap">Email</th>
                                    <th className="px-4 py-2.5 whitespace-nowrap">Validation</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-light-border">
                                {previewRows.map((row) => (
                                    <tr key={row.rowIndex} className={row.valid ? "" : "bg-rose-50/40"}>
                                        <td className="px-4 py-2 tabular-nums font-medium">#{row.rowIndex}</td>
                                        <td className="px-4 py-2 font-semibold text-black">{row.name}</td>
                                        <td className="px-4 py-2 text-black/65">{row.email}</td>
                                        <td className="px-4 py-2">
                                            {row.valid ? (
                                                <span className="text-emerald-700 font-semibold">Ready</span>
                                            ) : (
                                                <span className="text-rose-600 font-medium">{row.error}</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Server Import Result */}
            {serverResult && (
                <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-3">
                    <h3 className="text-sm font-bold text-black">Import Summary</h3>
                    <div className="flex items-center gap-4 text-xs font-semibold tabular-nums">
                        <span className="text-emerald-700 inline-flex items-center gap-1.5">
                            <CheckCircle2 size={15} /> {serverResult.importedCount} imported successfully
                        </span>
                        {serverResult.failedCount > 0 && (
                            <span className="text-rose-600 inline-flex items-center gap-1.5">
                                <AlertCircle size={15} /> {serverResult.failedCount} skipped by server
                            </span>
                        )}
                    </div>
                    {serverResult.failed.length > 0 && (
                        <ul className="text-[11px] text-rose-700 space-y-1 list-disc pl-5">
                            {serverResult.failed.map((f) => (
                                <li key={`${f.rowIndex}-${f.email}`}>
                                    Row #{f.rowIndex} ({f.email}): {f.reason}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
