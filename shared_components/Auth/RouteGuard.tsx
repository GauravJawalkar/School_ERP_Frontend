"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { CanAccessProps } from "@/interfaces/interface";

interface RouteGuardProps extends Omit<CanAccessProps, "fallback"> {
    title?: string;
    description?: string;
}

export function RouteGuard({
    children,
    permission,
    allOf,
    anyOf,
    role,
    anyRole,
    module,
    title = "Access Denied",
    description = "You don't have the required role or permissions to view this page."
}: RouteGuardProps) {
    const { can, canAll, canAny, is, hasModule } = usePermission();

    let allowed = true;
    if (permission && !can(permission)) allowed = false;
    if (allOf && !canAll(allOf)) allowed = false;
    if (anyOf && !canAny(anyOf)) allowed = false;
    if (role && !is(role)) allowed = false;
    if (anyRole && !anyRole.some((r) => is(r))) allowed = false;
    if (module && !hasModule(module)) allowed = false;

    if (!allowed) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center p-6">
                <div className="max-w-md w-full border border-light-border bg-white rounded-xl p-8 text-center shadow-xs space-y-3">
                    <div className="w-11 h-11 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                        <ShieldAlert size={20} />
                    </div>
                    <h2 className="text-base font-bold text-black">{title}</h2>
                    <p className="text-xs text-black/55 leading-relaxed">{description}</p>
                    <div className="pt-2">
                        <Link
                            href="/dashboard"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition"
                        >
                            <ArrowLeft size={14} />
                            Back to Dashboard
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}

export default RouteGuard;
