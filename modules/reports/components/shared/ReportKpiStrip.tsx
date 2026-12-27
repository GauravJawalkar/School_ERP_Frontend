"use client";

import React from "react";

interface KpiItem {
    label: string;
    value: string | number;
    hint?: string;
}

export function ReportKpiStrip({ items }: { items: KpiItem[] }) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {items.map((k) => (
                <div
                    key={k.label}
                    className="p-4 rounded-xl border border-light-border bg-white"
                >
                    <p className="text-[11px] font-medium text-black/50">{k.label}</p>
                    <p className="text-xl font-bold text-black tabular-nums mt-1">{k.value}</p>
                    {k.hint && <p className="text-[11px] text-black/45 mt-0.5">{k.hint}</p>}
                </div>
            ))}
        </div>
    );
}
