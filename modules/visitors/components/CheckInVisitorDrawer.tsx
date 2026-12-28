"use client";

import React, { useEffect, useState } from "react";
import { UserCheck, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { VisitorPurpose } from "../types/visitors.types";
import { Select } from "@/shared_components/Commons/Select";

interface CheckInVisitorDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
}

export default function CheckInVisitorDrawer({
    isOpen,
    onClose,
    instituteId
}: CheckInVisitorDrawerProps) {
    const qc = useQueryClient();
    const [form, setForm] = useState({
        visitorName: "",
        phone: "",
        purpose: "PARENT_MEETING" as VisitorPurpose,
        purposeDetail: "",
        hostName: "",
        idProofType: "Aadhaar",
        idProofLast4: "",
        badgeNo: "",
        vehicleNo: "",
        remarks: ""
    });

    useEffect(() => {
        if (!isOpen) return;
        setForm({
            visitorName: "",
            phone: "",
            purpose: "PARENT_MEETING",
            purposeDetail: "",
            hostName: "",
            idProofType: "Aadhaar",
            idProofLast4: "",
            badgeNo: "",
            vehicleNo: "",
            remarks: ""
        });
    }, [isOpen]);

    const checkInMutation = useMutation({
        mutationFn: () =>
            ApiClient.post(`${BASE_URL}/visitors`, {
                instituteId,
                visitorName: form.visitorName.trim(),
                phone: form.phone.trim(),
                purpose: form.purpose,
                purposeDetail: form.purposeDetail.trim() || null,
                hostName: form.hostName.trim() || null,
                idProofType: form.idProofType.trim() || null,
                idProofLast4: form.idProofLast4.trim() || null,
                badgeNo: form.badgeNo.trim() || null,
                vehicleNo: form.vehicleNo.trim() || null,
                remarks: form.remarks.trim() || null
            }),
        onSuccess: () => {
            toast.success("Visitor checked in");
            qc.invalidateQueries({ queryKey: ["visitors"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to log visitor"))
    });

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Check In Visitor"
            subtitle="Log entry time, purpose, host, and optional badge details."
            icon={<UserCheck size={15} />}
            size="md"
            onSubmit={(e) => {
                e.preventDefault();
                checkInMutation.mutate();
            }}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-medium cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={checkInMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {checkInMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        Check In
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Visitor Name *</label>
                        <input
                            type="text"
                            value={form.visitorName}
                            onChange={(e) => setForm({ ...form, visitorName: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                            required
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Phone *</label>
                        <input
                            type="tel"
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                            required
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Purpose *</label>
                        <Select
                            size="sm"
                            value={form.purpose}
                            onChange={(val) => setForm({ ...form, purpose: val as VisitorPurpose })}
                            className="w-full"
                            options={[
                                { value: "PARENT_MEETING", label: "Parent Meeting" },
                                { value: "ADMISSION_INQUIRY", label: "Admission Inquiry" },
                                { value: "DELIVERY", label: "Delivery" },
                                { value: "VENDOR", label: "Vendor" },
                                { value: "OFFICIAL", label: "Official" },
                                { value: "OTHER", label: "Other" }
                            ]}
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Meeting / Host Name</label>
                        <input
                            type="text"
                            value={form.hostName}
                            onChange={(e) => setForm({ ...form, hostName: e.target.value })}
                            placeholder="Principal / Teacher / Dept"
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                        />
                    </div>
                </div>
                <div>
                    <label className="font-semibold block mb-1">Purpose Detail</label>
                    <input
                        type="text"
                        value={form.purposeDetail}
                        onChange={(e) => setForm({ ...form, purposeDetail: e.target.value })}
                        placeholder="Short note on visit"
                        className="w-full h-9 px-3 rounded-lg border border-light-border"
                    />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">ID Proof Type</label>
                        <input
                            type="text"
                            value={form.idProofType}
                            onChange={(e) => setForm({ ...form, idProofType: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">ID Last 4 Digits</label>
                        <input
                            type="text"
                            maxLength={12}
                            value={form.idProofLast4}
                            onChange={(e) => setForm({ ...form, idProofLast4: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Badge No</label>
                        <input
                            type="text"
                            value={form.badgeNo}
                            onChange={(e) => setForm({ ...form, badgeNo: e.target.value })}
                            placeholder="V-102"
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Vehicle No</label>
                        <input
                            type="text"
                            value={form.vehicleNo}
                            onChange={(e) => setForm({ ...form, vehicleNo: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums uppercase"
                        />
                    </div>
                </div>
                <div>
                    <label className="font-semibold block mb-1">Remarks</label>
                    <textarea
                        rows={2}
                        value={form.remarks}
                        onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                        className="w-full p-2.5 rounded-lg border border-light-border resize-none"
                    />
                </div>
            </div>
        </SlideOverDrawer>
    );
}
