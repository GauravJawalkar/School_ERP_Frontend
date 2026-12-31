"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { UserPlus, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import type { TransportRoute } from "../../types/transport.types";
import { Select, SelectOption } from "@/shared_components/Commons/Select";
import { useInfiniteSelectOptions } from "@/hooks/useInfiniteSelectOptions";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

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

    const [studentId, setStudentId] = useState("");
    const [pinnedStudent, setPinnedStudent] = useState<SelectOption | null>(null);
    const [academicYearId, setAcademicYearId] = useState(defaultYear);
    const [routeId, setRouteId] = useState("");
    const [stopId, setStopId] = useState("");
    const [monthlyFeeOverride, setMonthlyFeeOverride] = useState("");

    useEffect(() => {
        if (!isOpen) return;
        setStudentId("");
        setPinnedStudent(null);
        setAcademicYearId(defaultYear);
        setRouteId(routes[0]?.id ? String(routes[0].id) : "");
        setStopId("");
        setMonthlyFeeOverride("");
    }, [isOpen, defaultYear, routes]);

    const selectedRoute = useMemo(
        () => routes.find((r) => String(r.id) === routeId) || null,
        [routes, routeId]
    );

    const fetchStudentsPage = useCallback(
        async ({ search, page, limit }: { search: string; page: number; limit: number }) => {
            const res = await ApiClient.get(`${BASE_URL}/student`, {
                params: {
                    instituteId,
                    status: "ACTIVE",
                    page,
                    limit,
                    ...(search ? { search } : {})
                }
            });
            return {
                data: res.data?.data || [],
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
        (st: any): SelectOption => ({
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

    const studentSelect = useInfiniteSelectOptions<any>({
        queryKey: ["transportStudentSearch", instituteId],
        fetchPage: fetchStudentsPage,
        mapOption: mapStudentOption,
        limit: 20,
        enabled: isOpen && Boolean(instituteId),
        pinnedOption: pinnedStudent
    });

    const assignMutation = useMutation({
        mutationFn: () =>
            ApiClient.post(`${BASE_URL}/transport/assignments`, {
                instituteId,
                academicYearId: Number(academicYearId),
                studentId: Number(studentId),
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
                if (!studentId || !routeId || !academicYearId) {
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
                        disabled={assignMutation.isPending || !studentId || !routeId}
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
                    <Select
                        size="sm"
                        value={studentId}
                        required
                        className="w-full"
                        placeholder="Select student..."
                        searchPlaceholder="Search student by name, email, or phone..."
                        options={studentSelect.options}
                        selectedOption={studentSelect.selectedOption}
                        searchValue={studentSelect.searchQuery}
                        onSearchChange={studentSelect.onSearchChange}
                        isSearching={studentSelect.isFetching && !studentSelect.isLoadingMore}
                        hasMore={studentSelect.hasMore}
                        isLoadingMore={studentSelect.isLoadingMore}
                        onLoadMore={studentSelect.onLoadMore}
                        emptyText="No active students found"
                        onChange={(val) => {
                            setStudentId(val);
                            const found = studentSelect.options.find(
                                (o) => String(o.value) === val
                            );
                            setPinnedStudent(found || null);
                        }}
                    />
                </div>

                <div>
                    <label className="font-semibold block mb-1">Academic Year *</label>
                    <Select
                        size="sm"
                        value={academicYearId}
                        onChange={setAcademicYearId}
                        className="w-full"
                        options={academicYears.map((y) => ({ value: y.id, label: String(y.name) }))}
                    />
                </div>

                <div>
                    <label className="font-semibold block mb-1">Route *</label>
                    <Select
                        size="sm"
                        value={routeId}
                        onChange={(val) => {
                            setRouteId(val);
                            setStopId("");
                        }}
                        className="w-full"
                        options={[
                            { value: "", label: "Select route..." },
                            ...routes.map((r) => ({
                                value: r.id,
                                label: `${r.routeCode} · ${r.routeName} (${r.assignedCount}/${r.vehicleCapacity ?? "∞"} seats)`
                            }))
                        ]}
                    />
                </div>

                {selectedRoute && selectedRoute.stops.length > 0 && (
                    <div>
                        <label className="font-semibold block mb-1">Stop (Optional)</label>
                        <Select
                            size="sm"
                            value={stopId}
                            onChange={setStopId}
                            className="w-full"
                            options={[
                                { value: "", label: "No specific stop" },
                                ...selectedRoute.stops.map((s) => ({
                                    value: s.id,
                                    label: `${s.stopName} (${s.pickupTime})${s.stopFee != null ? ` · ₹${s.stopFee}` : ""}`
                                }))
                            ]}
                        />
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
