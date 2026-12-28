"use client";

import React, { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";

interface SlideOverDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    icon?: React.ReactNode;
    size?: "md" | "lg" | "xl";
    headerActions?: React.ReactNode;
    footer?: React.ReactNode;
    onSubmit?: (e: React.FormEvent) => void;
    isPrintFriendly?: boolean;
    children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<SlideOverDrawerProps["size"]>, string> = {
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-2xl"
};

export function SlideOverDrawer({
    isOpen,
    onClose,
    title,
    subtitle,
    icon,
    size = "md",
    headerActions,
    footer,
    onSubmit,
    isPrintFriendly = false,
    children
}: SlideOverDrawerProps) {
    const [animateIn, setAnimateIn] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setAnimateIn(false);
            return;
        }
        const timer = setTimeout(() => setAnimateIn(true), 20);
        return () => clearTimeout(timer);
    }, [isOpen]);

    const handleClose = useCallback(() => {
        setAnimateIn(false);
        setTimeout(onClose, 250);
    }, [onClose]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, handleClose]);

    if (!isOpen) return null;

    const inner = (
        <>
            {/* Sticky Header */}
            <div
                className={`px-6 py-4 border-b border-light-border flex items-center justify-between gap-3 shrink-0 bg-white ${
                    isPrintFriendly ? "print:hidden" : ""
                }`}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    {icon && (
                        <div className="w-8 h-8 rounded-lg bg-neutral-50 flex items-center justify-center border border-light-border text-black shrink-0">
                            {icon}
                        </div>
                    )}
                    <div className="min-w-0">
                        <h3 className="text-base font-semibold tracking-tight text-black truncate">
                            {title}
                        </h3>
                        {subtitle && (
                            <p className="text-xs text-black/55 font-normal truncate tabular-nums mt-0.5">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {headerActions}
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Close drawer"
                        className="p-1.5 rounded-lg hover:bg-neutral-100 text-black/50 hover:text-black transition cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* Scrollable Body */}
            <div
                className={`flex-1 overflow-y-auto p-6 text-xs ${
                    isPrintFriendly ? "print:overflow-visible print:p-6" : ""
                }`}
            >
                {children}
            </div>

            {/* Sticky Footer */}
            {footer && (
                <div
                    className={`px-6 py-4 border-t border-light-border bg-neutral-50/70 flex items-center justify-end gap-2.5 shrink-0 ${
                        isPrintFriendly ? "print:hidden" : ""
                    }`}
                >
                    {footer}
                </div>
            )}
        </>
    );

    return (
        <div
            className={`fixed inset-0 z-50 overflow-hidden ${
                isPrintFriendly ? "print:static print:overflow-visible print:bg-white" : ""
            }`}
        >
            {/* Backdrop */}
            <div
                onClick={handleClose}
                className={`absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300 ${
                    animateIn ? "opacity-100" : "opacity-0"
                } ${isPrintFriendly ? "print:hidden" : ""}`}
            />

            {/* Right Slide-Over Panel */}
            <div
                className={`absolute inset-y-0 right-0 max-w-full flex pl-10 ${
                    isPrintFriendly ? "print:static print:pl-0 print:block" : ""
                }`}
            >
                {onSubmit ? (
                    <form
                        onSubmit={onSubmit}
                        className={`w-screen ${SIZE_CLASSES[size]} bg-white border-l border-light-border shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out ${
                            animateIn ? "translate-x-0" : "translate-x-full"
                        }`}
                    >
                        {inner}
                    </form>
                ) : (
                    <div
                        className={`w-screen ${SIZE_CLASSES[size]} bg-white border-l border-light-border shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out ${
                            animateIn ? "translate-x-0" : "translate-x-full"
                        } ${
                            isPrintFriendly
                                ? "print:w-full print:max-w-none print:border-0 print:shadow-none print:translate-x-0"
                                : ""
                        }`}
                    >
                        {inner}
                    </div>
                )}
            </div>
        </div>
    );
}

export default SlideOverDrawer;
