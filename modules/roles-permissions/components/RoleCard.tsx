"use client";

import { Role } from "../types/rolesPermissions.types";
import { formatRoleLabel } from "../lib/rolesPermissions.utils";
import { ArrowRight, Check, KeyRound, Shield, ShieldAlert, Users } from "lucide-react";

interface RoleCardProps {
    role: Role;
    isSelected: boolean;
    onSelect: () => void;
}

export default function RoleCard({ role, isSelected, onSelect }: RoleCardProps) {
    const isSystem = role.isSystemRole;
    const permCount = role.permissions.length;
    const userCount = role.assignedUsersCount ?? 0;

    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={isSelected}
            className={`w-full h-full text-left p-5 rounded-xl border transition-colors duration-200 group cursor-pointer flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25 ${
                isSelected
                    ? "border-black bg-black text-white shadow-sm"
                    : "border-light-border bg-white text-black hover:border-black/30 hover:bg-neutral-50/40"
            }`}
        >
            {/* Header + Description */}
            <div className="space-y-3 w-full">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                                isSelected
                                    ? "bg-white/10 border-white/15 text-white"
                                    : "bg-neutral-50 border-light-border text-black/80"
                            }`}
                        >
                            {isSystem ? <Shield size={15} /> : <ShieldAlert size={15} />}
                        </div>
                        <h3
                            className={`text-sm font-semibold tracking-tight truncate ${
                                isSelected ? "text-white" : "text-black"
                            }`}
                        >
                            {formatRoleLabel(role.name)}
                        </h3>
                    </div>

                    <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 border ${
                            isSelected
                                ? isSystem
                                    ? "bg-white/10 text-white/85 border-white/15"
                                    : "bg-white text-black border-white"
                                : isSystem
                                    ? "bg-neutral-100 text-black/60 border-neutral-200/80"
                                    : "bg-black text-white border-black"
                        }`}
                    >
                        {isSystem ? "System" : "Custom"}
                    </span>
                </div>

                <p
                    className={`text-xs leading-relaxed line-clamp-2 ${
                        isSelected ? "text-white/65" : "text-black/55"
                    }`}
                >
                    {role.description}
                </p>
            </div>

            {/* Footer Metadata + Selection Indicator */}
            <div
                className={`border-t pt-3 flex items-center justify-between gap-3 w-full ${
                    isSelected ? "border-white/12" : "border-light-border"
                }`}
            >
                <div className="flex items-center gap-3 min-w-0">
                    <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium tabular-nums whitespace-nowrap ${
                            isSelected ? "text-white/75" : "text-black/60"
                        }`}
                    >
                        <KeyRound
                            size={12}
                            className={isSelected ? "text-white/50" : "text-black/40"}
                        />
                        {permCount} {permCount === 1 ? "perm" : "perms"}
                    </span>

                    <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium tabular-nums whitespace-nowrap ${
                            isSelected ? "text-white/75" : "text-black/60"
                        }`}
                    >
                        <Users
                            size={12}
                            className={isSelected ? "text-white/50" : "text-black/40"}
                        />
                        {userCount} {userCount === 1 ? "user" : "users"}
                    </span>
                </div>

                {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/90 whitespace-nowrap shrink-0">
                        <Check size={12} strokeWidth={2.5} />
                        Selected
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-black/45 group-hover:text-black transition-colors whitespace-nowrap shrink-0">
                        Inspect
                        <ArrowRight
                            size={12}
                            className="transition-transform duration-150 group-hover:translate-x-0.5"
                        />
                    </span>
                )}
            </div>
        </button>
    );
}
