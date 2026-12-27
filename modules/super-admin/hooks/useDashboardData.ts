"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { DashboardStata, StatItem } from "@/interfaces/interface";

export interface DashboardStatsResponse {
    superAdminStats: DashboardStata[];
    schoolStats: DashboardStata[];
}

export interface DashboardChartsResponse {
    year: number;
    availableYears: number[];
    monthlyRevenue: Array<{ month: string; revenue: number }>;
    revenueTrend: Array<{ month: string; revenue: number }>;
    revenueByPlan: Array<{ name: string; value: number }>;
    subscriptionHealth: StatItem[];
    topRevenueInstitutes: Array<{ name: string; revenue: number }>;
}

export function useDashboardStats() {
    return useQuery<DashboardStatsResponse>({
        queryKey: ["dashboardStats"],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/saas/dashboard/stats`);
            return res.data?.data;
        },
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });
}

export function useDashboardCharts(year: number) {
    return useQuery<DashboardChartsResponse>({
        queryKey: ["dashboardCharts", year],
        queryFn: async () => {
            const res = await ApiClient.get(`${BASE_URL}/saas/dashboard/charts`, {
                params: { year }
            });
            return res.data?.data;
        },
        staleTime: 60_000,
        refetchOnWindowFocus: false
    });
}
