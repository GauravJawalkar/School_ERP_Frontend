"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
    Check,
    ChevronDown,
    ChevronUp,
    Key,
    Landmark,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Search,
    Shield,
    ShieldAlert,
    User,
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useAuthStore } from "@/store/authStore";
import { Select } from "@/shared_components/Commons/Select";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";

interface UserProfileDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    user: any;
}

const GENDER_OPTIONS = [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
    { value: "OTHER", label: "Other" },
] as const;

const PERMISSIONS_COLLAPSE_THRESHOLD = 12;

function formatRole(role?: string) {
    if (!role) return "User";
    return role
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatGender(gender?: string) {
    if (!gender) return "Not set";
    return gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();
}

function getInitials(firstName?: string, lastName?: string) {
    const initials = `${firstName?.[0] || ""}${lastName?.[0] || ""}`.trim().toUpperCase();
    return initials || "U";
}

const INPUT_CLASS =
    "w-full h-9 px-3 rounded-lg border border-input-border bg-white text-xs font-normal text-black placeholder:text-black/35 outline-none transition focus:border-black/60 focus:ring-2 focus:ring-neutral-400/25";

export default function UserProfileDrawer({ isOpen, onClose, user }: UserProfileDrawerProps) {
    const setUser = useAuthStore((s) => s.setUser);
    const [isEditing, setIsEditing] = useState(false);
    const [imageError, setImageError] = useState(false);
    const [showPermissions, setShowPermissions] = useState(false);
    const [permissionQuery, setPermissionQuery] = useState("");

    const canEdit = Boolean(user?.permissions?.includes("user.update"));
    const permissions: string[] = useMemo(
        () => (Array.isArray(user?.permissions) ? user.permissions : []),
        [user?.permissions]
    );
    const roles: string[] = useMemo(
        () => (Array.isArray(user?.roles) ? user.roles : []),
        [user?.roles]
    );
    const shouldCollapsePermissions = permissions.length > PERMISSIONS_COLLAPSE_THRESHOLD;

    // Form states
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [gender, setGender] = useState("MALE");

    const resetFormFromUser = () => {
        if (!user) return;
        setFirstName(user.firstName || "");
        setLastName(user.lastName || "");
        setEmail(user.email || "");
        setPhone(user.phone || "");
        setGender(user.gender || "MALE");
    };

    useEffect(() => {
        if (isOpen && user) {
            resetFormFromUser();
            setImageError(false);
            setShowPermissions(permissions.length <= PERMISSIONS_COLLAPSE_THRESHOLD);
        }
        if (!isOpen) {
            setIsEditing(false);
            setPermissionQuery("");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, user]);

    const filteredPermissions = useMemo(() => {
        const q = permissionQuery.trim().toLowerCase();
        if (!q) return permissions;
        return permissions.filter((perm) => perm.toLowerCase().includes(q));
    }, [permissions, permissionQuery]);

    const isDirty = useMemo(() => {
        if (!user) return false;
        return (
            firstName.trim() !== (user.firstName || "") ||
            lastName.trim() !== (user.lastName || "") ||
            email.trim() !== (user.email || "") ||
            phone.trim() !== (user.phone || "") ||
            gender !== (user.gender || "MALE")
        );
    }, [firstName, lastName, email, phone, gender, user]);

    const updateProfileMutation = useMutation({
        mutationFn: async (payload: {
            firstName: string;
            lastName: string;
            email: string;
            phone: string;
            gender: string;
        }) => {
            const response = await ApiClient.patch(`${BASE_URL}/auth/updateProfile`, payload);
            return response.data;
        },
        onSuccess: (res) => {
            toast.success("Profile updated successfully.");
            setUser({
                ...user,
                firstName: res.data.firstName,
                lastName: res.data.lastName,
                email: res.data.email,
                phone: res.data.phone,
                gender: res.data.gender,
            });
            setIsEditing(false);
        },
        onError: (err: unknown) => {
            toast.error(extractApiErrorMessage(err, "Failed to update profile details."));
        },
    });

    if (!user) return null;

    const handleCancelEdit = () => {
        resetFormFromUser();
        setIsEditing(false);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        const trimmedFirst = firstName.trim();
        const trimmedLast = lastName.trim();
        const trimmedEmail = email.trim();
        const trimmedPhone = phone.trim();

        if (!trimmedFirst || !trimmedLast || !trimmedEmail || !trimmedPhone) {
            toast.error("Please fill in all required fields.");
            return;
        }

        if (!/^\d{10}$/.test(trimmedPhone)) {
            toast.error("Phone number must be exactly 10 digits.");
            return;
        }

        updateProfileMutation.mutate({
            firstName: trimmedFirst,
            lastName: trimmedLast,
            email: trimmedEmail,
            phone: trimmedPhone,
            gender,
        });
    };

    const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Account User";
    const isActive = user.isActive !== false;
    const primaryRole = roles[0] ? formatRole(roles[0]) : "User";
    const extraRolesCount = roles.length > 1 ? roles.length - 1 : 0;

    const footerContent = isEditing ? (
        <>
            <button
                type="button"
                onClick={handleCancelEdit}
                disabled={updateProfileMutation.isPending}
                className="h-9 px-4 rounded-lg border border-light-border bg-white hover:bg-neutral-100 text-xs font-semibold text-black transition cursor-pointer disabled:opacity-50"
            >
                Cancel
            </button>
            <button
                type="submit"
                disabled={!isDirty || updateProfileMutation.isPending}
                className="h-9 px-4 rounded-lg bg-black text-white hover:bg-black/90 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
            >
                {updateProfileMutation.isPending ? (
                    <>
                        <Loader2 size={13} className="animate-spin" />
                        Saving...
                    </>
                ) : (
                    <>
                        <Check size={13} />
                        Save Changes
                    </>
                )}
            </button>
        </>
    ) : (
        <>
            <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg border border-light-border bg-white hover:bg-neutral-100 text-xs font-semibold text-black transition cursor-pointer"
            >
                Close
            </button>
            {canEdit && (
                <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="h-9 px-4 rounded-lg bg-black text-white hover:bg-black/90 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5"
                >
                    <Pencil size={12} />
                    Edit Profile
                </button>
            )}
        </>
    );

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={isEditing ? "Edit Profile" : "Account Profile"}
            subtitle={
                isEditing
                    ? "Update your personal details and contact information"
                    : "Your account details, role, and access scope"
            }
            icon={isEditing ? <Pencil size={15} /> : <User size={15} />}
            onSubmit={isEditing ? handleSave : undefined}
            footer={footerContent}
        >
            {isEditing ? (
                <div className="space-y-5">
                    <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-black/50 mb-3">
                            Personal Information
                        </h4>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="profile-first-name"
                                        className="block text-xs font-medium text-black/80"
                                    >
                                        First Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="profile-first-name"
                                        type="text"
                                        value={firstName}
                                        onChange={(e) => setFirstName(e.target.value)}
                                        placeholder="Enter first name"
                                        className={INPUT_CLASS}
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="profile-last-name"
                                        className="block text-xs font-medium text-black/80"
                                    >
                                        Last Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="profile-last-name"
                                        type="text"
                                        value={lastName}
                                        onChange={(e) => setLastName(e.target.value)}
                                        placeholder="Enter last name"
                                        className={INPUT_CLASS}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="profile-email"
                                    className="block text-xs font-medium text-black/80"
                                >
                                    Email Address <span className="text-red-500">*</span>
                                </label>
                                <input
                                    id="profile-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="name@school.com"
                                    className={INPUT_CLASS}
                                    required
                                />
                                <p className="text-[11px] text-black/45">
                                    Used to sign in and receive account notifications.
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="profile-phone"
                                        className="block text-xs font-medium text-black/80"
                                    >
                                        Phone Number <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="profile-phone"
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={10}
                                        value={phone}
                                        onChange={(e) =>
                                            setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                                        }
                                        placeholder="10-digit number"
                                        className={`${INPUT_CLASS} tabular-nums`}
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-medium text-black/80">
                                        Gender
                                    </label>
                                    <Select
                                        size="sm"
                                        value={gender}
                                        onChange={setGender}
                                        options={GENDER_OPTIONS}
                                        searchable={false}
                                        className="w-full"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Profile Identity Card */}
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-neutral-50 border border-light-border">
                        {user.profileImage && !imageError ? (
                            <img
                                src={user.profileImage}
                                alt={fullName}
                                onError={() => setImageError(true)}
                                className="w-14 h-14 rounded-full object-cover border border-light-border shrink-0 bg-white"
                            />
                        ) : (
                            <div className="w-14 h-14 rounded-full bg-black text-white text-base font-semibold flex items-center justify-center shrink-0 select-none">
                                {getInitials(user.firstName, user.lastName)}
                            </div>
                        )}

                        <div className="min-w-0 flex-1">
                            <h3 className="text-base font-semibold tracking-tight text-black truncate">
                                {fullName}
                            </h3>
                            <p className="text-xs text-black/55 truncate mt-0.5">
                                {user.email || "No email set"}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black text-white text-[11px] font-medium">
                                    <Shield size={10} />
                                    {primaryRole}
                                    {extraRolesCount > 0 && (
                                        <span className="text-white/65 tabular-nums">
                                            +{extraRolesCount}
                                        </span>
                                    )}
                                </span>

                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-light-border text-[11px] font-medium text-black/75">
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                            isActive ? "bg-black" : "bg-black/30"
                                        }`}
                                    />
                                    {isActive ? "Active" : "Inactive"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Contact Information */}
                    <section className="space-y-2.5">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-black/50">
                            Contact Information
                        </h4>

                        <div className="rounded-xl border border-light-border bg-white divide-y divide-light-border">
                            <div className="flex items-center justify-between gap-4 px-4 py-3">
                                <span className="text-xs text-black/55 inline-flex items-center gap-2 shrink-0">
                                    <Mail size={13} className="text-black/40" />
                                    Email
                                </span>
                                <span className="text-xs font-medium text-black truncate">
                                    {user.email || "Not set"}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-4 px-4 py-3">
                                <span className="text-xs text-black/55 inline-flex items-center gap-2 shrink-0">
                                    <Phone size={13} className="text-black/40" />
                                    Phone
                                </span>
                                <span className="text-xs font-medium text-black tabular-nums">
                                    {user.phone || "Not set"}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-4 px-4 py-3">
                                <span className="text-xs text-black/55 inline-flex items-center gap-2 shrink-0">
                                    <User size={13} className="text-black/40" />
                                    Gender
                                </span>
                                <span className="text-xs font-medium text-black">
                                    {formatGender(user.gender)}
                                </span>
                            </div>
                        </div>

                        {!canEdit && (
                            <div className="p-3.5 bg-neutral-50 border border-light-border rounded-xl flex items-start gap-2.5">
                                <ShieldAlert size={14} className="text-black/55 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-xs font-semibold text-black">
                                        Read-Only Account
                                    </p>
                                    <p className="text-[11px] text-black/55 mt-0.5 leading-relaxed">
                                        Self-service edits are restricted for your role. Contact your
                                        administrator to update your contact details.
                                    </p>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Organization Scope */}
                    {user.instituteDetails && (
                        <section className="space-y-2.5">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-black/50">
                                Organization
                            </h4>

                            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-white border border-light-border">
                                <div className="w-9 h-9 rounded-lg bg-neutral-50 border border-light-border flex items-center justify-center shrink-0">
                                    <Landmark size={15} className="text-black/70" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-black truncate">
                                        {user.instituteDetails.schoolName}
                                    </p>
                                    <p className="text-[11px] text-black/50 tabular-nums mt-0.5 truncate">
                                        Affiliation:{" "}
                                        {user.instituteDetails.affiliationNumber ||
                                            "State/Local Registry"}
                                    </p>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Granted Permissions */}
                    {permissions.length > 0 && (
                        <section className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-black/50 inline-flex items-center gap-1.5">
                                        <Key size={12} className="text-black/45" />
                                        Access Scope
                                    </h4>
                                    <span className="text-[11px] font-medium tabular-nums bg-neutral-100 text-black/70 border border-light-border px-1.5 py-0.5 rounded-md">
                                        {permissions.length}
                                    </span>
                                </div>

                                {shouldCollapsePermissions && (
                                    <button
                                        type="button"
                                        onClick={() => setShowPermissions((prev) => !prev)}
                                        className="text-xs font-medium text-black/70 hover:text-black inline-flex items-center gap-1 cursor-pointer transition"
                                    >
                                        {showPermissions ? (
                                            <>
                                                Hide
                                                <ChevronUp size={13} />
                                            </>
                                        ) : (
                                            <>
                                                View all
                                                <ChevronDown size={13} />
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>

                            {showPermissions ? (
                                <div className="rounded-xl border border-light-border bg-neutral-50/60 p-3 space-y-2.5">
                                    {shouldCollapsePermissions && (
                                        <div className="relative">
                                            <Search
                                                size={13}
                                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-black/40 pointer-events-none"
                                            />
                                            <input
                                                type="text"
                                                value={permissionQuery}
                                                onChange={(e) => setPermissionQuery(e.target.value)}
                                                placeholder="Filter permissions..."
                                                className="w-full h-8 pl-8 pr-3 rounded-lg border border-input-border bg-white text-xs text-black placeholder:text-black/35 outline-none focus:border-black/50 focus:ring-2 focus:ring-neutral-400/20"
                                            />
                                        </div>
                                    )}

                                    <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto slim-scrollbar">
                                        {filteredPermissions.length > 0 ? (
                                            filteredPermissions.map((perm) => (
                                                <span
                                                    key={perm}
                                                    className="text-[11px] font-medium text-black/75 bg-white border border-light-border px-2 py-0.5 rounded-md"
                                                >
                                                    {perm.replace(/\./g, " / ")}
                                                </span>
                                            ))
                                        ) : (
                                            <p className="text-[11px] text-black/45 py-1">
                                                No permissions match &ldquo;{permissionQuery}&rdquo;.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowPermissions(true)}
                                    className="w-full text-left px-3.5 py-2.5 rounded-xl border border-light-border bg-white hover:bg-neutral-50 transition flex items-center justify-between cursor-pointer"
                                >
                                    <span className="text-xs text-black/60">
                                        {permissions.length} permissions granted to this account
                                    </span>
                                    <ChevronDown size={14} className="text-black/45 shrink-0" />
                                </button>
                            )}
                        </section>
                    )}
                </div>
            )}
        </SlideOverDrawer>
    );
}
