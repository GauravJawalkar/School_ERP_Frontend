"use client";

import React from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend
} from "recharts";
import { FINANCE_CHART_COLORS } from "../constants/finance.constants";
import { formatINR } from "../lib/finance.utils";
import type { FinanceReportData } from "../types/finance.types";

interface FinanceReportsChartsProps {
    report: FinanceReportData | undefined;
    isLoading: boolean;
}

export default function FinanceReportsCharts({
    report,
    isLoading
}: FinanceReportsChartsProps) {
    if (isLoading) {
        return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((n) => (
                    <div
                        key={n}
                        className="h-72 rounded-xl border border-light-border bg-white animate-pulse"
                    />
                ))}
            </div>
        );
    }

    if (!report) return null;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Collection Bar Chart */}
            <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-4">
                <div>
                    <h3 className="text-sm font-bold text-black">Monthly Collection</h3>
                    <p className="text-[11px] text-black/50">
                        Successful fee payments grouped by month
                    </p>
                </div>
                {report.monthlyCollection.length === 0 ? (
                    <div className="h-56 flex items-center justify-center text-xs text-black/45">
                        No payment transactions recorded yet.
                    </div>
                ) : (
                    <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={report.monthlyCollection}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                                <YAxis
                                    tick={{ fontSize: 11 }}
                                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                                />
                                <Tooltip
                                    formatter={(v: any) => [formatINR(Number(v)), "Collected"]}
                                />
                                <Bar dataKey="amount" fill="#111827" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* Payment Mode Pie Chart */}
            <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-4">
                <div>
                    <h3 className="text-sm font-bold text-black">Payment Mode Breakdown</h3>
                    <p className="text-[11px] text-black/50">
                        Distribution of collections across modes
                    </p>
                </div>
                {report.byPaymentMode.length === 0 ? (
                    <div className="h-56 flex items-center justify-center text-xs text-black/45">
                        No payment mode data available.
                    </div>
                ) : (
                    <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={report.byPaymentMode}
                                    dataKey="amount"
                                    nameKey="paymentMode"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={48}
                                    outerRadius={82}
                                    paddingAngle={2}
                                >
                                    {report.byPaymentMode.map((_, idx) => (
                                        <Cell
                                            key={idx}
                                            fill={
                                                FINANCE_CHART_COLORS[
                                                    idx % FINANCE_CHART_COLORS.length
                                                ]
                                            }
                                        />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(v: any) => formatINR(Number(v))} />
                                <Legend
                                    formatter={(val) =>
                                        String(val).replace(/_/g, " ")
                                    }
                                    wrapperStyle={{ fontSize: 11 }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* Class Billed vs Collected */}
            <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-4">
                <div>
                    <h3 className="text-sm font-bold text-black">Class-wise Collection</h3>
                    <p className="text-[11px] text-black/50">
                        Billed vs collected amounts per class
                    </p>
                </div>
                {report.byClass.length === 0 ? (
                    <div className="h-56 flex items-center justify-center text-xs text-black/45">
                        No class invoice data available.
                    </div>
                ) : (
                    <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={report.byClass}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="className" tick={{ fontSize: 11 }} />
                                <YAxis
                                    tick={{ fontSize: 11 }}
                                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                                />
                                <Tooltip formatter={(v: any) => formatINR(Number(v))} />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                <Bar dataKey="billed" name="Billed" fill="#9ca3af" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="collected" name="Collected" fill="#0f766e" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* Fee Head Breakdown Table */}
            <div className="bg-white border border-light-border rounded-xl p-5 shadow-xs space-y-4">
                <div>
                    <h3 className="text-sm font-bold text-black">Fee Head Breakdown</h3>
                    <p className="text-[11px] text-black/50">
                        Total billed amount by fee component
                    </p>
                </div>
                {report.byFeeHead.length === 0 ? (
                    <div className="h-56 flex items-center justify-center text-xs text-black/45">
                        No fee head billing data yet.
                    </div>
                ) : (
                    <div className="border border-light-border rounded-lg overflow-hidden max-h-56 overflow-y-auto">
                        <table className="w-full text-xs">
                            <thead className="sticky top-0 bg-neutral-50 border-b border-light-border">
                                <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-black/50">
                                    <th className="px-3.5 py-2.5 whitespace-nowrap">Fee Head</th>
                                    <th className="px-3.5 py-2.5 whitespace-nowrap">Type</th>
                                    <th className="px-3.5 py-2.5 text-right whitespace-nowrap">
                                        Billed
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-light-border">
                                {report.byFeeHead.map((item) => (
                                    <tr key={item.feeHeadId}>
                                        <td className="px-3.5 py-2.5 font-semibold text-black">
                                            {item.feeName}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-black/55">
                                            {item.feeType}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-right font-bold tabular-nums">
                                            {formatINR(item.billed)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
