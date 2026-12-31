"use client";

import React, { useMemo, useState } from "react";
import { Building2, Bus, Plus, Pencil, Trash2, UserPlus, Download } from "lucide-react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import toast from "react-hot-toast";
import { RouteGuard } from "@/shared_components/Auth/RouteGuard";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import {
    DataTable,
    DataTableColumn,
    DataTableStatusBadge
} from "@/shared_components/Commons/DataTable";
import { usePermission } from "@/hooks/usePermission";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useOperationsSchoolContext } from "@/hooks/useOperationsSchoolContext";
import type {
    TransportAssignment,
    TransportRoute,
    TransportVehicle
} from "../types/transport.types";
import VehicleFormDrawer from "../components/vehicles/VehicleFormDrawer";
import RouteFormDrawer from "../components/routes/RouteFormDrawer";
import AssignTransportDrawer from "../components/assignments/AssignTransportDrawer";
import { Select } from "@/shared_components/Commons/Select";
import { formatClassLabel } from "@/lib/utils/formatClassLabel";

function TransportContent() {
    const qc = useQueryClient();
    const { can } = usePermission();
    const canManageVehicles = can("transport.vehicle.manage");
    const canCreateRoute = can("transport.route.create");
    const canUpdateRoute = can("transport.route.update");
    const canDeleteRoute = can("transport.route.delete");
    const canAssign = can("transport.student.assign");
    const canReport = can("transport.report");

    const {
        isSuperAdmin,
        schools,
        selectedSchoolSlug,
        setSelectedSchoolSlug,
        activeSchoolId,
        academicYears,
        needsSchoolSelection
    } = useOperationsSchoolContext();

    const [activeTab, setActiveTab] = useState<"routes" | "vehicles" | "assignments">("routes");
    const [showVehicleDrawer, setShowVehicleDrawer] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<TransportVehicle | null>(null);
    const [showRouteDrawer, setShowRouteDrawer] = useState(false);
    const [editingRoute, setEditingRoute] = useState<TransportRoute | null>(null);
    const [showAssignDrawer, setShowAssignDrawer] = useState(false);
    const [assignPage, setAssignPage] = useState(1);
    const [assignPageSize, setAssignPageSize] = useState(15);
    const [assignSearch, setAssignSearch] = useState("");
    const debouncedAssignSearch = useDebounce(assignSearch.trim(), 300);

    const params = isSuperAdmin && activeSchoolId ? { instituteId: activeSchoolId } : {};

    const { data: vehicles = [], isLoading: vehiclesLoading } = useQuery<TransportVehicle[]>({
        queryKey: ["transport", "vehicles", activeSchoolId],
        queryFn: async () => (await ApiClient.get(`${BASE_URL}/transport/vehicles`, { params })).data?.data || [],
        enabled: Boolean(activeSchoolId),
        staleTime: 25_000,
        refetchOnWindowFocus: false
    });

    const { data: routes = [], isLoading: routesLoading } = useQuery<TransportRoute[]>({
        queryKey: ["transport", "routes", activeSchoolId],
        queryFn: async () => (await ApiClient.get(`${BASE_URL}/transport/routes`, { params })).data?.data || [],
        enabled: Boolean(activeSchoolId),
        staleTime: 25_000,
        refetchOnWindowFocus: false
    });

    const {
        data: assignmentsRes,
        isLoading: assignmentsLoading,
        isFetching: assignmentsFetching
    } = useQuery({
        queryKey: ["transport", "assignments", activeSchoolId, assignPage, assignPageSize, debouncedAssignSearch],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/transport/assignments`, {
                params: {
                    ...params,
                    page: assignPage,
                    limit: assignPageSize,
                    ...(debouncedAssignSearch ? { search: debouncedAssignSearch } : {})
                }
            });
            return {
                data: (res.data?.data || []) as TransportAssignment[],
                pagination: res.data?.pagination || {
                    total: (res.data?.data || []).length,
                    page: assignPage,
                    limit: assignPageSize,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        enabled: Boolean(activeSchoolId),
        staleTime: 25_000,
        refetchOnWindowFocus: false
    });
    const assignments = assignmentsRes?.data || [];
    const assignPagination = assignmentsRes?.pagination || { total: 0, page: assignPage, limit: assignPageSize, totalPages: 1 };

    const deleteVehicle = useMutation({
        mutationFn: (id: number) => ApiClient.delete(`${BASE_URL}/transport/vehicles/${id}`),
        onSuccess: () => {
            toast.success("Vehicle deleted");
            qc.invalidateQueries({ queryKey: ["transport"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to delete vehicle"))
    });

    const deleteRoute = useMutation({
        mutationFn: (id: number) => ApiClient.delete(`${BASE_URL}/transport/routes/${id}`),
        onSuccess: () => {
            toast.success("Route deleted");
            qc.invalidateQueries({ queryKey: ["transport"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to delete route"))
    });

    const removeAssignment = useMutation({
        mutationFn: (id: number) => ApiClient.delete(`${BASE_URL}/transport/assignments/${id}`),
        onSuccess: () => {
            toast.success("Student unassigned");
            qc.invalidateQueries({ queryKey: ["transport"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to remove assignment"))
    });

    const routeColumns: DataTableColumn<TransportRoute>[] = useMemo(
        () => [
            {
                id: "route",
                header: "Route",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "routeName",
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-black text-xs">
                            <span className="tabular-nums text-black/50 mr-1.5">{row.routeCode}</span>
                            {row.routeName}
                        </p>
                        <p className="text-[11px] text-black/50 mt-0.5">
                            {row.startPoint} → {row.endPoint} · {row.stops.length} stops
                        </p>
                    </div>
                )
            },
            {
                id: "vehicle",
                header: "Vehicle & Driver",
                cell: ({ row }) =>
                    row.vehicleNumber ? (
                        <div className="text-xs">
                            <p className="font-medium text-black tabular-nums">{row.vehicleNumber}</p>
                            <p className="text-[11px] text-black/50">{row.driverName}</p>
                        </div>
                    ) : (
                        <span className="text-xs text-black/35">Unassigned</span>
                    )
            },
            {
                id: "occupancy",
                header: "Seats",
                align: "center",
                cell: ({ row }) => (
                    <span className="text-xs font-semibold tabular-nums">
                        {row.assignedCount} / {row.vehicleCapacity ?? "∞"}
                    </span>
                )
            },
            {
                id: "fee",
                header: "Monthly Fee",
                align: "right",
                cell: ({ row }) => (
                    <span className="text-xs font-semibold tabular-nums">
                        ₹{row.monthlyFee.toFixed(0)}
                    </span>
                )
            },
            {
                id: "status",
                header: "Status",
                cell: ({ row }) => (
                    <DataTableStatusBadge
                        status={row.isActive ? "Active" : "Inactive"}
                        variant={row.isActive ? "active" : "inactive"}
                    />
                )
            }
        ],
        []
    );

    const vehicleColumns: DataTableColumn<TransportVehicle>[] = useMemo(
        () => [
            {
                id: "vehicleNumber",
                header: "Vehicle",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "vehicleNumber",
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-black text-xs tabular-nums">
                            {row.vehicleNumber}
                        </p>
                        <p className="text-[11px] text-black/50">
                            {row.vehicleType} {row.model ? `· ${row.model}` : ""}
                        </p>
                    </div>
                )
            },
            {
                id: "driver",
                header: "Driver",
                cell: ({ row }) => (
                    <div className="text-xs">
                        <p className="font-medium text-black">{row.driverName}</p>
                        <p className="text-[11px] text-black/50 tabular-nums">{row.driverPhone}</p>
                    </div>
                )
            },
            {
                id: "capacity",
                header: "Capacity",
                align: "center",
                cell: ({ row }) => (
                    <span className="text-xs font-semibold tabular-nums">{row.capacity} seats</span>
                )
            },
            {
                id: "expiry",
                header: "Insurance / Fitness",
                cell: ({ row }) => (
                    <div className="text-[11px] text-black/60 tabular-nums">
                        <p>Ins: {row.insuranceExpiry || "—"}</p>
                        <p>Fit: {row.fitnessExpiry || "—"}</p>
                    </div>
                )
            },
            {
                id: "status",
                header: "Status",
                cell: ({ row }) => (
                    <DataTableStatusBadge
                        status={row.status}
                        variant={
                            row.status === "ACTIVE"
                                ? "active"
                                : row.status === "MAINTENANCE"
                                  ? "warning"
                                  : "inactive"
                        }
                    />
                )
            }
        ],
        []
    );

    const assignmentColumns: DataTableColumn<TransportAssignment>[] = useMemo(
        () => [
            {
                id: "studentName",
                header: "Student",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "studentName",
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-black text-xs">{row.studentName}</p>
                        <p className="text-[11px] text-black/50 tabular-nums">
                            {row.className ? formatClassLabel(row.className) : "—"}
                            {row.admissionNo ? ` · #${row.admissionNo}` : ""}
                        </p>
                    </div>
                )
            },
            {
                id: "routeName",
                header: "Route & Stop",
                cell: ({ row }) => (
                    <div className="text-xs">
                        <p className="font-medium text-black">
                            {row.routeCode} · {row.routeName}
                        </p>
                        <p className="text-[11px] text-black/50 tabular-nums">
                            {row.stopName || "General"}
                            {row.pickupTime ? ` · Pickup ${row.pickupTime}` : ""}
                        </p>
                    </div>
                )
            },
            {
                id: "fee",
                header: "Monthly Fee",
                align: "right",
                cell: ({ row }) => (
                    <span className="text-xs font-semibold tabular-nums">
                        ₹{row.effectiveMonthlyFee.toFixed(0)}
                    </span>
                )
            },
            {
                id: "assignedDate",
                header: "Assigned On",
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums text-black/65">{row.assignedDate}</span>
                )
            }
        ],
        []
    );

    const totalCapacity = vehicles.reduce((a, v) => a + v.capacity, 0);
    const utilizationPct =
        totalCapacity > 0 ? Math.round((assignments.length / totalCapacity) * 100) : 0;

    const handleDownloadCsv = async () => {
        try {
            const res = await ApiClient.get(`${BASE_URL}/transport/reports`, {
                params: { ...params, format: "csv" },
                responseType: "blob"
            });
            const url = URL.createObjectURL(res.data);
            const a = document.createElement("a");
            a.href = url;
            a.download = "transport-report.csv";
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            toast.error(extractApiErrorMessage(err, "Failed to export CSV"));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-black">Transport</h1>
                    <p className="text-xs text-black/55 mt-0.5">
                        Manage vehicles, drivers, routes, stops, and student bus assignments.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin && (
                        <div className="flex items-center gap-2">
                            <Building2 size={14} className="text-black/50" />
                            <Select
                                size="sm"
                                value={selectedSchoolSlug}
                                onChange={setSelectedSchoolSlug}
                                className="min-w-[190px]"
                                options={[
                                    { value: "", label: "Select School Campus..." },
                                    ...schools.map((s) => ({ value: s.schoolSlug, label: String(s.schoolName) }))
                                ]}
                            />
                        </div>
                    )}
                    {activeSchoolId && canReport && (
                        <button
                            type="button"
                            onClick={handleDownloadCsv}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-50"
                        >
                            <Download size={14} /> Export CSV
                        </button>
                    )}
                    {activeSchoolId && (
                        <CanAccess permission="transport.student.assign">
                            <button
                                type="button"
                                onClick={() => setShowAssignDrawer(true)}
                                className="h-9 px-3.5 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-800"
                            >
                                <UserPlus size={14} /> Assign Student
                            </button>
                        </CanAccess>
                    )}
                </div>
            </div>

            {needsSchoolSelection ? (
                <div className="rounded-xl border border-dashed border-light-border bg-neutral-50/50 py-16 text-center">
                    <Bus size={28} className="mx-auto text-black/25 mb-2" />
                    <p className="text-sm font-semibold text-black/70">Select a school campus</p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {[
                            { label: "Vehicles", value: vehicles.length },
                            { label: "Routes", value: routes.length },
                            { label: "Assigned Students", value: assignments.length },
                            { label: "Seat Utilization", value: `${utilizationPct}%` }
                        ].map((k) => (
                            <div
                                key={k.label}
                                className="p-4 rounded-xl border border-light-border bg-white"
                            >
                                <p className="text-[11px] text-black/50 font-medium">{k.label}</p>
                                <p className="text-xl font-bold text-black tabular-nums mt-1">
                                    {k.value}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-center gap-1 border-b border-light-border">
                        {[
                            { id: "routes", label: "Routes & Stops" },
                            { id: "vehicles", label: "Vehicles & Drivers" },
                            { id: "assignments", label: "Student Assignments" }
                        ].map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setActiveTab(t.id as any)}
                                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                                    activeTab === t.id
                                        ? "border-black text-black"
                                        : "border-transparent text-black/50 hover:text-black"
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {activeTab === "routes" && (
                        <DataTable<TransportRoute>
                            tableId="transport-routes-table"
                            data={routes}
                            columns={routeColumns}
                            isLoading={routesLoading}
                            getRowId={(r) => r.id}
                            searchKeys={["routeName", "routeCode", "startPoint", "endPoint"]}
                            primaryAction={
                                canCreateRoute
                                    ? {
                                          label: "New Route",
                                          icon: <Plus size={14} />,
                                          onClick: () => {
                                              setEditingRoute(null);
                                              setShowRouteDrawer(true);
                                          }
                                      }
                                    : undefined
                            }
                            actions={(row) => [
                                ...(canUpdateRoute
                                    ? [
                                          {
                                              label: "Edit Route & Stops",
                                              icon: <Pencil size={14} />,
                                              onClick: () => {
                                                  setEditingRoute(row);
                                                  setShowRouteDrawer(true);
                                              }
                                          }
                                      ]
                                    : []),
                                ...(canDeleteRoute
                                    ? [
                                          {
                                              label: "Delete Route",
                                              icon: <Trash2 size={14} />,
                                              danger: true,
                                              onClick: () => {
                                                  if (window.confirm(`Delete route "${row.routeName}"?`)) {
                                                      deleteRoute.mutate(row.id);
                                                  }
                                              }
                                          }
                                      ]
                                    : [])
                            ]}
                            emptyState={{
                                title: "No transport routes",
                                description: "Add vehicles and create routes to assign students."
                            }}
                        />
                    )}

                    {activeTab === "vehicles" && (
                        <DataTable<TransportVehicle>
                            tableId="transport-vehicles-table"
                            data={vehicles}
                            columns={vehicleColumns}
                            isLoading={vehiclesLoading}
                            getRowId={(r) => r.id}
                            searchKeys={["vehicleNumber", "driverName", "driverPhone"]}
                            primaryAction={
                                canManageVehicles
                                    ? {
                                          label: "Add Vehicle",
                                          icon: <Plus size={14} />,
                                          onClick: () => {
                                              setEditingVehicle(null);
                                              setShowVehicleDrawer(true);
                                          }
                                      }
                                    : undefined
                            }
                            actions={
                                canManageVehicles
                                    ? (row) => [
                                          {
                                              label: "Edit Vehicle",
                                              icon: <Pencil size={14} />,
                                              onClick: () => {
                                                  setEditingVehicle(row);
                                                  setShowVehicleDrawer(true);
                                              }
                                          },
                                          {
                                              label: "Delete Vehicle",
                                              icon: <Trash2 size={14} />,
                                              danger: true,
                                              onClick: () => {
                                                  if (window.confirm(`Delete ${row.vehicleNumber}?`)) {
                                                      deleteVehicle.mutate(row.id);
                                                  }
                                              }
                                          }
                                      ]
                                    : undefined
                            }
                            emptyState={{
                                title: "No vehicles added",
                                description: "Add school buses or vans with driver contact details."
                            }}
                        />
                    )}

                    {activeTab === "assignments" && (
                        <DataTable<TransportAssignment>
                            tableId="transport-assignments-table"
                            data={assignments}
                            columns={assignmentColumns}
                            isLoading={assignmentsLoading}
                            getRowId={(r) => r.id}
                            searchPlaceholder="Search student, route name, or code..."
                            serverSide={{
                                enabled: true,
                                page: assignPagination.page,
                                pageSize: assignPagination.limit,
                                totalItems: assignPagination.total,
                                totalPages: assignPagination.totalPages,
                                searchQuery: assignSearch,
                                isFetching: assignmentsFetching,
                                onPageChange: setAssignPage,
                                onPageSizeChange: (newSize) => {
                                    setAssignPageSize(newSize);
                                    setAssignPage(1);
                                },
                                onSearchChange: (val) => {
                                    setAssignSearch(val);
                                    setAssignPage(1);
                                },
                                onResetFilters: () => {
                                    setAssignSearch("");
                                    setAssignPage(1);
                                }
                            }}
                            actions={
                                canAssign
                                    ? (row) => [
                                          {
                                              label: "Remove from Route",
                                              icon: <Trash2 size={14} />,
                                              danger: true,
                                              onClick: () => {
                                                  if (
                                                      window.confirm(
                                                          `Unassign ${row.studentName} from ${row.routeName}?`
                                                      )
                                                  ) {
                                                      removeAssignment.mutate(row.id);
                                                  }
                                              }
                                          }
                                      ]
                                    : undefined
                            }
                            emptyState={{
                                title: "No student assignments",
                                description: "Click Assign Student to map students to routes."
                            }}
                        />
                    )}
                </>
            )}

            <VehicleFormDrawer
                isOpen={showVehicleDrawer}
                onClose={() => setShowVehicleDrawer(false)}
                instituteId={activeSchoolId}
                editingVehicle={editingVehicle}
            />

            <RouteFormDrawer
                isOpen={showRouteDrawer}
                onClose={() => setShowRouteDrawer(false)}
                instituteId={activeSchoolId}
                vehicles={vehicles}
                editingRoute={editingRoute}
            />

            <AssignTransportDrawer
                isOpen={showAssignDrawer}
                onClose={() => setShowAssignDrawer(false)}
                instituteId={activeSchoolId}
                academicYears={academicYears}
                routes={routes}
            />
        </div>
    );
}

export default function TransportPage() {
    return (
        <RouteGuard permission="transport.view">
            <TransportContent />
        </RouteGuard>
    );
}
