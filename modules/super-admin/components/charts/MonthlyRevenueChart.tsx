"use client";

import { CanAccess } from "@/shared_components/Auth/CanAccess";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    ResponsiveContainer
} from "recharts";

interface MonthlyRevenueChartProps {
    data?: Array<{ month: string; revenue: number }>;
    year?: number;
    availableYears?: number[];
    onYearChange?: (year: number) => void;
    isLoading?: boolean;
}

export function MonthlyRevenueChart({
    data = [],
    year = new Date().getFullYear(),
    availableYears,
    onYearChange,
    isLoading = false
}: MonthlyRevenueChartProps) {
    const years = availableYears && availableYears.length > 0 ? availableYears : [year];
    const hasRevenue = data.some((d) => d.revenue > 0);

    return (
        <CanAccess permission="saas.billing.view">
            <div className="w-full h-87.5 bg-white rounded-2xl border border-light-border p-4 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-semibold text-black">Revenue Analytics</h2>
                    <select
                        value={year}
                        onChange={(e) => onYearChange?.(Number(e.target.value))}
                        className="text-xs font-medium outline-none px-2.5 py-1.5 border border-light-border rounded-md bg-white cursor-pointer tabular-nums"
                    >
                        {years.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </div>

                {isLoading ? (
                    <div className="flex-1 rounded-xl bg-neutral-100 animate-pulse" />
                ) : !hasRevenue ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-black/45">
                        No settled payments recorded for {year}.
                    </div>
                ) : (
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%" className="text-xs">
                            <BarChart data={data} barSize={28}>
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
                                    cursor={{ fill: "rgba(0,0,0,0.05)" }}
                                    formatter={(value) =>
                                        value !== undefined
                                            ? `₹${Number(value).toLocaleString("en-IN")}`
                                            : ""
                                    }
                                />
                                <Bar
                                    dataKey="revenue"
                                    radius={[6, 6, 0, 0]}
                                    className="fill-neutral-800"
                                    tabIndex={-1}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>
        </CanAccess>
    );
}

export default MonthlyRevenueChart;
