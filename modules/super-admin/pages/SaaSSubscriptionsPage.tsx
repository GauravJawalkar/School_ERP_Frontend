"use client";

import { useState } from "react";
import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { CanAccess } from "@/shared_components/Auth/CanAccess";
import { Loader2, RefreshCw, CreditCard, Layers, Plus, Sliders, Check } from "lucide-react";
import toast from "react-hot-toast";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";

// Child imports
import SaaSSubscriptionStats from "../components/saas-subscriptions/SaaSSubscriptionStats";
import SaaSSubscriptionDistribution from "../components/saas-subscriptions/SaaSSubscriptionDistribution";
import SaaSActiveContractsTable from "../components/saas-subscriptions/SaaSActiveContractsTable";
import SaaSPlanDrawer from "../components/saas-subscriptions/SaaSPlanDrawer";
import SaaSCreatePlanDrawer from "../components/saas-subscriptions/SaaSCreatePlanDrawer";
import DeletePlanDrawer from "../components/saas-subscriptions/DeletePlanDrawer";

interface Contract {
    contractId: string;
    instituteId: number;
    schoolName: string;
    schoolSlug: string;
    tierName: string;
    billingCycle: string;
    price: number;
    billingStatus: string;
    startDate: string;
    renewalDate: string;
    lastPaymentTxId?: string;
}

interface SaaSPlan {
    planId: string;
    name: string;
    studentLimit: number;
    staffLimit: number;
    features: string[];
    isActive: boolean;
    dbPlanId: number;
    prices: Array<{
        id: number;
        billingPeriod: string;
        amount: string;
    }>;
}

