"use client";

import React from "react";
import { Award, Loader2, Printer } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { IssuedCertificateDetail } from "../../types/certificates.types";

interface CertificatePrintDrawerProps {
    certificateId?: number;
    onClose: () => void;
}

export default function CertificatePrintDrawer({
    certificateId,
    onClose
}: CertificatePrintDrawerProps) {
    const { data: cert, isLoading } = useQuery<IssuedCertificateDetail>({
        queryKey: ["issuedCertificateDetail", certificateId],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/certificates/issued/${certificateId}`);
            return res.data?.data;
        },
        enabled: Boolean(certificateId),
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    return (
        <SlideOverDrawer
            isOpen={Boolean(certificateId)}
            onClose={onClose}
            title="Certificate Preview"
            subtitle={cert?.certificateNo || "Printable official record"}
            icon={<Award size={16} />}
            size="xl"
            isPrintFriendly
            headerActions={
                cert ? (
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="h-8 px-3 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer print:hidden"
                    >
                        <Printer size={13} /> Print
                    </button>
                ) : undefined
            }
        >
            {isLoading || !cert ? (
                <div className="py-16 flex items-center justify-center gap-2 text-xs text-black/50">
                    <Loader2 size={16} className="animate-spin" /> Loading certificate...
                </div>
            ) : (
                <div className="relative bg-white border-2 border-neutral-900 p-8 sm:p-10 rounded-sm shadow-xs overflow-hidden print:shadow-none print:border-2">
                    {/* Inner Double Border */}
                    <div className="border border-neutral-300 p-6 sm:p-8 relative">
                        {/* Revoked Watermark */}
                        {cert.status === "REVOKED" && (
                            <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden">
                                <span className="-rotate-24 text-5xl sm:text-6xl font-bold tracking-widest text-rose-600/20 uppercase">
                                    REVOKED
                                </span>
                            </div>
                        )}

                        {/* School Header */}
                        <div className="text-center border-b border-neutral-200 pb-5">
                            {cert.schoolLogo && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={cert.schoolLogo}
                                    alt={cert.schoolName}
                                    className="h-14 w-14 object-contain mx-auto mb-3"
                                />
                            )}
                            <h2 className="text-xl sm:text-2xl font-bold text-black tracking-tight uppercase">
                                {cert.schoolName}
                            </h2>
                            {cert.schoolAddress && (
                                <p className="text-xs text-black/60 mt-1">{cert.schoolAddress}</p>
                            )}
                            {cert.affiliationNumber && (
                                <p className="text-[11px] text-black/50 mt-0.5 tabular-nums">
                                    Affiliation No: {cert.affiliationNumber}
                                </p>
                            )}
                        </div>

                        {/* Metadata Row */}
                        <div className="flex items-center justify-between text-xs text-black/70 mt-5 tabular-nums">
                            <div>
                                <span className="font-semibold text-black">Certificate No:</span>{" "}
                                {cert.certificateNo}
                            </div>
                            <div>
                                <span className="font-semibold text-black">Date:</span>{" "}
                                {cert.issuedDate}
                            </div>
                        </div>

                        {/* Title */}
                        <div className="text-center my-7">
                            <span className="inline-block border-b-2 border-black pb-1 text-base sm:text-lg font-bold tracking-wide text-black uppercase">
                                {cert.title}
                            </span>
                        </div>

                        {/* Body */}
                        <div className="text-sm text-black/85 leading-8 whitespace-pre-wrap text-justify min-h-[140px]">
                            {cert.renderedBody}
                        </div>

                        {/* Revocation Notice */}
                        {cert.status === "REVOKED" && cert.revokeReason && (
                            <div className="mt-6 p-3 rounded border border-rose-200 bg-rose-50 text-xs text-rose-700">
                                <span className="font-semibold">Revoked Reason:</span>{" "}
                                {cert.revokeReason}
                            </div>
                        )}

                        {/* Signature Footer */}
                        <div className="mt-14 pt-6 flex items-end justify-between text-xs text-black/70">
                            <div className="text-left">
                                <p className="font-medium text-black/50">Office Seal</p>
                                <div className="w-28 h-10 mt-2 border border-dashed border-neutral-300 rounded" />
                            </div>
                            <div className="text-center">
                                <div className="w-40 border-t border-black pt-1.5 font-semibold text-black">
                                    Principal Signature
                                </div>
                                <p className="text-[11px] text-black/50 mt-0.5">
                                    {cert.schoolName}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </SlideOverDrawer>
    );
}
