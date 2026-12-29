"use client";

import React, { useMemo, useState } from "react";
import { Plus, Power } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    DataTable,
    DataTableColumn,
    DataTableStatusBadge
} from "@/shared_components/Commons/DataTable";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useAuthStore } from "@/store/authStore";
import AddSuperAdminDrawer from "./AddSuperAdminDrawer";

interface PlatformAdminRow {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    gender: string;
    isActive: boolean;
    createdAt: string;
}

export default function PlatformAdminsTab() {
    const qc = useQueryClient();
    const currentUserId = useAuthStore((s) => s.user?.id);
    const [showDrawer, setShowDrawer] = useState(false);

    const { data: admins = [], isLoading } = useQuery<PlatformAdminRow[]>({
        queryKey: ["platformAdmins"],
        queryFn: async () => (await ApiClient.get(`${BASE_URL}/saas/admins`)).data?.data || [],
        staleTime: 30_000,
        refetchOnWindowFocus: false
    });

    const toggleStatus = useMutation({
        mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
            ApiClient.patch(`${BASE_URL}/saas/admins/${id}/status`, { isActive }),
        onSuccess: (res) => {
            toast.success(res.data?.message || "Status updated");
            qc.invalidateQueries({ queryKey: ["platformAdmins"] });
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to update status"))
    });

    const columns: DataTableColumn<PlatformAdminRow>[] = useMemo(
        () => [
            {
                id: "name",
                header: "Administrator",
                isAlwaysVisible: true,
                sortable: true,
                accessorFn: (r) => `${r.firstName} ${r.lastName}`,
                cell: ({ row }) => (
                    <div>
                        <p className="font-semibold text-black text-xs">
                            {row.firstName} {row.lastName}
                            {String(row.id) === String(currentUserId) && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-neutral-100 text-[11px] font-medium text-black/60">
                                    You
                                </span>
                            )}
                        </p>
                        <p className="text-[11px] text-black/50">{row.email}</p>
                    </div>
                )
            },
            {
                id: "phone",
                header: "Phone",
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums text-black/75">{row.phone || "—"}</span>
                )
            },
            {
                id: "createdAt",
                header: "Added On",
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums text-black/60">
                        {new Date(row.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric"
                        })}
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
        [currentUserId]
    );

    return (
        <div className="space-y-4">
            <DataTable<PlatformAdminRow>
                tableId="platform-admins-table"
                title="Platform Administrators"
                subtitle="Manage internal SUPER_ADMIN accounts with full SaaS access."
                data={admins}
                columns={columns}
                isLoading={isLoading}
                getRowId={(r) => r.id}
                searchKeys={["firstName", "lastName", "email", "phone"]}
                primaryAction={{
                    label: "Add Super Admin",
                    icon: <Plus size={14} />,
                    onClick: () => setShowDrawer(true)
                }}
                actions={(row) => {
                    const isSelf = String(row.id) === String(currentUserId);
                    if (isSelf && row.isActive) return [];
                    return [
                        {
                            label: row.isActive ? "Deactivate" : "Activate",
                            icon: <Power size={14} />,
                            danger: row.isActive,
                            onClick: () =>
                                toggleStatus.mutate({ id: row.id, isActive: !row.isActive })
                        }
                    ];
                }}
                emptyState={{
                    title: "No platform administrators found",
                    description: "Add a SUPER_ADMIN account to share platform operations."
                }}
            />

            <AddSuperAdminDrawer isOpen={showDrawer} onClose={() => setShowDrawer(false)} />
        </div>
    );
}
