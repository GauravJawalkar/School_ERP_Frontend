"use client";

import React from "react";
import Stats from "@/shared_components/Commons/Stats";
import RouteGuard from "@/shared_components/Auth/RouteGuard";
import { useDashboardStats } from "../hooks/useDashboardData";
import InstituteTable from "../components/tables/InstituteTable";

export function SchoolsDirectoryPage() {
    const { data: statsData, isLoading } = useDashboardStats();

    return (
        <RouteGuard permission="saas.institute.view_all">
            <div className="space-y-6">
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div
                                key={i}
                                className="h-28 rounded-xl border border-light-border bg-neutral-100 animate-pulse"
                            />
                        ))}
                    </div>
                ) : (
                    <Stats dashboardStats={statsData?.schoolStats || []} />
                )}
                <InstituteTable />
            </div>
        </RouteGuard>
    );
}

export default SchoolsDirectoryPage;
