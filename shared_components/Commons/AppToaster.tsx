"use client";

import { Toaster, ToastBar, toast } from "react-hot-toast";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";

const TOAST_ICON = {
    success: (
        <span className="w-6 h-6 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 size={14} strokeWidth={2.25} />
        </span>
    ),
    error: (
        <span className="w-6 h-6 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <AlertCircle size={14} strokeWidth={2.25} />
        </span>
    ),
    loading: (
        <span className="w-6 h-6 rounded-lg bg-neutral-100 border border-light-border text-black flex items-center justify-center shrink-0">
            <Loader2 size={13} className="animate-spin" />
        </span>
    ),
    blank: (
        <span className="w-6 h-6 rounded-lg bg-neutral-100 border border-light-border text-black/70 flex items-center justify-center shrink-0">
            <Info size={13} strokeWidth={2.25} />
        </span>
    )
} as const;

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
            {(t) => (
                <ToastBar toast={t} style={{ padding: 0, background: "transparent", boxShadow: "none" }}>
                    {({ message }) => (
                        <div
                            className={`flex items-center gap-2.5 w-full bg-white border rounded-xl px-3.5 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.08)] transition-all duration-200 ${
                                t.type === "error"
                                    ? "border-rose-200"
                                    : "border-light-border"
                            } ${
                                t.visible
                                    ? "opacity-100 translate-y-0 scale-100"
                                    : "opacity-0 -translate-y-2 scale-[0.98]"
                            }`}
                        >
                            {TOAST_ICON[t.type as keyof typeof TOAST_ICON] || TOAST_ICON.blank}

                            <div className="flex-1 min-w-0 text-xs font-medium text-black/85 leading-snug tabular-nums [&>div]:m-0 [&>div]:justify-start">
                                {message}
                            </div>

                            {t.type !== "loading" && (
                                <button
                                    type="button"
                                    onClick={() => toast.dismiss(t.id)}
                                    aria-label="Dismiss notification"
                                    className="p-1 rounded-md text-black/35 hover:text-black hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
                                >
                                    <X size={13} />
                                </button>
                            )}
                        </div>
                    )}
                </ToastBar>
            )}
        </Toaster>
    );
}
