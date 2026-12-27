"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    PenLine,
    Loader2,
    Paperclip,
    FileText,
    Image as ImageIcon,
    X,
    Eye,
    EyeOff,
    ExternalLink
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import {
    formatFileSize,
    getAttachmentKindFromFile,
    getFileExtensionLabel
} from "../lib/attachmentHelpers";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

interface HomeworkFormDrawerProps {
    isOpen: boolean;
    instituteId: number;
    classes: Array<{
        id: number;
        className: string;
        academicYearId: number;
        sections: Array<{ id: number; name: string }>;
    }>;
    academicYears: Array<{ id: number; name: string; isActive: boolean }>;
    onClose: () => void;
}

export default function HomeworkFormDrawer({
    isOpen,
    instituteId,
    classes,
    academicYears,
    onClose
}: HomeworkFormDrawerProps) {
    const qc = useQueryClient();
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const defaultYearId = String(
        academicYears.find((y) => y.isActive)?.id || academicYears[0]?.id || ""
    );
    const [form, setForm] = useState({
        academicYearId: defaultYearId,
        classId: "",
        sectionId: "",
        classSubjectId: "",
        title: "",
        description: "",
        dueDate: "",
        referenceLink: ""
    });
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [showPdfPreview, setShowPdfPreview] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const attachmentKind = useMemo(() => getAttachmentKindFromFile(file), [file]);

    // Manage object URL lifecycle cleanly to prevent memory leaks
    useEffect(() => {
        if (!file) {
            setPreviewUrl(null);
            setShowPdfPreview(false);
            return;
        }
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    useEffect(() => {
        if (!isOpen) return;
        setError(null);
        setFile(null);
        setShowPdfPreview(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setForm({
            academicYearId: defaultYearId,
            classId: classes[0]?.id ? String(classes[0].id) : "",
            sectionId: "",
            classSubjectId: "",
            title: "",
            description: "",
            dueDate: "",
            referenceLink: ""
        });
    }, [isOpen, defaultYearId, classes]);

    const { data: classSubjects = [] } = useQuery<any[]>({
        queryKey: ["academics", "classSubjects", { instituteId, classId: form.classId }],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/academics/class-subjects`, {
                params: { instituteId, classId: Number(form.classId) }
            });
            return res.data?.data || [];
        },
        enabled: Boolean(isOpen && instituteId && form.classId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const createMutation = useMutation({
        mutationFn: async () => {
            const fd = new FormData();
            fd.append("instituteId", String(instituteId));
            fd.append("academicYearId", form.academicYearId);
            fd.append("classId", form.classId);
            if (form.sectionId) fd.append("sectionId", form.sectionId);
            fd.append("classSubjectId", form.classSubjectId);
            fd.append("title", form.title.trim());
            fd.append("description", form.description.trim());
            fd.append("dueDate", form.dueDate);
            if (form.referenceLink.trim()) fd.append("referenceLink", form.referenceLink.trim());
            if (file) fd.append("attachment", file);
            return ApiClient.post(`${BASE_URL}/homework`, fd, {
                headers: { "Content-Type": "multipart/form-data" }
            });
        },
        onSuccess: () => {
            toast.success("Homework assigned");
            qc.invalidateQueries({ queryKey: ["homework"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to assign homework"))
    });

    const activeClass = classes.find((c) => String(c.id) === form.classId);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0] || null;
        if (!selected) return;

        if (selected.size > MAX_FILE_SIZE_BYTES) {
            setError("Attachment must be 5 MB or smaller");
            e.target.value = "";
            return;
        }
        setError(null);
        setShowPdfPreview(false);
        setFile(selected);
    };

    const handleRemoveFile = () => {
        setFile(null);
        setShowPdfPreview(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!form.classId || !form.classSubjectId) return setError("Select class and subject");
        if (!form.title.trim() || !form.description.trim() || !form.dueDate) {
            return setError("Title, description, and due date are required");
        }
        if (file && file.size > MAX_FILE_SIZE_BYTES) {
            return setError("Attachment must be 5 MB or smaller");
        }
        createMutation.mutate();
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Assign Homework"
            subtitle="Optionally attach a PDF/image (≤ 5 MB) or paste a reference link"
            icon={<PenLine size={15} />}
            size="lg"
            onSubmit={handleSubmit}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={createMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {createMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        Assign Homework
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1.5">Class *</label>
                        <select
                            value={form.classId}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    classId: e.target.value,
                                    sectionId: "",
                                    classSubjectId: ""
                                })
                            }
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="">Select class</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    Class {c.className}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Section (Optional)</label>
                        <select
                            value={form.sectionId}
                            onChange={(e) => setForm({ ...form, sectionId: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="">All sections</option>
                            {(activeClass?.sections || []).map((s) => (
                                <option key={s.id} value={s.id}>
                                    Sec {s.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1.5">Subject *</label>
                        <select
                            value={form.classSubjectId}
                            onChange={(e) => setForm({ ...form, classSubjectId: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="">Select subject</option>
                            {classSubjects.map((cs: any) => (
                                <option key={cs.id} value={cs.id}>
                                    {cs.displayName || cs.subjectName}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1.5">Due Date *</label>
                        <input
                            type="date"
                            value={form.dueDate}
                            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                            className="w-full h-10 px-2.5 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
                <div>
                    <label className="font-semibold block mb-1.5">Title *</label>
                    <input
                        type="text"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="e.g. Chapter 4 Exercise Questions"
                        className="w-full h-10 px-3 rounded-lg border border-light-border"
                    />
                </div>
                <div>
                    <label className="font-semibold block mb-1.5">Instructions *</label>
                    <textarea
                        rows={4}
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        placeholder="Write homework instructions..."
                        className="w-full p-3 rounded-lg border border-light-border resize-none"
                    />
                </div>

                {/* Attachment Upload & Live Preview */}
                <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                        <label className="font-semibold">
                            Attachment (PDF / Image, max 5 MB)
                        </label>
                        {file && (
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="text-[11px] font-medium text-black/60 hover:text-black underline cursor-pointer"
                            >
                                Change file
                            </button>
                        )}
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,image/*"
                        onChange={handleFileChange}
                        className="hidden"
                    />

                    {!file ? (
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full flex flex-col items-center justify-center gap-1.5 py-5 px-4 rounded-lg border border-dashed border-light-border bg-neutral-50 hover:bg-neutral-100/80 transition cursor-pointer"
                        >
                            <Paperclip size={16} className="text-black/45" />
                            <span className="font-medium text-black/75">
                                Click to attach an image, PDF, or document
                            </span>
                            <span className="text-[11px] text-black/45">
                                PNG, JPG, WebP, PDF, DOC/DOCX · Max 5 MB
                            </span>
                        </button>
                    ) : (
                        <div className="rounded-lg border border-light-border bg-neutral-50/70 overflow-hidden">
                            {/* Image Live Preview */}
                            {attachmentKind === "image" && previewUrl && (
                                <div className="bg-white border-b border-light-border p-2 flex items-center justify-center">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={previewUrl}
                                        alt={file.name}
                                        className="max-h-56 w-full object-contain rounded"
                                    />
                                </div>
                            )}

                            {/* File Info Row */}
                            <div className="p-3 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-9 h-9 rounded-lg bg-white border border-light-border flex items-center justify-center shrink-0">
                                        {attachmentKind === "image" ? (
                                            <ImageIcon size={15} className="text-emerald-600" />
                                        ) : attachmentKind === "pdf" ? (
                                            <FileText size={15} className="text-rose-600" />
                                        ) : (
                                            <Paperclip size={15} className="text-black/60" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-semibold text-black truncate">
                                            {file.name}
                                        </p>
                                        <p className="text-[11px] text-black/50 tabular-nums mt-0.5">
                                            {getFileExtensionLabel(file.name)} ·{" "}
                                            {formatFileSize(file.size)}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                    {attachmentKind === "pdf" && previewUrl && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => setShowPdfPreview((p) => !p)}
                                                className="h-7 px-2.5 rounded-md border border-light-border bg-white hover:bg-neutral-100 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                {showPdfPreview ? (
                                                    <>
                                                        <EyeOff size={12} /> Hide
                                                    </>
                                                ) : (
                                                    <>
                                                        <Eye size={12} /> Preview
                                                    </>
                                                )}
                                            </button>
                                            <a
                                                href={previewUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                title="Open PDF in new tab"
                                                className="h-7 w-7 rounded-md border border-light-border bg-white hover:bg-neutral-100 flex items-center justify-center text-black/70"
                                            >
                                                <ExternalLink size={12} />
                                            </a>
                                        </>
                                    )}
                                    {attachmentKind === "image" && previewUrl && (
                                        <a
                                            href={previewUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            title="Open image in new tab"
                                            className="h-7 w-7 rounded-md border border-light-border bg-white hover:bg-neutral-100 flex items-center justify-center text-black/70"
                                        >
                                            <ExternalLink size={12} />
                                        </a>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleRemoveFile}
                                        aria-label="Remove attachment"
                                        className="h-7 w-7 rounded-md border border-light-border bg-white hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center text-black/60 cursor-pointer"
                                    >
                                        <X size={13} />
                                    </button>
                                </div>
                            </div>

                            {/* Collapsible Inline PDF Preview */}
                            {attachmentKind === "pdf" && previewUrl && showPdfPreview && (
                                <div className="border-t border-light-border bg-white p-2">
                                    <iframe
                                        src={previewUrl}
                                        title={`Preview of ${file.name}`}
                                        className="w-full h-72 rounded border border-light-border"
                                    />
                                </div>
                            )}

                            {/* Non-previewable file hint */}
                            {attachmentKind === "file" && (
                                <div className="border-t border-light-border px-3 py-2 bg-white text-[11px] text-black/50">
                                    Inline preview isn&apos;t available for this file type. Students
                                    will be able to download it directly.
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div>
                    <label className="font-semibold block mb-1.5">Reference Link (Optional)</label>
                    <input
                        type="url"
                        value={form.referenceLink}
                        onChange={(e) => setForm({ ...form, referenceLink: e.target.value })}
                        placeholder="https://..."
                        className="w-full h-10 px-3 rounded-lg border border-light-border"
                    />
                </div>
                {error && <p className="text-rose-600 font-medium">{error}</p>}
            </div>
        </SlideOverDrawer>
    );
}
