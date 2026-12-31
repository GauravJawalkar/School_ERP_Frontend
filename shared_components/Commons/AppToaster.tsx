"use client";

import React from "react";
import { Toaster, ToastBar, toast } from "react-hot-toast";
import {
    AlertCircle,
    AlertTriangle,
    Check,
    Info,
    Loader2,
    Lock,
    X
} from "lucide-react";

const TOAST_ICON_BOX_BASE =
    "w-6 h-6 rounded-lg flex items-center justify-center shrink-0";

const TOAST_ICON = {
    success: (
        <span className={`${TOAST_ICON_BOX_BASE} bg-black text-white`}>
            <Check size={13} strokeWidth={2.75} />
        </span>
    ),
    error: (
        <span
            className={`${TOAST_ICON_BOX_BASE} bg-rose-50 border border-rose-200/80 text-rose-600`}
        >
            <AlertCircle size={13} strokeWidth={2.25} />
        </span>
    ),
    loading: (
        <span
            className={`${TOAST_ICON_BOX_BASE} bg-neutral-100 border border-light-border text-black`}
        >
            <Loader2 size={13} className="animate-spin" />
        </span>
    ),
    blank: (
        <span
            className={`${TOAST_ICON_BOX_BASE} bg-neutral-100 border border-light-border text-black/75`}
        >
            <Info size={13} strokeWidth={2.25} />
        </span>
    )
} as const;

function ToastContent({
    title,
    description
}: {
    title: string;
    description?: string;
}) {
    if (!description) return <span>{title}</span>;
    return (
        <div className="space-y-0.5">
            <p className="text-xs font-semibold text-black leading-tight">{title}</p>
            <p className="text-[11px] font-normal text-black/55 leading-snug">{description}</p>
        </div>
    );
}

/**
 * Optional structured toast helper matching the monochrome SaaS aesthetic.
 * Existing `toast.success(...)` / `toast.error(...)` calls route through `<AppToaster />` automatically.
 */
export const notify = {
    success(title: string, description?: string, duration = 3500) {
        return toast.success(<ToastContent title={title} description={description} />, {
            duration
        });
    },
    error(title: string, description?: string, duration = 4500) {
        return toast.error(<ToastContent title={title} description={description} />, {
            duration
        });
    },
    warning(title: string, description?: string, duration = 4000) {
        return toast(<ToastContent title={title} description={description} />, {
            duration,
            icon: (
                <span
                    className={`${TOAST_ICON_BOX_BASE} bg-amber-50 border border-amber-200/80 text-amber-700`}
                >
                    <AlertTriangle size={13} strokeWidth={2.25} />
                </span>
            )
        });
    },
    info(title: string, description?: string, duration = 3500) {
        return toast(<ToastContent title={title} description={description} />, {
            duration,
            icon: TOAST_ICON.blank
        });
    },
    locked(title: string, description?: string, duration = 4000) {
        return toast(<ToastContent title={title} description={description} />, {
            duration,
            icon: (
                <span
                    className={`${TOAST_ICON_BOX_BASE} bg-neutral-100 border border-light-border text-black`}
                >
                    <Lock size={12} strokeWidth={2.25} />
                </span>
            )
        });
    },
    loading(title: string, description?: string) {
        return toast.loading(<ToastContent title={title} description={description} />);
    },
    dismiss(id?: string) {
        return toast.dismiss(id);
    }
};

export function AppToaster() {
    return (
        <Toaster
            position="top-right"
            reverseOrder={false}
            gutter={10}
            containerStyle={{ top: 18, right: 18, zIndex: 10100 }}
            toastOptions={{
                duration: 3500,
                error: { duration: 4500 },
                style: {
                    padding: 0,
                    background: "transparent",
                    boxShadow: "none",
                    maxWidth: "380px"
                }
            }}
        >
            {(t) => {
                const isError = t.type === "error";
                const isLoading = t.type === "loading";
                const durationMs = t.duration || (isError ? 4500 : 3500);

                // Prefer explicit React element icons passed by `notify.*` helpers,
                // while blocking raw emoji strings so icon styling stays consistent.
                const iconNode =
                    t.type === "blank" && t.icon && typeof t.icon !== "string"
                        ? t.icon
                        : TOAST_ICON[t.type as keyof typeof TOAST_ICON] || TOAST_ICON.blank;

                return (
                    <ToastBar
                        toast={t}
                        style={{ padding: 0, background: "transparent", boxShadow: "none" }}
                    >
                        {({ message }) => (
                            <div
                                role={isError ? "alert" : "status"}
                                aria-live={isError ? "assertive" : "polite"}
                                className={`group relative overflow-hidden min-w-[260px] max-w-[380px] w-full bg-white/95 backdrop-blur-md border rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-200 ease-out ${
                                    isError ? "border-rose-200/80" : "border-light-border"
                                } ${
                                    t.visible
                                        ? "opacity-100 translate-y-0 scale-100"
                                        : "opacity-0 -translate-y-2 scale-[0.97]"
                                }`}
                            >
                                <div className="flex items-start gap-2.5 px-3.5 py-2.5">
                                    <div className="mt-0.5">{iconNode}</div>

                                    <div className="flex-1 min-w-0 text-xs font-medium text-black/85 leading-snug tabular-nums self-center [&>div]:m-0 [&>div]:justify-start">
                                        {message}
                                    </div>

                                    {!isLoading && (
                                        <button
                                            type="button"
                                            onClick={() => toast.dismiss(t.id)}
                                            aria-label="Dismiss notification"
                                            className="p-1 -mr-1 rounded-md text-black/35 hover:text-black hover:bg-neutral-100 transition-colors cursor-pointer shrink-0 self-start"
                                        >
                                            <X size={13} />
                                        </button>
                                    )}
                                </div>

                                {!isLoading && Number.isFinite(durationMs) && durationMs > 0 && (
                                    <div className="h-[2px] w-full bg-neutral-100/80 overflow-hidden">
                                        <div
                                            key={t.id}
                                            className={`h-full origin-left group-hover:[animation-play-state:paused] ${
                                                isError ? "bg-rose-400/65" : "bg-black/20"
                                            }`}
                                            style={{
                                                animation: `toast-progress ${durationMs}ms linear forwards`
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                    </ToastBar>
                );
            }}
        </Toaster>
    );
}
