"use client";

import React, { useEffect, useState } from "react";
import { Ban, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { IssuedCertificateRow } from "../../types/certificates.types";

interface RevokeCertificateDrawerProps {
    certificate: IssuedCertificateRow | null;
    instituteId?: number;
    onClose: () => void;
}

export default function RevokeCertificateDrawer({
    certificate,
    instituteId,
    onClose
}: RevokeCertificateDrawerProps) {
    const qc = useQueryClient();
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (certificate) setReason("");
    }, [certificate]);

    const revokeMutation = useMutation({
        mutationFn: async () =>
            ApiClient.patch(`${BASE_URL}/certificates/issued/${certificate!.id}/revoke`, {
                instituteId,
                reason: reason.trim()
            }),
        onSuccess: () => {
            toast.success("Certificate revoked");
            qc.invalidateQueries({ queryKey: ["issuedCertificates"] });
            qc.invalidateQueries({ queryKey: ["issuedCertificateDetail", certificate?.id] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to revoke certificate"))
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (reason.trim().length < 3) {
            return toast.error("Please provide a reason (at least 3 characters)");
        }
        revokeMutation.mutate();
    };

    return (
        <SlideOverDrawer
            isOpen={Boolean(certificate)}
            onClose={onClose}
            title="Revoke Certificate"
            subtitle={certificate?.certificateNo}
            icon={<Ban size={16} />}
            size="md"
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
                        disabled={revokeMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                        {revokeMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                        Confirm Revoke
                    </button>
                </>
            }
        >
            <div className="space-y-4">
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-700">
                    Revoking{" "}
                    <span className="font-semibold tabular-nums">{certificate?.certificateNo}</span>{" "}
                    for <span className="font-semibold">{certificate?.studentName}</span> marks the
                    certificate as invalid and stamps a <span className="font-semibold">REVOKED</span>{" "}
                    watermark on printable copies.
                </div>

                <div>
                    <label className="block text-xs font-medium text-black mb-1">
                        Revocation Reason *
                    </label>
                    <textarea
                        rows={4}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="e.g. Clerical error in student date of birth; re-issued under new number."
                        className="w-full p-3 rounded-lg border border-light-border bg-white text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 resize-y"
                        required
                    />
                </div>
            </div>
        </SlideOverDrawer>
    );
}
