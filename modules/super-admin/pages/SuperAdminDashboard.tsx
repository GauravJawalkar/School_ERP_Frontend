"use client";

import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import Stats from "@/shared_components/Commons/Stats";
import ErrorFallback from "@/shared_components/Commons/Errors/ErrorFallback";
import RouteGuard from "@/shared_components/Auth/RouteGuard";
import { useDashboardCharts, useDashboardStats } from "../hooks/useDashboardData";
import MonthlyRevenueChart from "../components/charts/MonthlyRevenueChart";
import RevenueByPlanChart from "../components/charts/RevenueByPlanChart";
import RevenueTrendChart from "../components/charts/RevenueTrendChart";
import SubscriptionStatus from "../components/charts/SubscriptionStatus";
import TopRevenueInstitutesChart from "../components/charts/TopRevenueInstitutesChart";

export function SuperAdminDashboard() {
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

    const {
        data: statsData,
        isLoading: isStatsLoading,
        isError: isStatsError,
        refetch: refetchStats,
        isRefetching: isStatsRefetching
    } = useDashboardStats();

    const {
        data: chartsData,
        isLoading: isChartsLoading,
        refetch: refetchCharts,
        isRefetching: isChartsRefetching
    } = useDashboardCharts(selectedYear);

    const isRefetching = isStatsRefetching || isChartsRefetching;

    const handleRefresh = () => {
        refetchStats();
        refetchCharts();
    };

    if (isStatsError) {
        return <ErrorFallback refetch={handleRefresh} title="Platform Dashboard" />;
    }

    return (
        <RouteGuard permission="dashboard.view">
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-bold text-black">Platform Overview</h1>
                        <p className="text-xs text-black/50">
                            Real-time institute metrics, revenue performance, and subscription health
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={isRefetching}
                        className="h-9 px-3 rounded-lg border border-light-border bg-white flex items-center gap-2 text-xs font-semibold text-black/70 hover:text-black transition shadow-xs hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
                    >
                        <RefreshCw size={12} className={isRefetching ? "animate-spin" : ""} />
                        {isRefetching ? "Syncing..." : "Refresh"}
                    </button>
                </div>

                {isStatsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <div
                                key={i}
                                className="h-28 rounded-xl border border-light-border bg-neutral-100 animate-pulse"
                            />
                        ))}
                    </div>
                ) : (
                    <Stats dashboardStats={statsData?.superAdminStats || []} />
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <MonthlyRevenueChart
                        data={chartsData?.monthlyRevenue}
                        year={selectedYear}
                        availableYears={chartsData?.availableYears}
                        onYearChange={setSelectedYear}
                        isLoading={isChartsLoading}
                    />
                    <RevenueByPlanChart
                        data={chartsData?.revenueByPlan}
                        isLoading={isChartsLoading}
                    />
                    <SubscriptionStatus
                        data={chartsData?.subscriptionHealth}
                        isLoading={isChartsLoading}
                    />
                    <RevenueTrendChart
                        data={chartsData?.revenueTrend}
                        isLoading={isChartsLoading}
                    />
                </div>

                <TopRevenueInstitutesChart
                    data={chartsData?.topRevenueInstitutes}
                    isLoading={isChartsLoading}
                />
            </div>
        </RouteGuard>
    );
}

export default SuperAdminDashboard;
