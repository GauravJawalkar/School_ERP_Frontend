"use client";

import Link from "next/link";
import { CheckCircle2, Copy } from "lucide-react";
import toast from "react-hot-toast";

export interface OnboardSuccessInfo {
    schoolName: string;
    schoolSlug: string;
    adminEmail: string;
    adminPassword: string;
    emailSent: boolean;
}

interface SchoolOnboardSuccessCardProps {
    info: OnboardSuccessInfo;
    onReset: () => void;
}

export default function SchoolOnboardSuccessCard({
    info,
    onReset
}: SchoolOnboardSuccessCardProps) {
    const credsText = `School: ${info.schoolName}\nLogin Email: ${info.adminEmail}\nTemporary Password: ${info.adminPassword}`;

    const handleCopy = async () => {
        await navigator.clipboard.writeText(credsText);
        toast.success("Login credentials copied");
    };

    return (
        <section className="p-8 rounded-xl border border-light-border bg-white max-w-2xl mx-auto space-y-6">
            <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                    <CheckCircle2 size={20} />
                </div>
                <div>
                    <h2 className="text-base font-semibold text-black">
                        School Onboarded Successfully
                    </h2>
                    <p className="text-xs text-black/55 mt-0.5">
                        {info.schoolName}, its subscription, and primary administrator were created
                        atomically.
                    </p>
                </div>
            </div>

            <div className="p-4 rounded-lg border border-light-border bg-neutral-50 space-y-2 text-xs">
                <div className="flex justify-between gap-4">
                    <span className="text-black/55">Admin Email</span>
                    <span className="font-semibold text-black">{info.adminEmail}</span>
                </div>
                <div className="flex justify-between gap-4">
                    <span className="text-black/55">Temporary Password</span>
                    <span className="font-semibold text-black tabular-nums">
                        {info.adminPassword}
                    </span>
                </div>
                <div className="flex justify-between gap-4">
                    <span className="text-black/55">Welcome Email</span>
                    <span
                        className={
                            info.emailSent
                                ? "text-emerald-700 font-medium"
                                : "text-amber-700 font-medium"
                        }
                    >
                        {info.emailSent
                            ? "Sent automatically"
                            : "Not sent (copy & share manually)"}
                    </span>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
                <button
                    type="button"
                    onClick={handleCopy}
                    className="h-9 px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-800"
                >
                    <Copy size={13} /> Copy Credentials
                </button>
                {info.schoolSlug && (
                    <Link
                        href={`/schools/${info.schoolSlug}`}
                        className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold inline-flex items-center hover:bg-neutral-50"
                    >
                        Open School Profile
                    </Link>
                )}
                <button
                    type="button"
                    onClick={onReset}
                    className="h-9 px-4 rounded-lg border border-light-border bg-white text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                >
                    Onboard Another School
                </button>
            </div>
        </section>
    );
}
