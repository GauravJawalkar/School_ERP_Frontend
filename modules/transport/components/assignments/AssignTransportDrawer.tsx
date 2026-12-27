"use client";

import React, { useEffect, useMemo, useState } from "react";
import { UserPlus, Loader2, Search, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { TransportRoute } from "../../types/transport.types";

interface AssignTransportDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    instituteId?: number;
    academicYears: Array<{ id: number; name: string; isActive: boolean }>;
    routes: TransportRoute[];
}

export default function AssignTransportDrawer({
    isOpen,
    onClose,
    instituteId,
    academicYears,
    routes
}: AssignTransportDrawerProps) {
    const qc = useQueryClient();
    const defaultYear = String(
        academicYears.find((y) => y.isActive)?.id || academicYears[0]?.id || ""
    );

    const [searchText, setSearchText] = useState("");
    const [debounced, setDebounced] = useState("");
    const [student, setStudent] = useState<{ id: number; name: string } | null>(null);
    const [academicYearId, setAcademicYearId] = useState(defaultYear);
    const [routeId, setRouteId] = useState("");
    const [stopId, setStopId] = useState("");
    const [monthlyFeeOverride, setMonthlyFeeOverride] = useState("");

    useEffect(() => {
        const t = setTimeout(() => setDebounced(searchText.trim()), 250);
        return () => clearTimeout(t);
    }, [searchText]);

    useEffect(() => {
        if (!isOpen) return;
        setSearchText("");
        setStudent(null);
        setAcademicYearId(defaultYear);
        setRouteId(routes[0]?.id ? String(routes[0].id) : "");
        setStopId("");
        setMonthlyFeeOverride("");
    }, [isOpen, defaultYear, routes]);

    const selectedRoute = useMemo(
        () => routes.find((r) => String(r.id) === routeId) || null,
        [routes, routeId]
    );

    const { data: students = [], isFetching } = useQuery<any[]>({
        queryKey: ["transportStudentSearch", instituteId, debounced],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/student`, {
                params: {
                    instituteId,
                    status: "ACTIVE",
                    limit: 12,
                    ...(debounced ? { search: debounced } : {})
                }
            });
            return res.data?.data || [];
        },
        enabled: isOpen && Boolean(instituteId) && !student,
        staleTime: 15_000,
        refetchOnWindowFocus: false
    });

    const assignMutation = useMutation({
        mutationFn: () =>
            ApiClient.post(`${BASE_URL}/transport/assignments`, {
                instituteId,
                academicYearId: Number(academicYearId),
                studentId: student!.id,
                routeId: Number(routeId),
                stopId: stopId ? Number(stopId) : null,
                monthlyFeeOverride: monthlyFeeOverride ? Number(monthlyFeeOverride) : null
            }),
        onSuccess: () => {
            toast.success("Student assigned to route");
            qc.invalidateQueries({ queryKey: ["transport"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to assign student"))
    });

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Assign Student to Route"
            subtitle="Seat capacity is checked atomically before saving."
            icon={<UserPlus size={15} />}
            size="md"
            onSubmit={(e) => {
                e.preventDefault();
                if (!student || !routeId || !academicYearId) {
                    return toast.error("Select student, academic year, and route");
                }
                assignMutation.mutate();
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
                        disabled={assignMutation.isPending || !student || !routeId}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {assignMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        Assign Student
                    </button>
                </>
            }
        >
            <div className="space-y-4 text-xs">
                <div>
                    <label className="font-semibold block mb-1">Student *</label>
                    {student ? (
                        <div className="flex items-center justify-between p-2.5 rounded-lg border border-black/15 bg-neutral-50">
                            <span className="font-semibold text-black">{student.name}</span>
                            <button
                                type="button"
                                onClick={() => setStudent(null)}
                                className="p-1 rounded hover:bg-neutral-200 cursor-pointer"
                            >
                                <X size={13} />
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="relative">
                                <Search
                                    size={13}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
                                />
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder="Search student..."
                                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-light-border"
                                />
                            </div>
                            <div className="max-h-40 overflow-y-auto rounded-lg border border-light-border divide-y divide-light-border bg-white">
                                {isFetching ? (
                                    <div className="p-3 text-black/50 flex items-center gap-2">
                                        <Loader2 size={12} className="animate-spin" /> Loading...
                                    </div>
                                ) : students.length === 0 ? (
                                    <div className="p-3 text-black/45">No students found.</div>
                                ) : (
                                    students.map((st) => (
                                        <button
                                            key={st.id}
                                            type="button"
                                            onClick={() =>
                                                setStudent({
                                                    id: st.id,
                                                    name: `${st.firstName} ${st.lastName}`
                                                })
                                            }
                                            className="w-full px-3 py-2 text-left hover:bg-neutral-50 flex items-center justify-between cursor-pointer"
                                        >
                                            <span className="font-medium text-black">
                                                {st.firstName} {st.lastName}
                                            </span>
                                            <span className="text-[11px] text-black/45 tabular-nums">
                                                {st.className ? `Class ${st.className}` : "—"}
                                            </span>
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div>
                    <label className="font-semibold block mb-1">Academic Year *</label>
                    <select
                        value={academicYearId}
                        onChange={(e) => setAcademicYearId(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white"
                    >
                        {academicYears.map((y) => (
                            <option key={y.id} value={y.id}>
                                {y.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="font-semibold block mb-1">Route *</label>
                    <select
                        value={routeId}
                        onChange={(e) => {
                            setRouteId(e.target.value);
                            setStopId("");
                        }}
                        className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white"
                    >
                        <option value="">Select route...</option>
                        {routes.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.routeCode} · {r.routeName} (
                                {r.assignedCount}/{r.vehicleCapacity ?? "∞"} seats)
                            </option>
                        ))}
                    </select>
                </div>

                {selectedRoute && selectedRoute.stops.length > 0 && (
                    <div>
                        <label className="font-semibold block mb-1">Stop (Optional)</label>
                        <select
                            value={stopId}
                            onChange={(e) => setStopId(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg border border-light-border bg-white"
                        >
                            <option value="">No specific stop</option>
                            {selectedRoute.stops.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.stopName} ({s.pickupTime})
                                    {s.stopFee != null ? ` · ₹${s.stopFee}` : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div>
                    <label className="font-semibold block mb-1">
                        Monthly Fee Override (₹, Optional)
                    </label>
                    <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={monthlyFeeOverride}
                        onChange={(e) => setMonthlyFeeOverride(e.target.value)}
                        placeholder={
                            selectedRoute ? `Default ₹${selectedRoute.monthlyFee}` : "Optional"
                        }
                        className="w-full h-9 px-3 rounded-lg border border-light-border tabular-nums"
                    />
                </div>
            </div>
        </SlideOverDrawer>
    );
}
