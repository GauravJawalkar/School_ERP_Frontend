"use client";

import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = ["#171717", "#525252", "#737373", "#a3a3a3", "#d4d4d4"];

interface RevenueByPlanChartProps {
    data?: Array<{ name: string; value: number }>;
    isLoading?: boolean;
}

export function RevenueByPlanChart({
    data = [],
    isLoading = false
}: RevenueByPlanChartProps) {
    const hasData = data.some((d) => d.value > 0);

    return (
        <CanAccess permission="saas.billing.view">
            <div className="w-full h-87.5 bg-white rounded-2xl border border-light-border p-4 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-semibold text-black">Revenue By Plan</h2>
                </div>

                {isLoading ? (
                    <div className="flex-1 rounded-xl bg-neutral-100 animate-pulse" />
                ) : !hasData ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-black/45">
                        No plan revenue recorded yet.
                    </div>
                ) : (
                    <div className="flex-1 min-h-0 flex flex-col">
                        <div className="flex-1 min-h-0">
                            <ResponsiveContainer width="100%" height="100%" className="text-xs">
                                <PieChart>
                                    <Pie
                                        data={data}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={65}
                                        outerRadius={95}
                                        paddingAngle={4}
                                        stroke="none"
                                    >
                                        {data.map((entry, index) => (
                                            <Cell
                                                key={entry.name}
                                                fill={COLORS[index % COLORS.length]}
                                                style={{ outline: "none" }}
                                            />
                                        ))}
                                    </Pie>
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
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex flex-wrap justify-center gap-3 pt-2 text-[11px] text-black/70">
                            {data.map((entry, index) => (
                                <span key={entry.name} className="inline-flex items-center gap-1.5">
                                    <span
                                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                    />
                                    <span className="font-medium">{entry.name}</span>
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </CanAccess>
    );
}

export default RevenueByPlanChart;
