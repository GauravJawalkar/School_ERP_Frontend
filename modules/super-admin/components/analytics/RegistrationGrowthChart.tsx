"use client";

import { useMemo } from "react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

interface RegistrationGrowthChartProps {
    schools?: Array<{ createdAt?: string | Date }>;
}

export function RegistrationGrowthChart({
    schools = []
}: RegistrationGrowthChartProps) {
    const data = useMemo(() => {
        const now = new Date();
        const months: Array<{ key: string; month: string; registrations: number }> = [];

        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({
                key: `${d.getFullYear()}-${d.getMonth()}`,
                month: d.toLocaleDateString("en-IN", { month: "short" }),
                registrations: 0
            });
        }

        const bucket = new Map(months.map((m) => [m.key, m]));
        schools.forEach((s) => {
            if (!s.createdAt) return;
            const d = new Date(s.createdAt);
            if (isNaN(d.getTime())) return;
            const key = `${d.getFullYear()}-${d.getMonth()}`;
            const target = bucket.get(key);
            if (target) target.registrations += 1;
        });

        let cumulative = 0;
        return months.map((m) => {
            cumulative += m.registrations;
            return { month: m.month, registrations: cumulative };
        });
    }, [schools]);

    return (
        <div className="w-full bg-white rounded-xl border border-light-border p-5 shadow-xs flex flex-col justify-between">
            <div>
                <h3 className="text-sm font-semibold text-black/80 uppercase tracking-wider mb-0.5">
                    School Registration Growth
                </h3>
                <p className="text-xs text-black/40 mb-4">
                    Cumulative onboarding trend over the last 6 months
                </p>
            </div>

            <div className="h-64 w-full">
                {schools.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-black/45">
                        No schools match the current filter.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorReg" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#000000" stopOpacity={0.15} />
                                    <stop offset="95%" stopColor="#000000" stopOpacity={0.0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid stroke="#f3f4f6" strokeDasharray="3 3" vertical={false} />
                            <XAxis
                                dataKey="month"
                                stroke="#9ca3af"
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                stroke="#9ca3af"
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                                allowDecimals={false}
                            />
                            <Tooltip
                                contentStyle={{
                                    background: "#ffffff",
                                    borderRadius: "8px",
                                    border: "1px solid #e5e7eb",
                                    fontSize: "11px",
                                    padding: "6px 10px",
                                    boxShadow: "0 2px 5px rgba(0,0,0,0.05)"
                                }}
                                labelStyle={{ fontWeight: "bold", color: "#000000" }}
                            />
                            <Area
                                type="monotone"
                                dataKey="registrations"
                                stroke="#000000"
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#colorReg)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
}

export default RegistrationGrowthChart;
