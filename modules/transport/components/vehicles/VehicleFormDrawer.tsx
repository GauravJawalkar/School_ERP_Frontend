"use client";

import React, { useEffect, useState } from "react";
import { Bus, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { TransportVehicle, VehicleStatus, VehicleType } from "../../types/transport.types";

interface VehicleFormDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
    editingVehicle: TransportVehicle | null;
}

export default function VehicleFormDrawer({
    isOpen,
    onClose,
    instituteId,
    editingVehicle
}: VehicleFormDrawerProps) {
    const qc = useQueryClient();
    const isEdit = Boolean(editingVehicle);

    const [form, setForm] = useState({
        vehicleNumber: "",
        vehicleType: "BUS" as VehicleType,
        capacity: "40",
        model: "",
        driverName: "",
        driverPhone: "",
        driverLicenseNo: "",
        attendantName: "",
        attendantPhone: "",
        insuranceExpiry: "",
        fitnessExpiry: "",
        status: "ACTIVE" as VehicleStatus
    });

    useEffect(() => {
        if (!isOpen) return;
        if (editingVehicle) {
            setForm({
                vehicleNumber: editingVehicle.vehicleNumber,
                vehicleType: editingVehicle.vehicleType,
                capacity: String(editingVehicle.capacity),
                model: editingVehicle.model || "",
                driverName: editingVehicle.driverName,
                driverPhone: editingVehicle.driverPhone,
                driverLicenseNo: editingVehicle.driverLicenseNo || "",
                attendantName: editingVehicle.attendantName || "",
                attendantPhone: editingVehicle.attendantPhone || "",
                insuranceExpiry: editingVehicle.insuranceExpiry || "",
                fitnessExpiry: editingVehicle.fitnessExpiry || "",
                status: editingVehicle.status
            });
        } else {
            setForm({
                vehicleNumber: "",
                vehicleType: "BUS",
                capacity: "40",
                model: "",
                driverName: "",
                driverPhone: "",
                driverLicenseNo: "",
                attendantName: "",
                attendantPhone: "",
                insuranceExpiry: "",
                fitnessExpiry: "",
                status: "ACTIVE"
            });
        }
    }, [isOpen, editingVehicle]);

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload = {
                ...(!isEdit ? { instituteId } : {}),
                vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
                vehicleType: form.vehicleType,
                capacity: Number(form.capacity),
                model: form.model.trim() || null,
                driverName: form.driverName.trim(),
                driverPhone: form.driverPhone.trim(),
                driverLicenseNo: form.driverLicenseNo.trim() || null,
                attendantName: form.attendantName.trim() || null,
                attendantPhone: form.attendantPhone.trim() || null,
                insuranceExpiry: form.insuranceExpiry || null,
                fitnessExpiry: form.fitnessExpiry || null,
                status: form.status
            };
            return isEdit && editingVehicle
                ? ApiClient.patch(`${BASE_URL}/transport/vehicles/${editingVehicle.id}`, payload)
                : ApiClient.post(`${BASE_URL}/transport/vehicles`, payload);
        },
        onSuccess: () => {
            toast.success(isEdit ? "Vehicle updated" : "Vehicle added");
            qc.invalidateQueries({ queryKey: ["transport"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save vehicle"))
    });

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title={isEdit ? "Edit Vehicle" : "Add Vehicle"}
            subtitle="Record vehicle capacity, driver details, and document expiry dates."
            icon={<Bus size={15} />}
            size="lg"
            onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate();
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
                        disabled={saveMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {saveMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        {isEdit ? "Save Changes" : "Add Vehicle"}
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Vehicle Number *</label>
                        <input
                            type="text"
                            value={form.vehicleNumber}
                            onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
                            placeholder="MH-31-AB-1234"
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums uppercase"
                            required
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Type</label>
                        <select
                            value={form.vehicleType}
                            onChange={(e) =>
                                setForm({ ...form, vehicleType: e.target.value as VehicleType })
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="BUS">Bus</option>
                            <option value="MINI_BUS">Mini Bus</option>
                            <option value="VAN">Van</option>
                            <option value="OTHER">Other</option>
                        </select>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Seat Capacity *</label>
                        <input
                            type="number"
                            min={1}
                            max={120}
                            value={form.capacity}
                            onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                            required
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Driver Name *</label>
                        <input
                            type="text"
                            value={form.driverName}
                            onChange={(e) => setForm({ ...form, driverName: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                            required
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Driver Phone *</label>
                        <input
                            type="tel"
                            value={form.driverPhone}
                            onChange={(e) => setForm({ ...form, driverPhone: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                            required
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Driver License No</label>
                        <input
                            type="text"
                            value={form.driverLicenseNo}
                            onChange={(e) => setForm({ ...form, driverLicenseNo: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Status</label>
                        <select
                            value={form.status}
                            onChange={(e) =>
                                setForm({ ...form, status: e.target.value as VehicleStatus })
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="ACTIVE">Active</option>
                            <option value="MAINTENANCE">Maintenance</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Attendant Name</label>
                        <input
                            type="text"
                            value={form.attendantName}
                            onChange={(e) => setForm({ ...form, attendantName: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Attendant Phone</label>
                        <input
                            type="tel"
                            value={form.attendantPhone}
                            onChange={(e) => setForm({ ...form, attendantPhone: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Insurance Expiry</label>
                        <input
                            type="date"
                            value={form.insuranceExpiry}
                            onChange={(e) => setForm({ ...form, insuranceExpiry: e.target.value })}
                            className="w-full h-9 px-2.5 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Fitness Expiry</label>
                        <input
                            type="date"
                            value={form.fitnessExpiry}
                            onChange={(e) => setForm({ ...form, fitnessExpiry: e.target.value })}
                            className="w-full h-9 px-2.5 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>
                <div>
                    <label className="font-semibold block mb-1">Vehicle Model</label>
                    <input
                        type="text"
                        value={form.model}
                        onChange={(e) => setForm({ ...form, model: e.target.value })}
                        placeholder="e.g. Tata Starbus 40-Seater"
                        className="w-full h-9 px-3 rounded-lg border border-light-border"
                    />
                </div>
            </div>
        </SlideOverDrawer>
    );
}
