"use client";

import React, { useMemo, useState } from "react";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import {
    CirclePlus,
    ChevronDown,
    Pencil,
    Trash2,
    UserCog,
    UserRound,
    Plus
} from "lucide-react";
import Link from "next/link";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { schoolAdminsApi } from "@/interfaces/interface";
import { useRouter } from "next/navigation";
import AddAdminModal from "../drawers/AddAdminModal";
import DeleteInstituteDrawer from "../drawers/DeleteInstituteDrawer";
import DeleteSchoolAdminDrawer from "../drawers/DeleteSchoolAdminDrawer";
import toast from "react-hot-toast";
import { DataTable, DataTableColumn } from "@/shared_components/Commons/DataTable";

export function SchoolAdminsTable() {
    const [expandedSchool, setExpandedSchool] = useState<number | null>(null);
    const [openModal, setOpenModal] = useState(false);
    const [schoolToDelete, setSchoolToDelete] = useState<schoolAdminsApi | null>(null);
    const [adminToDelete, setAdminToDelete] = useState<{
        userId: string;
        name: string;
        email: string;
        schoolName: string;
        isActive: boolean;
    } | null>(null);
    const queryClient = useQueryClient();
    const [selectedSchool, setSelectedSchool] = useState({
        schoolName: "",
        schoolId: 0,
        schoolEmail: ""
    });
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearch = useDebounce(searchQuery.trim(), 300);
    const router = useRouter();

    const toggleAdminDrawer = (schoolId: number) => {
        setExpandedSchool((prev) => (prev === schoolId ? null : schoolId));
    };

    const {
        data: adminsRes,
        isLoading,
        isFetching,
        isError,
        refetch,
        error
    } = useQuery({
        queryKey: ["getSchoolAdmis", page, pageSize, debouncedSearch],
        queryFn: async () => {
            const params: Record<string, any> = { page, limit: pageSize };
            if (debouncedSearch) params.search = debouncedSearch;
            const response = await ApiClient.get(`${BASE_URL}/admin/allAdmins`, { params });
            return {
                data: (response.data?.data || []) as schoolAdminsApi[],
                pagination: response.data?.pagination || {
                    total: (response.data?.data || []).length,
                    page,
                    limit: pageSize,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
    const schoolAdmins = adminsRes?.data || [];
    const adminsPagination = adminsRes?.pagination || { total: 0, page, limit: pageSize, totalPages: 1 };

    const openAddAdminModal = (school: schoolAdminsApi) => {
        setSelectedSchool({
            schoolId: school.schoolId,
            schoolName: school.schoolName,
            schoolEmail: school?.schoolInfo?.emails?.primary || ""
        });
        setOpenModal(true);
    };

    const closeAddAdminModal = () => {
        setOpenModal(false);
        setSelectedSchool({ schoolName: "", schoolId: 0, schoolEmail: "" });
    };

    const updateUserStatus = async ({
        userId,
        isActive
    }: {
        userId: string;
        isActive: boolean;
    }) => {
        const response = await ApiClient.patch(
            `${BASE_URL}/institute/updateUserStatus`,
            { userId, isActive }
        );
        return response.data.data;
    };

    const handelUpdateUserStatusMutation = useMutation({
        mutationFn: updateUserStatus,
        onSuccess: (data) => {
            toast.success(
                `Admin has been ${data.isActive ? "activated" : "deactivated"}!`
            );
            queryClient.invalidateQueries({ queryKey: ["getSchoolAdmis"] });
            queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Failed to update admin status."))
    });

    const softDeleteAdminMutation = useMutation({
        mutationFn: async (userId: string) =>
            (await ApiClient.delete(`${BASE_URL}/institute/school-admin/${userId}`)).data,
        onSuccess: (data) => {
            toast.success(data?.message || "School admin deactivated.");
            setAdminToDelete(null);
            queryClient.invalidateQueries({ queryKey: ["getSchoolAdmis"] });
            queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Failed to deactivate school admin."))
    });

    const hardDeleteAdminMutation = useMutation({
        mutationFn: async (userId: string) =>
            (await ApiClient.delete(`${BASE_URL}/institute/school-admin/${userId}/hard`)).data,
        onSuccess: (data) => {
            toast.success(data?.message || "School admin permanently deleted.");
            setAdminToDelete(null);
            queryClient.invalidateQueries({ queryKey: ["getSchoolAdmis"] });
            queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
        },
        onError: (err: any) =>
            toast.error(extractApiErrorMessage(err, "Failed to delete school admin."))
    });

    const handleUpdateUserStatus = (data: {
        userId: string;
        isActive: boolean;
    }) => {
        handelUpdateUserStatusMutation.mutate(data);
    };

    const softDeleteSchoolMutation = useMutation({
        mutationFn: async (slug: string) => {
            const res = await ApiClient.delete(`${BASE_URL}/institute/${slug}`);
            return res.data;
        },
        onSuccess: (data) => {
            toast.success(data?.message || "School deactivated successfully.");
            setSchoolToDelete(null);
            queryClient.invalidateQueries({ queryKey: ["getSchoolAdmis"] });
            queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
        },
        onError: (err: any) => toast.error(extractApiErrorMessage(err, "Failed to deactivate school."))
    });

    const hardDeleteSchoolMutation = useMutation({
        mutationFn: async (slug: string) => {
            const res = await ApiClient.delete(`${BASE_URL}/institute/${slug}/hard`);
            return res.data;
        },
        onSuccess: (data) => {
            toast.success(data?.message || "School permanently deleted.");
            setSchoolToDelete(null);
            queryClient.invalidateQueries({ queryKey: ["getSchoolAdmis"] });
            queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
        },
        onError: (err: any) => toast.error(extractApiErrorMessage(err, "Failed to permanently delete school."))
    });

    const columns: DataTableColumn<schoolAdminsApi>[] = useMemo(
        () => [
            {
                id: "schoolName",
                header: "School Name",
                isAlwaysVisible: true,
                sortable: true,
                accessorKey: "schoolName",
                cell: ({ row: school }) => (
                    <Link
                        className="hover:text-black transition-all hover:font-medium text-black/80 font-medium"
                        href={`/schools/${school.schoolSlug}`}
                    >
                        {school.schoolName}
                    </Link>
                )
            },
            {
                id: "email",
                header: "Email",
                accessorFn: (row) => row?.schoolInfo?.emails?.primary,
                cell: ({ row: school }) =>
                    school?.schoolInfo?.emails?.primary ? (
                        <Link
                            className="hover:text-black transition-all hover:font-medium text-black/70"
                            href={`mailto:${school.schoolInfo.emails.primary}`}
                        >
                            {school.schoolInfo.emails.primary}
                        </Link>
                    ) : (
                        <span className="text-black/30">—</span>
                    )
            },
            {
                id: "phone",
                header: "Phone",
                accessorFn: (row) => row?.schoolInfo?.main_phone,
                cell: ({ row: school }) =>
                    school?.schoolInfo?.main_phone ? (
                        <Link
                            className="hover:text-black transition-all hover:font-medium text-black/70"
                            href={`tel:${school.schoolInfo.main_phone}`}
                        >
                            {school.schoolInfo.main_phone}
                        </Link>
                    ) : (
                        <span className="text-black/30">—</span>
                    )
            },
            {
                id: "affiliationNumber",
                header: "Affiliation No",
                accessorKey: "affiliationNumber",
                cell: ({ row: school }) => {
                    const aff = String(school.affiliationNumber || "");
                    if (!aff) return <span className="text-black/30">—</span>;
                    return (
                        <span className="text-black/70 tabular-nums" title={aff}>
                            {aff.length > 6
                                ? `${aff.slice(0, Math.floor(aff.length / 2))}...`
                                : aff}
                        </span>
                    );
                }
            },
            {
                id: "status",
                header: "Status",
                align: "center",
                sortable: true,
                accessorKey: "schoolStatus",
                cell: ({ row: school }) => (
                    <DataTable.StatusBadge
                        status={school.schoolStatus}
                        variant={
                            school.schoolStatus?.toLowerCase() === "active"
                                ? "active"
                                : school.schoolStatus?.toLowerCase() === "expired"
                                ? "expired"
                                : "neutral"
                        }
                    />
                )
            },
            {
                id: "city",
                header: "City",
                sortable: true,
                accessorFn: (row) => row.schoolInfo?.address_details?.city,
                cell: ({ row: school }) => (
                    <span className="text-black/70">
                        {school.schoolInfo?.address_details?.city || "—"}
                    </span>
                )
            },
            {
                id: "admin",
                header: "Admin",
                align: "center",
                isAlwaysVisible: true,
                cell: ({ row: school }) => {
                    const isExpanded = expandedSchool === school.schoolId;
                    return school.admins?.length > 0 ? (
                        <button
                            type="button"
                            onClick={() => toggleAdminDrawer(school.schoolId)}
                            className="inline-flex items-center gap-1 bg-neutral-100 border border-light-border px-2 py-1 rounded-md text-[11px] font-semibold text-black/70 hover:text-black hover:bg-neutral-200/70 cursor-pointer transition-all"
                        >
                            View ({school.admins.length})
                            <ChevronDown
                                size={13}
                                className={`transition-transform duration-200 ${
                                    isExpanded ? "rotate-180" : ""
                                }`}
                            />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => openAddAdminModal(school)}
                            className="inline-flex items-center gap-1 bg-neutral-100 border border-light-border px-2 py-1 rounded-md text-[11px] font-semibold text-black/70 hover:text-black hover:bg-neutral-200/70 cursor-pointer transition-all"
                        >
                            Add
                            <Plus size={13} />
                        </button>
                    );
                }
            }
        ],
        [expandedSchool]
    );

    const renderSubRow = (school: schoolAdminsApi) => {
        if (expandedSchool !== school.schoolId || !school.admins?.length) {
            return null;
        }

        return (
            <div className="bg-gray-50/70 px-6 py-4 border-t border-light-border">
                <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                        <UserCog size={14} className="text-black/45" />
                        <span className="text-[11px] font-bold text-black/50 uppercase tracking-wider">
                            Assigned Admins
                        </span>
                        <span className="text-[10px] font-semibold text-black/60 bg-neutral-200/70 px-1.5 py-0.5 rounded tabular-nums">
                            {school.admins.length}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => openAddAdminModal(school)}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-light-border bg-white cursor-pointer hover:bg-neutral-100 text-black/75 transition-colors inline-flex items-center gap-1"
                    >
                        <Plus size={12} />
                        Add Admin
                    </button>
                </div>

                <div className="border border-light-border rounded-lg overflow-hidden bg-white">
                    <table className="text-xs w-full">
                        <thead>
                            <tr className="bg-gray-50 border-b border-light-border text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                <th className="px-3 py-2">Name</th>
                                <th className="px-3 py-2">Email</th>
                                <th className="px-3 py-2">Phone</th>
                                <th className="px-3 py-2">Status</th>
                                <th className="px-3 py-2">Assigned On</th>
                                <th className="px-3 py-2 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-light-border">
                            {school.admins.map((admin) => (
                                <tr
                                    key={admin.userId}
                                    className="hover:bg-gray-50 transition-all"
                                >
                                    <td className="px-3 py-2.5">
                                        <div className="flex items-center gap-2">
                                            <div className="h-6 w-6 rounded-full bg-neutral-100 border border-light-border flex items-center justify-center text-black/45 shrink-0">
                                                <UserRound size={12} />
                                            </div>
                                            <span className="font-semibold text-black/80">
                                                {admin.firstName} {admin.lastName}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <Link
                                            href={`mailto:${admin.email}`}
                                            className="text-black/65 hover:text-black transition-all"
                                        >
                                            {admin.email}
                                        </Link>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <Link
                                            href={`tel:${admin.phone}`}
                                            className="text-black/65 hover:text-black transition-all tabular-nums"
                                        >
                                            {admin.phone}
                                        </Link>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <DataTable.StatusBadge
                                            status={admin.isActive ? "ACTIVE" : "INACTIVE"}
                                            variant={admin.isActive ? "active" : "inactive"}
                                        />
                                    </td>
                                    <td className="px-3 py-2.5 text-black/55 tabular-nums">
                                        {new Date(admin.assignedAt).toLocaleDateString(
                                            "en-IN",
                                            {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric"
                                            }
                                        )}
                                    </td>
                                    <td className="px-3 py-2.5 text-right">
                                        <div className="inline-flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleUpdateUserStatus({
                                                        userId: admin.userId,
                                                        isActive: !admin.isActive
                                                    })
                                                }
                                                className="px-2.5 py-1 rounded-md border border-light-border bg-white text-[11px] font-semibold hover:bg-neutral-100 hover:text-black text-black/70 cursor-pointer transition-all"
                                            >
                                                {admin.isActive ? "Deactivate" : "Activate"}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setAdminToDelete({
                                                        userId: admin.userId,
                                                        name: `${admin.firstName} ${admin.lastName}`.trim(),
                                                        email: admin.email,
                                                        schoolName: school.schoolName,
                                                        isActive: admin.isActive
                                                    })
                                                }
                                                title={admin.isActive ? "Deactivate / Remove Admin" : "Delete Permanently"}
                                                className="p-1.5 rounded-md border border-light-border bg-white text-rose-600 hover:bg-rose-50 cursor-pointer transition-all"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    return (
        <>
            <CanAccess permission="saas.institute.create">
                <DataTable<schoolAdminsApi>
                    title="School Admins"
                    subtitle="Manage school portal administrators across enrolled institutes."
                    data={schoolAdmins}
                    columns={columns}
                    tableId="school-admins-table"
                    isLoading={isLoading}
                    error={isError ? (error as Error) : null}
                    onRetry={refetch}
                    getRowId={(row) => row.schoolId}
                    searchPlaceholder="Filter schools or admins by name, email, phone..."
                    serverSide={{
                        enabled: true,
                        page: adminsPagination.page,
                        pageSize: adminsPagination.limit,
                        totalItems: adminsPagination.total,
                        totalPages: adminsPagination.totalPages,
                        searchQuery,
                        isFetching,
                        onPageChange: setPage,
                        onPageSizeChange: (newSize) => {
                            setPageSize(newSize);
                            setPage(1);
                        },
                        onSearchChange: (val) => {
                            setSearchQuery(val);
                            setPage(1);
                        },
                        onResetFilters: () => {
                            setSearchQuery("");
                            setPage(1);
                        }
                    }}
                    primaryAction={{
                        label: "Add School",
                        icon: <CirclePlus size={15} />,
                        variant: "dashed",
                        onClick: () => router.push("/schools/new"),
                        disabled: isFetching || isError
                    }}
                    selectable
                    renderSubRow={renderSubRow}
                    actions={(school) => {
                        const isInactive = (school.schoolStatus || "").toUpperCase() === "INACTIVE";
                        return [
                            {
                                label: "Edit",
                                icon: <Pencil size={15} />,
                                onClick: () =>
                                    router.push(`/schools/edit/${school.schoolSlug}`)
                            },
                            {
                                label: isInactive ? "Delete Permanently" : "Deactivate (Delete)",
                                icon: <Trash2 size={15} />,
                                danger: true,
                                onClick: () => setSchoolToDelete(school)
                            }
                        ];
                    }}
                    pagination={{ pageSize: 15 }}
                />
            </CanAccess>
            {openModal && (
                <AddAdminModal
                    isOpen={openModal}
                    school={selectedSchool}
                    onClose={closeAddAdminModal}
                />
            )}
            {schoolToDelete && (
                <DeleteInstituteDrawer
                    isOpen={Boolean(schoolToDelete)}
                    schoolName={schoolToDelete.schoolName}
                    schoolStatus={schoolToDelete.schoolStatus}
                    onClose={() => setSchoolToDelete(null)}
                    onConfirmSoftDelete={() => softDeleteSchoolMutation.mutate(schoolToDelete.schoolSlug)}
                    onConfirmHardDelete={() => hardDeleteSchoolMutation.mutate(schoolToDelete.schoolSlug)}
                    isPending={softDeleteSchoolMutation.isPending || hardDeleteSchoolMutation.isPending}
                />
            )}
            {adminToDelete && (
                <DeleteSchoolAdminDrawer
                    isOpen={Boolean(adminToDelete)}
                    adminName={adminToDelete.name}
                    adminEmail={adminToDelete.email}
                    schoolName={adminToDelete.schoolName}
                    isActive={adminToDelete.isActive}
                    isPending={softDeleteAdminMutation.isPending || hardDeleteAdminMutation.isPending}
                    onClose={() => setAdminToDelete(null)}
                    onConfirmSoftDelete={() => softDeleteAdminMutation.mutate(adminToDelete.userId)}
                    onConfirmHardDelete={() => hardDeleteAdminMutation.mutate(adminToDelete.userId)}
                />
            )}
        </>
    );
}

export default SchoolAdminsTable;
