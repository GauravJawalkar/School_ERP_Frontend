"use client";

import { CanAccess } from "@/shared_components/Auth/CanAccess";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    ResponsiveContainer
} from "recharts";

interface RevenueTrendChartProps {
    data?: Array<{ month: string; revenue: number }>;
    isLoading?: boolean;
}

export function RevenueTrendChart({
    data = [],
    isLoading = false
}: RevenueTrendChartProps) {
    const hasRevenue = data.some((d) => d.revenue > 0);

    return (
        <CanAccess permission="saas.billing.view">
            <div className="w-full h-87.5 bg-white rounded-2xl border border-light-border p-4 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-semibold text-black">Cumulative Revenue Trend</h2>
                </div>

                {isLoading ? (
                    <div className="flex-1 rounded-xl bg-neutral-100 animate-pulse" />
                ) : !hasRevenue ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-black/45">
                        No revenue trend data yet.
                    </div>
                ) : (
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%" className="text-xs">
                            <LineChart data={data}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis
                                    dataKey="month"
                                    tick={{ fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    tick={{ fontSize: 12 }}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(value) => `₹${Math.round(value / 1000)}K`}
                                />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: "8px",
                                        border: "1px solid #e5e7eb",
                                        fontSize: "12px",
                                        padding: "6px 10px"
                                    }}
                                    formatter={(value) =>
                                        value !== undefined
                                            ? `₹${Number(value).toLocaleString("en-IN")}`
                                            : ""
                                    }
                                />
                                <Line
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#262626"
                                    strokeWidth={2.5}
                                    dot={{ r: 3 }}
                                    activeDot={{ r: 5 }}
                                    tabIndex={-1}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>
        </CanAccess>
    );
}

export default RevenueTrendChart;
