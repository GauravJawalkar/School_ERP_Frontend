"use client";

import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { StatItem } from "@/interfaces/interface";
import { CircleQuestionMark, Gift, ShieldCheck, ShieldOff } from "lucide-react";

interface SubscriptionStatusProps {
    data?: StatItem[];
    isLoading?: boolean;
}

export function SubscriptionStatus({
    data = [],
    isLoading = false
}: SubscriptionStatusProps) {
    return (
        <CanAccess permission="saas.subscription.manage">
            <div className="w-full bg-white rounded-2xl border border-light-border p-4">
                <div className="mb-4">
                    <h2 className="text-base font-semibold text-black">Subscription Health</h2>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-2 gap-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div
                                key={i}
                                className="h-20 rounded-xl bg-neutral-100 animate-pulse"
                            />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-3.5">
                        {data.map((stat) => {
                            const Icon =
                                stat.type === "active" ? (
                                    <ShieldCheck size={15} />
                                ) : stat.type === "expired" ? (
                                    <ShieldOff size={15} />
                                ) : stat.type === "expiring" ? (
                                    <CircleQuestionMark size={15} />
                                ) : (
                                    <Gift size={15} />
                                );
                            return (
                                <div
                                    key={stat.label}
                                    className="rounded-xl border border-light-border p-3.5"
                                >
                                    <p className="text-[11px] font-medium text-black/50 mb-1">
                                        {stat.label}
                                    </p>

                                    <div className="flex items-end justify-between gap-2">
                                        <p className="text-xl font-semibold text-black tabular-nums">
                                            {stat.value}
                                        </p>

                                        {stat.percentage !== undefined && (
                                            <span className="text-[11px] px-2 py-0.5 rounded-md border border-light-border flex items-center gap-1.5 text-black/70 tabular-nums whitespace-nowrap">
                                                {Icon} {stat.percentage}%
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </CanAccess>
    );
}

export default SubscriptionStatus;
