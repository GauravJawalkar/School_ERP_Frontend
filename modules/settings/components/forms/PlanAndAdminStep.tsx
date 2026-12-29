"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { RequiredBadge } from "@/shared_components/Commons/RequiredBadge";
import { Select } from "@/shared_components/Commons/Select";

export interface OnboardingAdminFormData {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    gender: string;
    password: string;
    sendWelcomeEmail: boolean;
}

interface PlanAndAdminStepProps {
    plans: Array<{ id: number; name: string }>;
    planId: string;
    onPlanIdChange: (value: string) => void;
    billingPeriod: string;
    onBillingPeriodChange: (value: string) => void;
    adminData: OnboardingAdminFormData;
    onAdminDataChange: (next: OnboardingAdminFormData) => void;
    inputClass: string;
}

function generateTempPassword(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    let body = "";
    const buf = new Uint8Array(10);
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length; i++) body += chars[buf[i]! % chars.length];
    return `School@${body}1`;
}

export default function PlanAndAdminStep({
    plans,
    planId,
    onPlanIdChange,
    billingPeriod,
    onBillingPeriodChange,
    adminData,
    onAdminDataChange,
    inputClass
}: PlanAndAdminStepProps) {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="space-y-6">
            <div className="p-4 rounded-xl border border-light-border bg-neutral-50/60 space-y-4">
                <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-black/60">
                        Subscription Plan (Optional)
                    </h3>
                    <p className="text-[11px] text-black/50 mt-0.5">
                        Leave blank to automatically assign a 14-day Basic trial.
                    </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-medium text-black/80 block mb-1">
                            Plan
                        </label>
                        <Select
                            size="sm"
                            value={planId}
                            onChange={onPlanIdChange}
                            className="w-full"
                            placeholder="14-day Basic Trial"
                            options={[
                                { value: "", label: "14-day Basic Trial (Default)" },
                                ...plans.map((p) => ({ value: p.id, label: p.name }))
                            ]}
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-black/80 block mb-1">
                            Billing Period
                        </label>
                        <Select
                            size="sm"
                            value={billingPeriod}
                            onChange={onBillingPeriodChange}
                            disabled={!planId}
                            className="w-full"
                            options={[
                                { value: "MONTHLY", label: "Monthly" },
                                { value: "HALF_YEARLY", label: "Half-Yearly" },
                                { value: "ANNUALLY", label: "Annually" }
                            ]}
                        />
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-black/60">
                        Primary School Administrator
                    </h3>
                    <p className="text-[11px] text-black/50 mt-0.5">
                        Created in the same transaction as the school so credentials are ready
                        immediately.
                    </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-medium text-black/80 block mb-1">
                            First Name <RequiredBadge />
                        </label>
                        <input
                            type="text"
                            value={adminData.firstName}
                            onChange={(e) =>
                                onAdminDataChange({ ...adminData, firstName: e.target.value })
                            }
                            placeholder="e.g. Priya"
                            className={inputClass}
                            required
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-black/80 block mb-1">
                            Last Name <RequiredBadge />
                        </label>
                        <input
                            type="text"
                            value={adminData.lastName}
                            onChange={(e) =>
                                onAdminDataChange({ ...adminData, lastName: e.target.value })
                            }
                            placeholder="e.g. Sharma"
                            className={inputClass}
                            required
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-black/80 block mb-1">
                            Admin Login Email <RequiredBadge />
                        </label>
                        <input
                            type="email"
                            value={adminData.email}
                            onChange={(e) =>
                                onAdminDataChange({ ...adminData, email: e.target.value })
                            }
                            placeholder="principal@school.com"
                            className={inputClass}
                            required
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-black/80 block mb-1">
                            Phone Number <RequiredBadge />
                        </label>
                        <input
                            type="tel"
                            maxLength={10}
                            value={adminData.phone}
                            onChange={(e) =>
                                onAdminDataChange({ ...adminData, phone: e.target.value })
                            }
                            placeholder="9876543210"
                            className={inputClass + " tabular-nums"}
                            required
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-black/80 block mb-1">
                            Gender <RequiredBadge />
                        </label>
                        <Select
                            size="sm"
                            value={adminData.gender}
                            onChange={(val) => onAdminDataChange({ ...adminData, gender: val })}
                            className="w-full"
                            options={[
                                { value: "MALE", label: "Male" },
                                { value: "FEMALE", label: "Female" },
                                { value: "OTHER", label: "Other" }
                            ]}
                        />
                    </div>
                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-medium text-black/80">
                                Temporary Password <RequiredBadge />
                            </label>
                            <button
                                type="button"
                                onClick={() => {
                                    onAdminDataChange({
                                        ...adminData,
                                        password: generateTempPassword()
                                    });
                                    setShowPassword(true);
                                }}
                                className="text-[11px] font-medium text-black/65 hover:text-black inline-flex items-center gap-1 cursor-pointer"
                            >
                                <KeyRound size={11} /> Generate
                            </button>
                        </div>
                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={adminData.password}
                                onChange={(e) =>
                                    onAdminDataChange({ ...adminData, password: e.target.value })
                                }
                                placeholder="Min 6 characters"
                                className={inputClass + " pr-10"}
                                required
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
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-black/80 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={adminData.sendWelcomeEmail}
                        onChange={(e) =>
                            onAdminDataChange({
                                ...adminData,
                                sendWelcomeEmail: e.target.checked
                            })
                        }
                    />
                    Send login credentials to administrator by email
                </label>
            </div>
        </div>
    );
}
