"use client";

import React, { useCallback, useState } from "react";
import { Award, Building2, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { usePermission } from "@/hooks/usePermission";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import { CERTIFICATE_TYPE_OPTIONS } from "../constants/certificatePlaceholders";
import type {
    CertificateTemplate,
    IssuedCertificateRow
} from "../types/certificates.types";
import IssuedCertificatesTable from "../components/issued/IssuedCertificatesTable";
import CertificateTemplatesTable from "../components/templates/CertificateTemplatesTable";
import CertificateTemplateDrawer from "../components/templates/CertificateTemplateDrawer";
import IssueCertificateDrawer from "../components/issued/IssueCertificateDrawer";
import CertificatePrintDrawer from "../components/issued/CertificatePrintDrawer";
import RevokeCertificateDrawer from "../components/issued/RevokeCertificateDrawer";

function CertificatesContent() {
    const { can } = usePermission();
    const canGenerate = can("certificate.generate");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [activeTab, setActiveTab] = useState<"issued" | "templates">("issued");
    const [typeFilter, setTypeFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [showIssueDrawer, setShowIssueDrawer] = useState(false);
    const [printCertId, setPrintCertId] = useState<number | undefined>();
    const [revokeTarget, setRevokeTarget] = useState<IssuedCertificateRow | null>(null);

    const [showTemplateDrawer, setShowTemplateDrawer] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState<CertificateTemplate | null>(null);
    const [isCloneDefault, setIsCloneDefault] = useState(false);

    const { data: templates = [], isLoading: templatesLoading } = useQuery<CertificateTemplate[]>({
        queryKey: ["certificateTemplates", activeSchoolId],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/certificates/templates`, {
                params: isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}
            });
            return res.data?.data || [];
        },
        enabled: Boolean(activeSchoolId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const { data: issuedCertificates = [], isLoading: issuedLoading } = useQuery<
        IssuedCertificateRow[]
    >({
        queryKey: ["issuedCertificates", activeSchoolId, typeFilter, statusFilter],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/certificates/issued`, {
                params: {
                    ...(isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {}),
                    ...(typeFilter ? { certificateType: typeFilter } : {}),
                    ...(statusFilter ? { status: statusFilter } : {})
                }
            });
            return res.data?.data || [];
        },
        enabled: Boolean(activeSchoolId),
        staleTime: 20_000,
        refetchOnWindowFocus: false
    });

    const handleCreateTemplate = useCallback(() => {
        setEditingTemplate(null);
        setIsCloneDefault(false);
        setShowTemplateDrawer(true);
    }, []);

    const handleEditTemplate = useCallback((tpl: CertificateTemplate) => {
        setEditingTemplate(tpl);
        setIsCloneDefault(false);
        setShowTemplateDrawer(true);
    }, []);

    const handleCloneDefault = useCallback((tpl: CertificateTemplate) => {
        setEditingTemplate(tpl);
        setIsCloneDefault(true);
        setShowTemplateDrawer(true);
    }, []);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Certificates</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Issue Bonafide, Character, and Transfer Certificates with printable templates
                        and audit tracking.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <select
                                value={selectedSchoolSlug}
                                onChange={(e) => setSelectedSchoolSlug(e.target.value)}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs min-w-[190px]"
                            >
                                <option value="">Select School Campus...</option>
                                {schools.map((s) => (
                                    <option key={s.schoolId} value={s.schoolSlug}>
                                        {s.schoolName}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {activeSchoolId && activeTab === "issued" && (
                        <>
                            <select
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                            >
                                <option value="">All Types</option>
                                {CERTIFICATE_TYPE_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs"
                            >
                                <option value="">All Status</option>
                                <option value="ISSUED">Issued</option>
                                <option value="REVOKED">Revoked</option>
                            </select>
                        </>
                    )}
                </div>
            </div>

            {needsSchoolSelection ? (
                <div className="rounded-xl border border-dashed border-light-border bg-neutral-50/50 py-16 text-center">
                    <Building2 size={28} className="mx-auto text-black/25 mb-2" />
                    <p className="text-sm font-semibold text-black/70">Select a school campus</p>
                    <p className="text-xs text-black/45 mt-1">
                        Choose a school from the dropdown above to manage certificates and templates.
                    </p>
                </div>
            ) : (
                <>
                    {/* Tabs */}
                    <div className="flex items-center gap-1 border-b border-light-border">
                        <button
                            type="button"
                            onClick={() => setActiveTab("issued")}
                            className={`px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
                                activeTab === "issued"
                                    ? "border-black text-black"
                                    : "border-transparent text-black/50 hover:text-black"
                            }`}
                        >
                            <Award size={14} /> Issued Certificates
                            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-neutral-100 text-[10px] tabular-nums">
                                {issuedCertificates.length}
                            </span>
                        </button>
                        {canGenerate && (
                            <button
                                type="button"
                                onClick={() => setActiveTab("templates")}
                                className={`px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
                                    activeTab === "templates"
                                        ? "border-black text-black"
                                        : "border-transparent text-black/50 hover:text-black"
                                }`}
                            >
                                <FileText size={14} /> Templates
                                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-neutral-100 text-[10px] tabular-nums">
                                    {templates.length}
                                </span>
                            </button>
                        )}
                    </div>

                    {activeTab === "issued" ? (
                        <IssuedCertificatesTable
                            certificates={issuedCertificates}
                            isLoading={issuedLoading}
                            canGenerate={canGenerate}
                            onViewPrint={(id) => setPrintCertId(id)}
                            onRevoke={(row) => setRevokeTarget(row)}
                            onIssueNew={() => setShowIssueDrawer(true)}
                        />
                    ) : (
                        <CertificateTemplatesTable
                            templates={templates}
                            isLoading={templatesLoading}
                            canGenerate={canGenerate}
                            onEdit={handleEditTemplate}
                            onCloneDefault={handleCloneDefault}
                            onCreate={handleCreateTemplate}
                        />
                    )}
                </>
            )}

            {/* Slide-Over Drawers */}
            <IssueCertificateDrawer
                isOpen={showIssueDrawer}
                onClose={() => setShowIssueDrawer(false)}
                instituteId={activeSchoolId}
                templates={templates}
                onIssued={(id) => setPrintCertId(id)}
            />

            <CertificatePrintDrawer
                certificateId={printCertId}
                onClose={() => setPrintCertId(undefined)}
            />

            <RevokeCertificateDrawer
                certificate={revokeTarget}
                instituteId={activeSchoolId}
                onClose={() => setRevokeTarget(null)}
            />

            <CertificateTemplateDrawer
                isOpen={showTemplateDrawer}
                onClose={() => setShowTemplateDrawer(false)}
                instituteId={activeSchoolId}
                editingTemplate={editingTemplate}
                isCloneFromDefault={isCloneDefault}
            />
        </div>
    );
}

export default function CertificatesPage() {
    return (
        <RouteGuard permission="certificate.view">
            <CertificatesContent />
        </RouteGuard>
    );
}
