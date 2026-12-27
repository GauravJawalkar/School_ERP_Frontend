"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Award, Loader2, Search, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { CERTIFICATE_TYPE_OPTIONS } from "../../constants/certificatePlaceholders";
import type {
    CertificateTemplate,
    CertificateType,
    StudentSearchOption
} from "../../types/certificates.types";

interface IssueCertificateDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
    templates: CertificateTemplate[];
    onIssued: (certificateId: number) => void;
}

export default function IssueCertificateDrawer({
    isOpen,
    onClose,
    instituteId,
    templates,
    onIssued
}: IssueCertificateDrawerProps) {
    const qc = useQueryClient();

    const [searchText, setSearchText] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [selectedStudent, setSelectedStudent] = useState<StudentSearchOption | null>(null);
    const [certificateType, setCertificateType] = useState<CertificateType>("BONAFIDE");
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
    const [title, setTitle] = useState("");
    const [customBody, setCustomBody] = useState("");
    const [useCustomBody, setUseCustomBody] = useState(false);
    const [purpose, setPurpose] = useState("");
    const [remarks, setRemarks] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchText.trim()), 300);
        return () => clearTimeout(timer);
    }, [searchText]);

    useEffect(() => {
        if (!isOpen) return;
        setSearchText("");
        setDebouncedSearch("");
        setSelectedStudent(null);
        setCertificateType("BONAFIDE");
        setSelectedTemplateId("");
        setTitle("");
        setCustomBody("");
        setUseCustomBody(false);
        setPurpose("");
        setRemarks("");
    }, [isOpen]);

    const matchingTemplates = useMemo(
        () => templates.filter((t) => t.isActive && t.certificateType === certificateType),
        [templates, certificateType]
    );

    useEffect(() => {
        if (matchingTemplates.length > 0) {
            const first = matchingTemplates[0]!;
            setSelectedTemplateId(String(first.id));
            setTitle(first.title);
            setCustomBody(first.bodyTemplate);
        } else {
            setSelectedTemplateId("");
        }
    }, [matchingTemplates]);

    const { data: studentResults = [], isFetching: searchingStudents } = useQuery<
        StudentSearchOption[]
    >({
        queryKey: ["certificateStudentSearch", instituteId, debouncedSearch],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/student`, {
                params: {
                    instituteId,
                    status: "ALL",
                    limit: 12,
                    ...(debouncedSearch ? { search: debouncedSearch } : {})
                }
            });
            return res.data?.data || [];
        },
        enabled: isOpen && Boolean(instituteId) && !selectedStudent,
        staleTime: 15_000,
        refetchOnWindowFocus: false
    });

    const handleTemplateChange = (value: string) => {
        setSelectedTemplateId(value);
        const tpl = templates.find((t) => String(t.id) === value);
        if (tpl) {
            setTitle(tpl.title);
            setCustomBody(tpl.bodyTemplate);
        }
    };

    const issueMutation = useMutation({
        mutationFn: async () => {
            const numericTemplateId = Number(selectedTemplateId);
            const res = await ApiClient.post(`${BASE_URL}/certificates/issue`, {
                instituteId,
                studentId: selectedStudent!.id,
                templateId: numericTemplateId > 0 ? numericTemplateId : undefined,
                certificateType,
                title: title.trim() || undefined,
                customBody: useCustomBody && customBody.trim() ? customBody.trim() : undefined,
                purpose: purpose.trim() || null,
                remarks: remarks.trim() || null
            });
            return res.data?.data;
        },
        onSuccess: (created) => {
            toast.success(
                created?.certificateNo
                    ? `Certificate ${created.certificateNo} issued`
                    : "Certificate issued"
            );
            qc.invalidateQueries({ queryKey: ["issuedCertificates"] });
            onClose();
            if (created?.id) onIssued(Number(created.id));
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to issue certificate"))
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStudent) return toast.error("Please select a student");
        issueMutation.mutate();
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Issue Certificate"
            subtitle="Generate a numbered certificate and open the printable preview."
            icon={<Award size={16} />}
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
                        disabled={issueMutation.isPending || !selectedStudent}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                        {issueMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                        Issue &amp; Preview
                    </button>
                </>
            }
        >
            <div className="space-y-4">
                {/* Student Picker */}
                <div>
                    <label className="block text-xs font-medium text-black mb-1">Student *</label>
                    {selectedStudent ? (
                        <div className="flex items-center justify-between p-3 rounded-lg border border-black/15 bg-neutral-50">
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-black truncate">
                                    {selectedStudent.firstName} {selectedStudent.lastName}
                                </p>
                                <p className="text-[11px] text-black/55 tabular-nums mt-0.5">
                                    {selectedStudent.className
                                        ? `${selectedStudent.className}${selectedStudent.sectionName ? ` - ${selectedStudent.sectionName}` : ""}`
                                        : "No Class"}
                                    {selectedStudent.admissionNo
                                        ? ` · Adm #${selectedStudent.admissionNo}`
                                        : ""}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedStudent(null)}
                                className="p-1 rounded hover:bg-neutral-200 text-black/60 cursor-pointer"
                                aria-label="Change student"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="relative">
                                <Search
                                    size={14}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
                                />
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder="Search student by name, admission no..."
                                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-black"
                                />
                            </div>
                            <div className="max-h-44 overflow-y-auto rounded-lg border border-light-border divide-y divide-light-border bg-white">
                                {searchingStudents ? (
                                    <div className="p-3 text-xs text-black/50 flex items-center gap-2">
                                        <Loader2 size={13} className="animate-spin" /> Searching
                                        students...
                                    </div>
                                ) : studentResults.length === 0 ? (
                                    <div className="p-3 text-xs text-black/45">
                                        No matching students found.
                                    </div>
                                ) : (
                                    studentResults.map((st) => (
                                        <button
                                            key={st.id}
                                            type="button"
                                            onClick={() => setSelectedStudent(st)}
                                            className="w-full px-3 py-2 text-left hover:bg-neutral-50 flex items-center justify-between gap-2 cursor-pointer"
                                        >
                                            <span className="text-xs font-medium text-black truncate">
                                                {st.firstName} {st.lastName}
                                            </span>
                                            <span className="text-[11px] text-black/50 tabular-nums shrink-0">
                                                {st.className || "—"}
                                                {st.admissionNo ? ` · #${st.admissionNo}` : ""}
                                            </span>
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Type & Template */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    <div>
                        <label className="block text-xs font-medium text-black mb-1">Template</label>
                        <select
                            value={selectedTemplateId}
                            onChange={(e) => handleTemplateChange(e.target.value)}
                            className="w-full h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-black"
                        >
                            {matchingTemplates.length === 0 && (
                                <option value="">Default System Format</option>
                            )}
                            {matchingTemplates.map((tpl) => (
                                <option key={tpl.id} value={String(tpl.id)}>
                                    {tpl.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-medium text-black mb-1">
                        Certificate Heading
                    </label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Leave blank to use template heading"
                        className="w-full h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-black"
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-black mb-1">Purpose</label>
                    <input
                        type="text"
                        value={purpose}
                        onChange={(e) => setPurpose(e.target.value)}
                        placeholder="e.g. Passport application, Bank account, Higher studies"
                        className="w-full h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-black"
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-black mb-1">
                        Internal Remarks
                    </label>
                    <input
                        type="text"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Optional office note (not printed on certificate)"
                        className="w-full h-9 px-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-black"
                    />
                </div>

                <div className="space-y-2 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs text-black/80 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={useCustomBody}
                            onChange={(e) => setUseCustomBody(e.target.checked)}
                            className="rounded border-light-border"
                        />
                        Override body text for this certificate only
                    </label>
                    {useCustomBody && (
                        <textarea
                            rows={6}
                            value={customBody}
                            onChange={(e) => setCustomBody(e.target.value)}
                            className="w-full p-3 rounded-lg border border-light-border bg-white text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-black resize-y"
                        />
                    )}
                </div>
            </div>
        </SlideOverDrawer>
    );
}
