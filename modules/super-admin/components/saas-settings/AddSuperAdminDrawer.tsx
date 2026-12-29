"use client";

import React, { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2, ShieldPlus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SlideOverDrawer } from "@/shared_components/Commons/SlideOverDrawer";
import { Select } from "@/shared_components/Commons/Select";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";

interface AddSuperAdminDrawerProps {
    isOpen: boolean;
    onClose: () => void;
}

function generateStrongPassword(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    let body = "";
    const array = new Uint8Array(10);
    crypto.getRandomValues(array);
    for (let i = 0; i < array.length; i++) {
        body += chars[array[i]! % chars.length];
    }
    return `Saas@${body}1`;
}

export default function AddSuperAdminDrawer({ isOpen, onClose }: AddSuperAdminDrawerProps) {
    const qc = useQueryClient();
    const [showPassword, setShowPassword] = useState(false);
    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        gender: "OTHER",
        password: "",
        sendWelcomeEmail: true
    });

    useEffect(() => {
        if (!isOpen) return;
        setShowPassword(false);
        setForm({
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            gender: "OTHER",
            password: "",
            sendWelcomeEmail: true
        });
    }, [isOpen]);

    const createMutation = useMutation({
        mutationFn: () => ApiClient.post(`${BASE_URL}/saas/admins`, form),
        onSuccess: (res) => {
            const emailSent = res.data?.data?.emailSent;
            toast.success(
                emailSent
                    ? "Super Admin created & welcome email sent"
                    : "Super Admin created (share credentials securely)"
            );
            qc.invalidateQueries({ queryKey: ["platformAdmins"] });
            onClose();
        },
        onError: (err) => toast.error(extractApiErrorMessage(err, "Failed to create Super Admin"))
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (form.password.length < 6) {
            return toast.error("Password must be at least 6 characters");
        }
        createMutation.mutate();
    };

    return (
        <SlideOverDrawer
            isOpen={isOpen}
            onClose={onClose}
            title="Add Platform Administrator"
            subtitle="Grants full SaaS platform access across all institutes."
            icon={<ShieldPlus size={16} />}
            size="md"
            onSubmit={handleSubmit}
            footer={
                <>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={createMutation.isPending}
                        className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {createMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                        Create Super Admin
                    </button>
                </>
            }
        >
            <div className="space-y-4">
                <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/70 text-[11px] text-amber-800">
                    Platform administrators can manage every school, subscription plan, billing
                    ledger, and global system setting. Only add trusted team members.
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-black/80 mb-1">
                            First Name *
                        </label>
                        <input
                            type="text"
                            required
                            value={form.firstName}
                            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-input-border text-xs outline-none focus:ring-2 focus:ring-neutral-400/30 focus:border-black/60"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-black/80 mb-1">
                            Last Name *
                        </label>
                        <input
                            type="text"
                            required
                            value={form.lastName}
                            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-input-border text-xs outline-none focus:ring-2 focus:ring-neutral-400/30 focus:border-black/60"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-medium text-black/80 mb-1">
                        Email Address *
                    </label>
                    <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="ops@yourplatform.com"
                        className="w-full h-9 px-3 rounded-lg border border-input-border text-xs outline-none focus:ring-2 focus:ring-neutral-400/30 focus:border-black/60"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-black/80 mb-1">
                            Phone Number *
                        </label>
                        <input
                            type="tel"
                            required
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            className="w-full h-9 px-3 rounded-lg border border-input-border text-xs tabular-nums outline-none focus:ring-2 focus:ring-neutral-400/30 focus:border-black/60"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-black/80 mb-1">
                            Gender *
                        </label>
                        <Select
                            size="sm"
                            value={form.gender}
                            onChange={(val) => setForm({ ...form, gender: val })}
                            className="w-full"
                            options={[
                                { value: "MALE", label: "Male" },
                                { value: "FEMALE", label: "Female" },
                                { value: "OTHER", label: "Other" }
                            ]}
                        />
                    </div>
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-black/80">
                            Temporary Password *
                        </label>
                        <button
                            type="button"
                            onClick={() => {
                                setForm({ ...form, password: generateStrongPassword() });
                                setShowPassword(true);
                            }}
                            className="text-[11px] font-medium text-black/65 hover:text-black inline-flex items-center gap-1 cursor-pointer"
                        >
                            <KeyRound size={11} /> Generate Strong Password
                        </button>
                    </div>
                    <div className="relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={6}
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            placeholder="At least 6 characters"
                            className="w-full h-9 pl-3 pr-10 rounded-lg border border-input-border text-xs outline-none focus:ring-2 focus:ring-neutral-400/30 focus:border-black/60"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-black/45 hover:text-black cursor-pointer"
                        >
                            {showPassword ? <Eye size={15} /> : <EyeOff size={15} />}
                        </button>
                    </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-black/80 cursor-pointer pt-1">
                    <input
                        type="checkbox"
                        checked={form.sendWelcomeEmail}
                        onChange={(e) => setForm({ ...form, sendWelcomeEmail: e.target.checked })}
                    />
                    Send login credentials by email (when SMTP is configured)
                </label>
            </div>
        </SlideOverDrawer>
    );
}
