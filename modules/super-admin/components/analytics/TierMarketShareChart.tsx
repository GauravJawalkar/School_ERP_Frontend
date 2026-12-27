"use client";

import { useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = ["#000000", "#525252", "#737373", "#a3a3a3", "#d4d4d4"];

interface TierMarketShareChartProps {
    schools?: Array<{ planName?: string | null }>;
}

export function TierMarketShareChart({
    schools = []
}: TierMarketShareChartProps) {
    const data = useMemo(() => {
        const counts = new Map<string, number>();
        schools.forEach((s) => {
            const label = s.planName || "No Plan";
            counts.set(label, (counts.get(label) || 0) + 1);
        });
        return Array.from(counts.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([name, value], idx) => ({
                name,
                value,
                color: COLORS[idx % COLORS.length]
            }));
    }, [schools]);

    const totalCount = data.reduce((sum, item) => sum + item.value, 0);

    return (
        <div className="w-full bg-white rounded-xl border border-light-border p-5 shadow-xs flex flex-col h-full">
            <div>
                <h3 className="text-sm font-semibold text-black/80 uppercase tracking-wider mb-0.5">
                    Subscription Breakdown
                </h3>
                <p className="text-xs text-black/40 mb-4">
                    Active plan share across filtered schools
                </p>
            </div>

            {totalCount === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs text-black/45">
                    No schools match the current filter.
                </div>
            ) : (
                <div className="flex flex-col sm:flex-row items-center gap-6 h-full justify-center">
                    <div className="relative w-44 h-44">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={55}
                                    outerRadius={75}
                                    paddingAngle={3}
                                    stroke="none"
                                >
                                    {data.map((entry) => (
                                        <Cell key={entry.name} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        background: "white",
                                        borderRadius: "8px",
                                        border: "1px solid #e5e7eb",
                                        fontSize: "11px",
                                        padding: "6px 10px",
                                        boxShadow: "0 2px 5px rgba(0,0,0,0.05)"
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-2xl font-extrabold text-black tracking-tight tabular-nums">
                                {totalCount}
                            </span>
                            <span className="text-[9px] font-semibold text-black/40 uppercase tracking-wider">
                                Schools
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2.5 flex-1 w-full sm:w-auto">
                        {data.map((entry) => {
                            const pct = Math.round((entry.value / totalCount) * 100);
                            return (
                                <div
                                    key={entry.name}
                                    className="flex items-center justify-between border-b border-gray-50 pb-2 last:border-0 last:pb-0"
                                >
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                                            style={{ backgroundColor: entry.color }}
                                        />
                                        <span className="text-xs font-semibold text-black/70">
                                            {entry.name}
                                        </span>
                                    </div>
                                    <div className="text-right tabular-nums">
                                        <span className="text-xs font-bold text-black">
                                            {entry.value}
                                        </span>
                                        <span className="text-[10px] text-black/40 font-medium ml-1.5">
                                            ({pct}%)
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

export default TierMarketShareChart;
