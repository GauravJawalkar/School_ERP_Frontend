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

interface TopRevenueInstitutesChartProps {
    data?: Array<{ name: string; revenue: number }>;
    isLoading?: boolean;
}

export function TopRevenueInstitutesChart({
    data = [],
    isLoading = false
}: TopRevenueInstitutesChartProps) {
    return (
        <CanAccess permission="saas.subscription.manage">
            <div className="w-full h-87.5 bg-white rounded-2xl border border-light-border p-4 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-semibold text-black">Top 5 Revenue Institutes</h2>
                </div>

                {isLoading ? (
                    <div className="flex-1 rounded-xl bg-neutral-100 animate-pulse" />
                ) : data.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-black/45">
                        No institute revenue recorded yet.
                    </div>
                ) : (
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%" className="text-xs">
                            <BarChart layout="vertical" data={data} barSize={24}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis
                                    type="number"
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(value) => `₹${Math.round(value / 1000)}K`}
                                />
                                <YAxis
                                    type="category"
                                    dataKey="name"
                                    axisLine={false}
                                    tickLine={false}
                                    width={200}
                                    tick={{ fontSize: 12, textAnchor: "end" }}
                                    tickFormatter={(value: string) =>
                                        value.length > 22 ? `${value.slice(0, 22)}...` : value
                                    }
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
                                <Bar
                                    dataKey="revenue"
                                    fill="#252525"
                                    radius={[0, 6, 6, 0]}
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

export default TopRevenueInstitutesChart;