export function SaaSSubscriptionsPage() {
    const [activeTab, setActiveTab] = useState<"contracts" | "plans">("contracts");
    const [selectedPlanForEdit, setSelectedPlanForEdit] = useState<SaaSPlan | null>(null);
    const [isCreatePlanOpen, setIsCreatePlanOpen] = useState(false);
    const [planToDelete, setPlanToDelete] = useState<SaaSPlan | null>(null);
    const [billingCycleFilter, setBillingCycleFilter] = useState<"MONTHLY" | "HALF_YEARLY" | "ANNUALLY">("MONTHLY");
    const [contractsPage, setContractsPage] = useState(1);
    const [contractsPageSize, setContractsPageSize] = useState(15);
    const [contractsSearch, setContractsSearch] = useState("");
    const debouncedContractsSearch = useDebounce(contractsSearch.trim(), 300);
    const [contractsStatus, setContractsStatus] = useState("ALL");

    const queryClient = useQueryClient();

    const mapContract = (item: any): Contract => ({
        contractId: item.contractId || String(item.id),
        instituteId: item.instituteId,
        schoolName: item.schoolName || item.instituteName || `School #${item.instituteId}`,
        schoolSlug: item.schoolSlug || "school",
        tierName: item.tierName || item.planName || "Standard Plan",
        billingCycle: item.billingCycle || item.billingPeriod || "MONTHLY",
        price: Number(item.price || item.amount || 0),
        billingStatus: item.billingStatus || item.status || "ACTIVE",
        startDate: item.startDate || new Date().toISOString(),
        renewalDate: item.renewalDate || item.endDate || new Date().toISOString(),
        lastPaymentTxId: item.lastPaymentTxId
    });

    // Full capped dataset for accurate stats & distribution donut
    const { data: contracts = [], isLoading: isContractsStatsLoading, refetch: refetchContractsStats } = useQuery<Contract[]>({
        queryKey: ["getAllContracts", "stats"],
        queryFn: async () => {
            const response = await ApiClient.get(`${BASE_URL}/saas/subscriptions`, {
                params: { all: "true" }
            });
            const rawData = response.data?.data ?? response.data;
            const list = Array.isArray(rawData) ? rawData : rawData?.subscriptions ?? [];
            return list.map(mapContract);
        },
        refetchOnWindowFocus: false
    });

    // Paginated & globally searched table dataset
    const {
        data: contractsRes,
        isLoading: isContractsTableLoading,
        isFetching: isContractsTableFetching,
        refetch: refetchContractsTable
    } = useQuery({
        queryKey: ["getAllContracts", contractsPage, contractsPageSize, debouncedContractsSearch, contractsStatus],
        queryFn: async () => {
            const params: Record<string, any> = {
                page: contractsPage,
                limit: contractsPageSize
            };
            if (debouncedContractsSearch) params.search = debouncedContractsSearch;
            if (contractsStatus !== "ALL") params.status = contractsStatus;
            const response = await ApiClient.get(`${BASE_URL}/saas/subscriptions`, { params });
            const rawData = response.data?.data ?? response.data;
            const list = Array.isArray(rawData) ? rawData : rawData?.subscriptions ?? [];
            return {
                data: list.map(mapContract),
                pagination: response.data?.pagination || {
                    total: list.length,
                    page: contractsPage,
                    limit: contractsPageSize,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false
    });
    const isContractsLoading = isContractsStatsLoading && isContractsTableLoading;
    const pagedContracts = contractsRes?.data || [];
    const contractsPagination = contractsRes?.pagination || {
        total: 0,
        page: contractsPage,
        limit: contractsPageSize,
        totalPages: 1
    };
    const refetchContracts = () => {
        refetchContractsStats();
        refetchContractsTable();
    };

    // ── DATA FETCHING 2: SAAS PLANS ──
    const getSaaSPlans = async (): Promise<SaaSPlan[]> => {
        const response = await ApiClient.get(`${BASE_URL}/saas/plans`);
        const rawData = response.data?.data ?? response.data;
        const backendPlans = Array.isArray(rawData) ? rawData : rawData?.plans ?? [];

        return backendPlans.map((p: any) => {
            return {
                planId: p.slug || p.name?.toLowerCase().replace(/\s+/g, "-") || `plan-${p.id}`,
                name: p.name,
                studentLimit: p.maxStudents ?? p.studentLimit ?? 500,
                staffLimit: p.maxStaff ?? p.staffLimit ?? 50,
                features: Array.isArray(p.features) ? p.features : p.features?.modules || [],
                isActive: p.isActive ?? true,
                dbPlanId: p.id,
                prices: p.prices || [
                    { id: p.id, billingPeriod: "MONTHLY", amount: String(p.price || 0) },
                    { id: p.id, billingPeriod: "HALF_YEARLY", amount: String((p.price || 0) * 5) },
                    { id: p.id, billingPeriod: "ANNUALLY", amount: String((p.price || 0) * 10) }
                ]
            };
        });
    };

    const { data: plans = [], isLoading: isPlansLoading, refetch: refetchPlans } = useQuery({
        queryKey: ["getSaaSPlans"],
        queryFn: getSaaSPlans,
        refetchOnWindowFocus: false,
    });

    // ── MUTATIONS: ASSIGN / UPGRADE CONTRACTS ──
    const updateContractMutation = useMutation({
        mutationFn: async (payload: {
            instituteId: number;
            planId: number;
            priceId: number;
            billingPeriod: string;
            amount: number;
            paymentGateway: string;
            gatewayTransactionId: string;
        }) => {
            const res = await ApiClient.post(`${BASE_URL}/saas/subscriptions/assign`, payload);
            return res.data;
        },
        onSuccess: () => {
            toast.success("Subscription assigned/upgraded successfully!");
            queryClient.invalidateQueries({ queryKey: ["getAllContracts"] });
        },
        onError: (err: any) => {
            toast.error(err.response?.data?.message || "Failed to assign subscription");
        }
    });

    const triggerEmailAlertMutation = useMutation({
        mutationFn: async ({ instituteId }: { instituteId: number; schoolName: string }) => {
            const res = await ApiClient.post(`${BASE_URL}/saas/subscriptions/remind`, {
                instituteId
            });
            return res.data;
        },
        onSuccess: (data, vars) => {
            toast.success(
                data?.message || `Billing notification alert dispatched to ${vars.schoolName}.`
            );
        },
        onError: (err: any) => {
            toast.error(
                err?.response?.data?.message || "Failed to send billing notification alert."
            );
        }
    });

    // ── MUTATIONS: SAVE PLANS & PRICES ──
    const savePlanMutation = useMutation({
        mutationFn: async (payload: {
            planId: string;
            name: string;
            studentLimit: number;
            staffLimit: number;
            features: string[];
            price: number;
            billingCycle: string;
            dbPlanId: number;
            dbPriceId: number;
            isActive: boolean;
        }) => {
            await ApiClient.put(`${BASE_URL}/saas/plans/${payload.dbPlanId}`, {
                name: payload.name,
                maxStudents: payload.studentLimit,
                maxStaff: payload.staffLimit,
                features: { modules: payload.features },
                isActive: payload.isActive
            });

            if (payload.dbPriceId) {
                await ApiClient.put(`${BASE_URL}/saas/prices/${payload.dbPriceId}`, {
                    amount: payload.price
                });
            } else {
                await ApiClient.post(`${BASE_URL}/saas/prices`, {
                    planId: payload.dbPlanId,
                    billingPeriod: payload.billingCycle,
                    amount: payload.price
                });
            }
        },
        onSuccess: () => {
            toast.success("Subscription Plan details and status updated successfully!");
            queryClient.invalidateQueries({ queryKey: ["getSaaSPlans"] });
            setSelectedPlanForEdit(null);
        },
        onError: (err: any) => {
            toast.error(err.response?.data?.message || "Failed to update subscription parameters");
        }
    });

    // ── MUTATIONS: DELETE PLANS ──
    const deletePlanMutation = useMutation({
        mutationFn: async (dbPlanId: number) => {
            await ApiClient.delete(`${BASE_URL}/saas/plans/${dbPlanId}`);
        },
        onSuccess: () => {
            toast.success("Subscription plan deleted successfully!");
            queryClient.invalidateQueries({ queryKey: ["getSaaSPlans"] });
            setSelectedPlanForEdit(null);
        },
        onError: (err: any) => {
            toast.error(err.response?.data?.message || "Failed to delete subscription plan");
        }
    });

    // ── MUTATIONS: CREATE PLANS & PRICES ──
    const createPlanMutation = useMutation({
        mutationFn: async (payload: {
            name: string;
            slug: string;
            description: string;
            price: number;
            billingCycle: string;
            studentLimit: number;
            staffLimit: number;
            features: string[];
        }) => {
            const planRes = await ApiClient.post(`${BASE_URL}/saas/plans`, {
                name: payload.name,
                slug: payload.slug,
                description: payload.description,
                maxStudents: payload.studentLimit,
                maxStaff: payload.staffLimit,
                features: { modules: payload.features },
                isActive: true
            });

            const newPlanId = planRes.data?.data?.id || planRes.data?.id;

            if (newPlanId) {
                await ApiClient.post(`${BASE_URL}/saas/prices`, {
                    planId: newPlanId,
                    billingPeriod: payload.billingCycle,
                    amount: payload.price,
                    isActive: true
                });
            }
        },
        onSuccess: () => {
            toast.success("New subscription plan and price created successfully!");
            queryClient.invalidateQueries({ queryKey: ["getSaaSPlans"] });
            setIsCreatePlanOpen(false);
        },
        onError: (err: any) => {
            toast.error(err.response?.data?.message || "Failed to create subscription plan");
        }
    });

    const handleSync = () => {
        if (activeTab === "contracts") refetchContracts();
        else refetchPlans();
    };

    if (isContractsLoading || isPlansLoading) {
        return <LoadingSpinner message="Assembling platform balance sheets..." containerHeight="h-[75vh]" />;
    }

    return (
        <CanAccess role="SUPER_ADMIN">
            <div className="space-y-7 max-w-7xl mx-auto pb-10">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-light-border pb-5">
                    <div className="flex items-center gap-3">
                        <div>
                            <h1 className="text-xl font-bold text-black">SaaS Subscriptions Hub</h1>
                            <p className="text-xs text-black/50">Manage global recurring contracts, pricing catalog plans, MRR distributions, and tier parameters</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Tab Switcher */}
                        <div className="flex rounded-lg border border-light-border bg-gray-50 p-1 text-xs">
                            <button
                                onClick={() => setActiveTab("contracts")}
                                className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer flex items-center gap-1.5 ${activeTab === "contracts" ? "bg-white text-black shadow-xs" : "text-black/50 hover:text-black"
                                    }`}
                            >
                                <CreditCard size={12} /> Subscriber Contracts
                            </button>
                            <button
                                onClick={() => setActiveTab("plans")}
                                className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer flex items-center gap-1.5 ${activeTab === "plans" ? "bg-white text-black shadow-xs" : "text-black/50 hover:text-black"
                                    }`}
                            >
                                <Layers size={12} /> Core SaaS Plans
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={handleSync}
                            className="h-9 px-3 rounded-lg border border-light-border bg-white flex items-center gap-2 text-xs font-semibold text-black/70 hover:text-black transition shadow-xs hover:bg-neutral-50 cursor-pointer"
                        >
                            <RefreshCw size={12} />
                            Sync Cluster
                        </button>
                    </div>
                </div>

                {/* ── CONDITIONAL RENDER: SUBSCRIBER REGISTRY CONTRACTS ── */}
                {activeTab === "contracts" && (
                    <div className="space-y-7 animate-in fade-in duration-200">
                        {/* Performance stats metrics grids */}
                        <SaaSSubscriptionStats contracts={contracts} />

                        {/* Subscriptions Distributions donut */}
                        <SaaSSubscriptionDistribution contracts={contracts} />

                        {/* Active contract listings registry */}
                        <SaaSActiveContractsTable
                            contracts={pagedContracts}
                            plans={plans}
                            activeStatus={contractsStatus}
                            onUpdateContract={(payload) => updateContractMutation.mutateAsync(payload)}
                            onTriggerEmailAlert={(instituteId, name) =>
                                triggerEmailAlertMutation.mutate({ instituteId, schoolName: name })
                            }
                            serverSide={{
                                enabled: true,
                                page: contractsPagination.page,
                                pageSize: contractsPagination.limit,
                                totalItems: contractsPagination.total,
                                totalPages: contractsPagination.totalPages,
                                searchQuery: contractsSearch,
                                isFetching: isContractsTableFetching,
                                onPageChange: setContractsPage,
                                onPageSizeChange: (newSize) => {
                                    setContractsPageSize(newSize);
                                    setContractsPage(1);
                                },
                                onSearchChange: (val) => {
                                    setContractsSearch(val);
                                    setContractsPage(1);
                                },
                                onFilterChange: (val) => {
                                    setContractsStatus(val);
                                    setContractsPage(1);
                                },
                                onResetFilters: () => {
                                    setContractsSearch("");
                                    setContractsStatus("ALL");
                                    setContractsPage(1);
                                }
                            }}
                        />
                    </div>
                )}

                {/* ── CONDITIONAL RENDER: CORE SAAS PLAN CONFIGURATOR ── */}
                {activeTab === "plans" && (
                    <div className="space-y-6 animate-in fade-in duration-200">

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <h3 className="text-sm font-semibold text-black/80 uppercase tracking-wider mb-0.5">SaaS Platform Plans Directory</h3>
                                <p className="text-xs text-black/40 font-medium">Configure resource allocations, caps, and price indices for core subscriber tiers</p>
                            </div>

                            <div className="flex items-center gap-3">
                                {/* Monochromatic Pill Selector for Billing Period */}
                                <div className="flex rounded-lg border border-light-border bg-gray-50 p-1 text-xs font-medium">
                                    {(["MONTHLY", "HALF_YEARLY", "ANNUALLY"] as const).map((period) => (
                                        <button
                                            key={period}
                                            onClick={() => setBillingCycleFilter(period)}
                                            className={`px-3.5 py-1.25 rounded-md transition cursor-pointer ${billingCycleFilter === period
                                                ? "bg-black text-white shadow-xs font-semibold"
                                                : "text-black/50 hover:text-black"
                                                }`}>
                                            {period === "MONTHLY" ? "Monthly" : period === "HALF_YEARLY" ? "Half-Yearly" : "Annually"}
                                        </button>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setIsCreatePlanOpen(true)}
                                    className="h-8 px-3 rounded-lg bg-black text-white text-xs font-bold hover:bg-black/90 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                                >
                                    <Plus size={13} /> Create Tier Plan
                                </button>
                            </div>
                        </div>

                        {/* Plans Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {plans
                                .filter((plan) => plan.prices?.some((pr) => pr.billingPeriod === billingCycleFilter) || true)
                                .map((plan) => {
                                    const matchedPrice = plan.prices?.find(pr => pr.billingPeriod === billingCycleFilter) || plan.prices?.[0];
                                    const currentPrice = matchedPrice ? parseFloat(matchedPrice.amount) : 0;
                                    const periodLabel = matchedPrice ? matchedPrice.billingPeriod.toLowerCase() : billingCycleFilter.toLowerCase();

                                    return (
                                        <div key={plan.planId} className="bg-white border border-light-border rounded-xl p-5 shadow-xs flex flex-col justify-between hover:border-black/35 transition-all">
                                            <div className="space-y-4">

                                                <div className="flex justify-between items-start border-b border-light-border/40 pb-3">
                                                    <div>
                                                        <h4 className="text-sm font-bold text-black">{plan.name}</h4>
                                                        <p className="text-[10px] text-black/40 mt-0.5 lowercase">{plan.planId}</p>
                                                    </div>
                                                    <span className={`px-2 py-0.5 border rounded-full text-[9px] font-bold uppercase tracking-wider ${plan.isActive
                                                            ? "bg-neutral-50 border-light-border text-black/60"
                                                            : "bg-red-50 border-red-200 text-red-600"
                                                        }`}>
                                                        {plan.isActive ? "Active" : "Inactive"}
                                                    </span>
                                                </div>

                                                <div className="space-y-1">
                                                    <span className="text-2xl font-black text-black">₹{currentPrice.toLocaleString()}</span>
                                                    <span className="text-black/40 text-[10px] block font-medium uppercase tracking-wider">Per {periodLabel.replace('_', ' ')} cycle</span>
                                                </div>

                                                <div className="space-y-2 border-t border-light-border/30 pt-3">
                                                    <div className="flex justify-between text-xs text-black/70 font-semibold">
                                                        <span>Student Seats Cap:</span>
                                                        <span className="text-black">{plan.studentLimit.toLocaleString()}</span>
                                                    </div>
                                                    <div className="flex justify-between text-xs text-black/70 font-semibold">
                                                        <span>Staff Seats Cap:</span>
                                                        <span className="text-black">{plan.staffLimit.toLocaleString()}</span>
                                                    </div>
                                                </div>

                                                <div className="space-y-2 pt-1">
                                                    <span className="text-[10px] font-bold text-black/40 uppercase tracking-widest block">Bundled Features</span>
                                                    <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px] font-medium text-black/70">
                                                        {(plan.features || []).map((feature, fIdx) => (
                                                            <div key={fIdx} className="flex items-center gap-1.5 min-w-0">
                                                                <Check size={11} className="text-black shrink-0" strokeWidth={3} />
                                                                <span className="capitalize truncate leading-none">{feature.replace('_', ' ')}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setSelectedPlanForEdit(plan)}
                                                className="w-full mt-6 py-2 rounded-lg border border-light-border hover:border-black bg-white hover:bg-neutral-50 text-xs font-semibold text-black transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                                            >
                                                <Sliders size={12} /> Configure parameters
                                            </button>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>
                )}

                {/* ── PLAN PARAMETERS OVERRIDE DRAWER ── */}
                {selectedPlanForEdit && (
                    <SaaSPlanDrawer
                        plan={selectedPlanForEdit}
                        isOpen={!!selectedPlanForEdit}
                        onClose={() => setSelectedPlanForEdit(null)}
                        onSave={(updated) => {
                            savePlanMutation.mutate(updated);
                        }}
                        onDelete={() => {
                            setPlanToDelete(selectedPlanForEdit);
                        }}
                        isPending={savePlanMutation.isPending}
                    />
                )}

                {/* ── CREATE PLAN DRAWER ── */}
                {isCreatePlanOpen && (
                    <SaaSCreatePlanDrawer
                        isOpen={isCreatePlanOpen}
                        onClose={() => setIsCreatePlanOpen(false)}
                        onSave={(newPlan) => {
                            createPlanMutation.mutate(newPlan);
                        }}
                        isPending={createPlanMutation.isPending}
                    />
                )}

                {/* ── DELETE PLAN CONFIRMATION DRAWER ── */}
                {planToDelete && (
                    <DeletePlanDrawer
                        isOpen={!!planToDelete}
                        planName={planToDelete.name}
                        onClose={() => setPlanToDelete(null)}
                        onConfirm={async () => {
                            try {
                                await deletePlanMutation.mutateAsync(planToDelete.dbPlanId);
                                setPlanToDelete(null);
                            } catch (error) {
                                // Keep drawer open if delete mutation fails
                            }
                        }}
                        isPending={deletePlanMutation.isPending}
                    />
                )}

            </div>
        </CanAccess>
    );
}
