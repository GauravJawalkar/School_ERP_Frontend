"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Award, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Select, SelectOption } from "@/shared_components/Commons/Select";
import { useInfiniteSelectOptions } from "@/hooks/useInfiniteSelectOptions";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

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

    const [selectedStudentId, setSelectedStudentId] = useState("");
    const [pinnedStudent, setPinnedStudent] = useState<SelectOption | null>(null);
    const [certificateType, setCertificateType] = useState<CertificateType>("BONAFIDE");
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
    const [title, setTitle] = useState("");
    const [customBody, setCustomBody] = useState("");
    const [useCustomBody, setUseCustomBody] = useState(false);
    const [purpose, setPurpose] = useState("");
    const [remarks, setRemarks] = useState("");

    useEffect(() => {
        if (!isOpen) return;
        setSelectedStudentId("");
        setPinnedStudent(null);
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

    const fetchStudentsPage = useCallback(
        async ({ search, page, limit }: { search: string; page: number; limit: number }) => {
            const res = await ApiClient.get(`${BASE_URL}/student`, {
                params: {
                    instituteId,
                    status: "ALL",
                    page,
                    limit,
                    ...(search ? { search } : {})
                }
            });
            return {
                data: (res.data?.data || []) as StudentSearchOption[],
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

    const mapStudentOption = useCallback(
        (st: StudentSearchOption): SelectOption => ({
            value: st.id,
            label: `${st.firstName} ${st.lastName}`,
            description: [
                st.className ? formatClassLabel(st.className) : null,
                st.sectionName ? `Sec ${st.sectionName}` : null,
                st.admissionNo ? `Adm #${st.admissionNo}` : null
            ]
                .filter(Boolean)
                .join(" • ")
        }),
        []
    );

    const studentSelect = useInfiniteSelectOptions<StudentSearchOption>({
        queryKey: ["certificateStudentSearch", instituteId],
        fetchPage: fetchStudentsPage,
        mapOption: mapStudentOption,
        limit: 20,
        enabled: isOpen && Boolean(instituteId),
        pinnedOption: pinnedStudent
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
                studentId: Number(selectedStudentId),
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
        if (!selectedStudentId) return toast.error("Please select a student");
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
                        disabled={issueMutation.isPending || !selectedStudentId}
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
                    <Select
                        size="sm"
                        value={selectedStudentId}
                        required
                        className="w-full"
                        placeholder="Select student..."
                        searchPlaceholder="Search student by name, admission no..."
                        options={studentSelect.options}
                        selectedOption={studentSelect.selectedOption}
                        searchValue={studentSelect.searchQuery}
                        onSearchChange={studentSelect.onSearchChange}
                        isSearching={studentSelect.isFetching && !studentSelect.isLoadingMore}
                        hasMore={studentSelect.hasMore}
                        isLoadingMore={studentSelect.isLoadingMore}
                        onLoadMore={studentSelect.onLoadMore}
                        emptyText="No matching students found"
                        onChange={(val) => {
                            setSelectedStudentId(val);
                            const found = studentSelect.options.find(
                                (o) => String(o.value) === val
                            );
                            setPinnedStudent(found || null);
                        }}
                    />
                </div>

                {/* Type & Template */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-black mb-1">
                            Certificate Type *
                        </label>
                        <Select
                            size="sm"
                            value={certificateType}
                            onChange={(val) => setCertificateType(val as CertificateType)}
                            className="w-full"
                            options={[
                                ...CERTIFICATE_TYPE_OPTIONS.map((opt) => ({ value: opt.value, label: String(opt.label) }))
                            ]}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-black mb-1">Template</label>
                        <Select
                            size="sm"
                            value={selectedTemplateId}
                            onChange={handleTemplateChange}
                            className="w-full"
                            options={[
                                ...(matchingTemplates.length === 0 ? [{ value: "", label: "Default System Format" }] : []),
                                ...matchingTemplates.map((tpl) => ({ value: String(tpl.id), label: String(tpl.name) }))
                            ]}
                        />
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
