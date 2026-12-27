"use client";

import React, { useEffect, useState } from "react";
import { MapPin, Loader2, Plus, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { TransportRoute, TransportStop, TransportVehicle } from "../../types/transport.types";

interface RouteFormDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
    vehicles: TransportVehicle[];
    editingRoute: TransportRoute | null;
}

export default function RouteFormDrawer({
    isOpen,
    onClose,
    instituteId,
    vehicles,
    editingRoute
}: RouteFormDrawerProps) {
    const qc = useQueryClient();
    const isEdit = Boolean(editingRoute);

    const [form, setForm] = useState({
        routeCode: "",
        routeName: "",
        vehicleId: "",
        startPoint: "",
        endPoint: "",
        monthlyFee: "0",
        isActive: true
    });
    const [stops, setStops] = useState<TransportStop[]>([]);

    useEffect(() => {
        if (!isOpen) return;
        if (editingRoute) {
            setForm({
                routeCode: editingRoute.routeCode,
                routeName: editingRoute.routeName,
                vehicleId: editingRoute.vehicleId ? String(editingRoute.vehicleId) : "",
                startPoint: editingRoute.startPoint,
                endPoint: editingRoute.endPoint,
                monthlyFee: String(editingRoute.monthlyFee),
                isActive: editingRoute.isActive
            });
            setStops(editingRoute.stops || []);
        } else {
            setForm({
                routeCode: "",
                routeName: "",
                vehicleId: "",
                startPoint: "",
                endPoint: "",
                monthlyFee: "0",
                isActive: true
            });
            setStops([]);
        }
    }, [isOpen, editingRoute]);

    const addStop = () => {
        setStops((prev) => [
            ...prev,
            {
                stopName: "",
                pickupTime: "07:30",
                dropTime: "14:30",
                stopFee: null,
                sequenceOrder: prev.length + 1
            }
        ]);
    };

    const updateStop = (idx: number, patch: Partial<TransportStop>) => {
        setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
    };

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload = {
                ...(!isEdit ? { instituteId } : {}),
                routeCode: form.routeCode.trim().toUpperCase(),
                routeName: form.routeName.trim(),
                vehicleId: form.vehicleId ? Number(form.vehicleId) : null,
                startPoint: form.startPoint.trim(),
                endPoint: form.endPoint.trim(),
                monthlyFee: Number(form.monthlyFee) || 0,
                isActive: form.isActive,
                stops: stops
                    .filter((s) => s.stopName.trim())
                    .map((s, i) => ({
                        stopName: s.stopName.trim(),
                        pickupTime: s.pickupTime,
                        dropTime: s.dropTime,
                        stopFee: s.stopFee != null ? Number(s.stopFee) : null,
                        sequenceOrder: i + 1
                    }))
            };
            return isEdit && editingRoute
                ? ApiClient.patch(`${BASE_URL}/transport/routes/${editingRoute.id}`, payload)
                : ApiClient.post(`${BASE_URL}/transport/routes`, payload);
        },
        onSuccess: () => {
            toast.success(isEdit ? "Route updated" : "Route created");
            qc.invalidateQueries({ queryKey: ["transport"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to save route"))
    });

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title={isEdit ? "Edit Route & Stops" : "Create Transport Route"}
            subtitle="Link a vehicle, set monthly reference fee, and define stops."
            icon={<MapPin size={15} />}
            size="xl"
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
                        {isEdit ? "Save Route" : "Create Route"}
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Route Code *</label>
                        <input
                            type="text"
                            value={form.routeCode}
                            onChange={(e) => setForm({ ...form, routeCode: e.target.value })}
                            placeholder="R-01"
                            className="w-full h-9 px-3 rounded-lg border border-light-border uppercase tabular-nums"
                            required
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="font-semibold block mb-1">Route Name *</label>
                        <input
                            type="text"
                            value={form.routeName}
                            onChange={(e) => setForm({ ...form, routeName: e.target.value })}
                            placeholder="e.g. West Zone Express"
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                            required
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Start Point *</label>
                        <input
                            type="text"
                            value={form.startPoint}
                            onChange={(e) => setForm({ ...form, startPoint: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                            required
                        />
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">End Point *</label>
                        <input
                            type="text"
                            value={form.endPoint}
                            onChange={(e) => setForm({ ...form, endPoint: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border"
                            required
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="font-semibold block mb-1">Assigned Vehicle</label>
                        <select
                            value={form.vehicleId}
                            onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
                            className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="">Unassigned</option>
                            {vehicles.map((v) => (
                                <option key={v.id} value={v.id}>
                                    {v.vehicleNumber} ({v.capacity} seats)
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="font-semibold block mb-1">Monthly Route Fee (₹)</label>
                        <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={form.monthlyFee}
                            onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                        />
                    </div>
                </div>

                {/* Stops Builder */}
                <div className="space-y-2.5 pt-2">
                    <div className="flex items-center justify-between">
                        <span className="font-semibold text-black">Route Stops ({stops.length})</span>
                        <button
                            type="button"
                            onClick={addStop}
                            className="h-7 px-2.5 rounded-md border border-light-border bg-white hover:bg-neutral-50 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                            <Plus size={12} /> Add Stop
                        </button>
                    </div>
                    {stops.length === 0 ? (
                        <div className="p-4 rounded-lg border border-dashed border-light-border text-center text-black/45">
                            No stops added yet.
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {stops.map((stop, idx) => (
                                <div
                                    key={idx}
                                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-light-border bg-neutral-50/70"
                                >
                                    <input
                                        type="text"
                                        placeholder="Stop name"
                                        value={stop.stopName}
                                        onChange={(e) => updateStop(idx, { stopName: e.target.value })}
                                        className="col-span-4 h-8 px-2.5 rounded border border-light-border bg-white"
                                        required
                                    />
                                    <input
                                        type="time"
                                        value={stop.pickupTime}
                                        onChange={(e) => updateStop(idx, { pickupTime: e.target.value })}
                                        className="col-span-2 h-8 px-1.5 rounded border border-light-border bg-white tabular-nums"
                                        required
                                    />
                                    <input
                                        type="time"
                                        value={stop.dropTime}
                                        onChange={(e) => updateStop(idx, { dropTime: e.target.value })}
                                        className="col-span-2 h-8 px-1.5 rounded border border-light-border bg-white tabular-nums"
                                        required
                                    />
                                    <input
                                        type="number"
                                        min={0}
                                        placeholder="Fee ₹"
                                        value={stop.stopFee ?? ""}
                                        onChange={(e) =>
                                            updateStop(idx, {
                                                stopFee: e.target.value ? Number(e.target.value) : null
                                            })
                                        }
                                        className="col-span-3 h-8 px-2 rounded border border-light-border bg-white tabular-nums"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setStops((p) => p.filter((_, i) => i !== idx))}
                                        className="col-span-1 h-8 flex items-center justify-center text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </SlideOverDrawer>
    );
}
