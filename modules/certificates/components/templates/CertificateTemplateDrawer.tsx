"use client";

import React, { useEffect, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import {
    CERTIFICATE_PLACEHOLDERS,
    CERTIFICATE_TYPE_OPTIONS
} from "../../constants/certificatePlaceholders";
import type { CertificateTemplate, CertificateType } from "../../types/certificates.types";

interface CertificateTemplateDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
    editingTemplate: CertificateTemplate | null;
    isCloneFromDefault?: boolean;
}

export default function CertificateTemplateDrawer({
    isOpen,
    onClose,
    instituteId,
    editingTemplate,
    isCloneFromDefault = false
}: CertificateTemplateDrawerProps) {
    const qc = useQueryClient();
    const isUpdate = Boolean(editingTemplate && !isCloneFromDefault && editingTemplate.id > 0);

    const [name, setName] = useState("");
    const [certificateType, setCertificateType] = useState<CertificateType>("BONAFIDE");
    const [title, setTitle] = useState("");
    const [bodyTemplate, setBodyTemplate] = useState("");
    const [isActive, setIsActive] = useState(true);

    useEffect(() => {
        if (!isOpen) return;
        if (editingTemplate) {
            setName(
                isCloneFromDefault
                    ? editingTemplate.name.replace(" (Default)", "")
                    : editingTemplate.name
            );
            setCertificateType(editingTemplate.certificateType);
            setTitle(editingTemplate.title);
            setBodyTemplate(editingTemplate.bodyTemplate);
            setIsActive(editingTemplate.isActive ?? true);
        } else {
            setName("");
            setCertificateType("BONAFIDE");
            setTitle("BONAFIDE CERTIFICATE");
            setBodyTemplate(
                "This is to certify that {{studentName}}, son/daughter of {{fatherName}}, Admission No. {{admissionNo}}, is a bonafide student of {{schoolName}}, studying in Class {{className}}{{sectionText}} during the academic year {{academicYear}}. This certificate is issued for {{purpose}}."
            );
            setIsActive(true);
        }
    }, [isOpen, editingTemplate, isCloneFromDefault]);

    const saveMutation = useMutation({
        mutationFn: async () => {
            if (isUpdate && editingTemplate) {
                return ApiClient.patch(`${BASE_URL}/certificates/templates/${editingTemplate.id}`, {
                    name: name.trim(),
                    certificateType,
                    title: title.trim(),
                    bodyTemplate: bodyTemplate.trim(),
                    isActive
                });
            }
            return ApiClient.post(`${BASE_URL}/certificates/templates`, {
                instituteId,
                name: name.trim(),
                certificateType,
                title: title.trim(),
                bodyTemplate: bodyTemplate.trim(),
                isActive
            });
        },
        onSuccess: () => {
            toast.success(isUpdate ? "Template updated" : "Template saved");
            qc.invalidateQueries({ queryKey: ["certificateTemplates"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save template"))
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim().length < 2) return toast.error("Template name must be at least 2 characters");
        if (title.trim().length < 2) return toast.error("Certificate title is required");
        if (bodyTemplate.trim().length < 10)
            return toast.error("Template body must be at least 10 characters");
        saveMutation.mutate();
    };

    const insertPlaceholder = (token: string) => {
        setBodyTemplate((prev) => `${prev}${prev.endsWith(" ") || prev === "" ? "" : " "}${token}`);
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title={
                isUpdate
                    ? "Edit Certificate Template"
                    : isCloneFromDefault
                      ? "Customize Built-in Template"
                      : "Create Certificate Template"
            }
            subtitle="Use dynamic placeholders to auto-fill student and school records."
            icon={<FileText size={16} />}
            size="lg"
            onSubmit={handleSubmit}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-medium text-black hover:bg-neutral-50 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saveMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                        {saveMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                        {isUpdate ? "Save Changes" : "Create Template"}
                    </button>
                </>
            }
        >
            <div className="space-y-4">
                {isCloneFromDefault && (
                    <div className="p-3 rounded-lg bg-neutral-50 border border-light-border text-[11px] text-black/65">
                        Saving this creates a custom template for your school. Once you save your
                        first custom template, the templates list displays your school&apos;s saved
                        templates.
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-black mb-1">
                            Template Name *
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Bonafide Certificate"
                            className="w-full h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-black"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-black mb-1">
                            Certificate Type *
                        </label>
                        <select
                            value={certificateType}
                            onChange={(e) => setCertificateType(e.target.value as CertificateType)}
                            className="w-full h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-black"
                        >
                            {CERTIFICATE_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-medium text-black mb-1">
                        Heading / Print Title *
                    </label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. BONAFIDE CERTIFICATE"
                        className="w-full h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-black"
                        required
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-black mb-1">
                        Certificate Body Template *
                    </label>
                    <textarea
                        rows={7}
                        value={bodyTemplate}
                        onChange={(e) => setBodyTemplate(e.target.value)}
                        placeholder="Write certificate text using placeholders below..."
                        className="w-full p-3 rounded-lg border border-light-border bg-white text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-black resize-y"
                        required
                    />
                    <div className="mt-2">
                        <p className="text-[11px] font-medium text-black/55 mb-1.5">
                            Click to insert placeholder:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {CERTIFICATE_PLACEHOLDERS.map((p) => (
                                <button
                                    key={p.token}
                                    type="button"
                                    onClick={() => insertPlaceholder(p.token)}
                                    title={p.label}
                                    className="px-2 py-1 rounded border border-light-border bg-neutral-50 hover:bg-neutral-100 text-[11px] text-black/75 transition cursor-pointer"
                                >
                                    {p.token}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-black/80 cursor-pointer pt-1">
                    <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="rounded border-light-border"
                    />
                    Active (available when issuing certificates)
                </label>
            </div>
        </SlideOverDrawer>
    );
}
