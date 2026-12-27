"use client";

import { useState, useEffect } from "react";
import { X, Calendar, Info, RefreshCw, AlertCircle, Users, GraduationCap } from "lucide-react";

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

interface SaaSContractDrawerProps {
    contract: Contract | null;
    plans: SaaSPlan[];
    isOpen: boolean;
    mode?: "assign" | "renew";
    onClose: () => void;
    onSave: (payload: {
        instituteId: number;
        planId: number;
        priceId: number;
        billingPeriod: string;
        amount: number;
        paymentGateway: string;
        gatewayTransactionId: string;
    }) => Promise<any> | void;
}

const formatPeriodLabel = (period: string) => {
    switch (period) {
        case "MONTHLY":
            return "Monthly";
        case "HALF_YEARLY":
            return "Half-Yearly (6 Months)";
        case "ANNUALLY":
            return "Annually (1 Year)";
        default:
            return period;
    }
};

export default function SaaSContractDrawer({
    contract,
    plans = [],
    isOpen,
    mode = "assign",
    onClose,
    onSave
}: SaaSContractDrawerProps) {
    const [selectedPlanId, setSelectedPlanId] = useState<string>("");
    const [selectedBillingPeriod, setSelectedBillingPeriod] = useState<string>("MONTHLY");
    const [amount, setAmount] = useState<number>(0);
    const [paymentGateway, setPaymentGateway] = useState("MANUAL");
    const [gatewayTransactionId, setGatewayTransactionId] = useState("");
    const [animateIn, setAnimateIn] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (contract && isOpen) {
            setIsSaving(false);
            if (plans.length > 0) {
                const matchedPlan =
                    plans.find(
                        (p) =>
                            p.name?.toLowerCase() === contract.tierName?.toLowerCase()
                    ) || plans[0];

                if (matchedPlan) {
                    setSelectedPlanId(matchedPlan.planId);
                    const matchedPrice =
                        matchedPlan.prices?.find(
                            (pr) => pr.billingPeriod === contract.billingCycle
                        ) || matchedPlan.prices?.[0];
                    if (matchedPrice) {
                        setSelectedBillingPeriod(matchedPrice.billingPeriod);
                        setAmount(
                            contract.price > 0 &&
                                matchedPrice.billingPeriod === contract.billingCycle
                                ? contract.price
                                : parseFloat(matchedPrice.amount)
                        );
                    } else {
                        setSelectedBillingPeriod(contract.billingCycle || "MONTHLY");
                        setAmount(contract.price || 0);
                    }
                }
            }
            setPaymentGateway("MANUAL");
            setGatewayTransactionId("");
            const timer = setTimeout(() => setAnimateIn(true), 50);
            return () => clearTimeout(timer);
        } else {
            setAnimateIn(false);
        }
    }, [contract, isOpen, plans]);

    if (!contract || !isOpen) return null;

    const selectedPlan = plans.find((p) => p.planId === selectedPlanId) || null;
    const availablePrices = selectedPlan?.prices || [];
    const selectedPriceObj =
        availablePrices.find((pr) => pr.billingPeriod === selectedBillingPeriod) ||
        availablePrices[0] ||
        null;

    const handleClose = () => {
        if (isSaving) return;
        setAnimateIn(false);
        setTimeout(onClose, 300);
    };

    const handlePlanChange = (planId: string) => {
        if (isSaving) return;
        setSelectedPlanId(planId);
        const plan = plans.find((p) => p.planId === planId);
        if (plan) {
            const matchedPrice =
                plan.prices?.find((pr) => pr.billingPeriod === selectedBillingPeriod) ||
                plan.prices?.[0];
            if (matchedPrice) {
                setAmount(parseFloat(matchedPrice.amount));
                setSelectedBillingPeriod(matchedPrice.billingPeriod);
            } else {
                setAmount(0);
            }
        }
    };

    const handleBillingPeriodChange = (period: string) => {
        if (isSaving) return;
        setSelectedBillingPeriod(period);
        const plan = plans.find((p) => p.planId === selectedPlanId);
        const matchedPrice = plan?.prices?.find((pr) => pr.billingPeriod === period);
        if (matchedPrice) {
            setAmount(parseFloat(matchedPrice.amount));
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSaving || !selectedPlan || !selectedPriceObj) return;

        try {
            setIsSaving(true);
            await onSave({
                instituteId: contract.instituteId,
                planId: selectedPlan.dbPlanId,
                priceId: selectedPriceObj.id,
                billingPeriod: selectedPriceObj.billingPeriod,
                amount,
                paymentGateway,
                gatewayTransactionId
            });
            handleClose();
        } catch {
            // Keep drawer open for admin revision if saving fails
        } finally {
            setIsSaving(false);
        }
    };

    const isRenew = mode === "renew";

    return (
        <div className="fixed inset-0 z-50 overflow-hidden">
            {/* Backdrop */}
            <div
                className={`absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300 ${
                    animateIn ? "opacity-100" : "opacity-0"
                }`}
                onClick={handleClose}
            />

            <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
                {/* Slide-over panel */}
                <div
                    className={`w-screen max-w-md bg-white border-l border-light-border shadow-2xl flex flex-col justify-between transform transition-transform duration-300 ease-in-out ${
                        animateIn ? "translate-x-0" : "translate-x-full"
                    }`}
                >
                    {/* Header */}
                    <div className="p-6 border-b border-light-border flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center border border-light-border text-black">
                                {isRenew ? <RefreshCw size={15} /> : <Calendar size={15} />}
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-black tracking-tight">
                                    {isRenew
                                        ? "Renew Subscription"
                                        : "Assign / Change Plan"}
                                </h3>
                                <p className="text-[11px] text-black/45 font-medium">
                                    {isRenew
                                        ? "Start a fresh billing term & log payment"
                                        : "Switch tier limits & log transaction"}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSaving}
                            className="h-8 w-8 rounded-lg border border-light-border bg-white flex items-center justify-center text-black/50 hover:text-black transition hover:bg-neutral-50 shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <X size={14} />
                        </button>
                    </div>

                    {/* Body */}
                    <form
                        onSubmit={handleSave}
                        className="flex-1 overflow-y-auto p-6 space-y-5 slim-scrollbar"
                    >
                        <div className="p-3 bg-neutral-50 border border-light-border rounded-lg flex gap-2.5 text-xs text-black/65 leading-relaxed">
                            <Info size={16} className="shrink-0 text-black/70 mt-0.5" />
                            <span>
                                {isRenew ? (
                                    <>
                                        Renewing{" "}
                                        <strong className="text-black">
                                            {contract.schoolName}
                                        </strong>{" "}
                                        activates a new billing term starting today and supersedes any prior active plan.
                                    </>
                                ) : (
                                    <>
                                        Updating the subscription for{" "}
                                        <strong className="text-black">
                                            {contract.schoolName}
                                        </strong>{" "}
                                        immediately replaces the previous active plan and applies the new seat limits.
                                    </>
                                )}
                            </span>
                        </div>

                        {plans.length === 0 ? (
                            <div className="p-4 rounded-lg border border-amber-200 bg-amber-50/70 flex gap-2.5 text-xs text-amber-800">
                                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                                <span>
                                    No subscription plans found. Create a plan under{" "}
                                    <strong>SaaS → Subscriptions</strong> first.
                                </span>
                            </div>
                        ) : (
                            <>
                                {/* Plan Dropdown */}
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                                        Select Plan
                                    </label>
                                    <select
                                        value={selectedPlanId}
                                        onChange={(e) => handlePlanChange(e.target.value)}
                                        disabled={isSaving}
                                        className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-semibold focus:ring-2 focus:ring-black/10 transition bg-white text-black disabled:opacity-60 disabled:bg-neutral-50"
                                    >
                                        {plans.map((plan) => (
                                            <option key={plan.planId} value={plan.planId}>
                                                {plan.name}
                                                {!plan.isActive ? " (Inactive)" : ""}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Included Seat Limits Preview */}
                                {selectedPlan && (
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="border border-light-border rounded-lg p-3 bg-gray-50/60">
                                            <span className="text-[10px] font-bold text-black/45 uppercase tracking-wider flex items-center gap-1">
                                                <GraduationCap size={12} /> Student Limit
                                            </span>
                                            <p className="text-sm font-bold text-black mt-1 tabular-nums">
                                                {selectedPlan.studentLimit === -1
                                                    ? "Unlimited"
                                                    : selectedPlan.studentLimit.toLocaleString()}
                                            </p>
                                        </div>
                                        <div className="border border-light-border rounded-lg p-3 bg-gray-50/60">
                                            <span className="text-[10px] font-bold text-black/45 uppercase tracking-wider flex items-center gap-1">
                                                <Users size={12} /> Staff Limit
                                            </span>
                                            <p className="text-sm font-bold text-black mt-1 tabular-nums">
                                                {selectedPlan.staffLimit === -1
                                                    ? "Unlimited"
                                                    : selectedPlan.staffLimit.toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Billing Cycle */}
                                {availablePrices.length === 0 ? (
                                    <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/70 flex gap-2 text-xs text-rose-700">
                                        <AlertCircle size={15} className="shrink-0 mt-0.5" />
                                        <span>
                                            This plan has no configured prices yet. Add pricing under{" "}
                                            <strong>SaaS → Subscriptions</strong> before assigning it.
                                        </span>
                                    </div>
                                ) : (
                                    <>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                                                Billing Interval
                                            </label>
                                            <select
                                                value={selectedPriceObj?.billingPeriod || ""}
                                                onChange={(e) =>
                                                    handleBillingPeriodChange(e.target.value)
                                                }
                                                disabled={isSaving}
                                                className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-semibold focus:ring-2 focus:ring-black/10 transition bg-white text-black disabled:opacity-60 disabled:bg-neutral-50"
                                            >
                                                {availablePrices.map((pr) => (
                                                    <option
                                                        key={pr.id}
                                                        value={pr.billingPeriod}
                                                    >
                                                        {formatPeriodLabel(pr.billingPeriod)} — ₹
                                                        {Number(pr.amount).toLocaleString("en-IN")}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Price */}
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                                                Amount Collected (₹)
                                            </label>
                                            <input
                                                type="number"
                                                min={0}
                                                value={amount}
                                                onChange={(e) =>
                                                    setAmount(Number(e.target.value))
                                                }
                                                disabled={isSaving}
                                                className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-bold focus:ring-2 focus:ring-black/10 transition text-black tabular-nums disabled:opacity-60 disabled:bg-neutral-50"
                                            />
                                        </div>

                                        <div className="border-t border-light-border pt-4 space-y-4">
                                            <span className="text-[10px] font-bold text-black/45 uppercase tracking-widest block">
                                                Payment Record Details
                                            </span>

                                            {/* Gateway */}
                                            <div className="space-y-1.5">
                                                <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                                                    Payment Method
                                                </label>
                                                <select
                                                    value={paymentGateway}
                                                    onChange={(e) =>
                                                        setPaymentGateway(e.target.value)
                                                    }
                                                    disabled={isSaving}
                                                    className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-semibold focus:ring-2 focus:ring-black/10 transition bg-white text-black disabled:opacity-60 disabled:bg-neutral-50"
                                                >
                                                    <option value="MANUAL">
                                                        Manual Settlement (Cash / Bank Transfer)
                                                    </option>
                                                    <option value="RAZORPAY">Razorpay</option>
                                                    <option value="STRIPE">Stripe</option>
                                                </select>
                                            </div>

                                            {/* Txn ID */}
                                            <div className="space-y-1.5">
                                                <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">
                                                    Transaction Reference (Optional)
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. TXN-90210-987"
                                                    value={gatewayTransactionId}
                                                    onChange={(e) =>
                                                        setGatewayTransactionId(e.target.value)
                                                    }
                                                    disabled={isSaving}
                                                    className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-semibold focus:ring-2 focus:ring-black/10 transition text-black placeholder:text-black/30 disabled:opacity-60 disabled:bg-neutral-50"
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </form>

                    {/* Actions */}
                    <div className="p-6 border-t border-light-border bg-gray-50/50 flex gap-3">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSaving}
                            className="w-1/2 py-2.5 rounded-lg border border-light-border bg-white text-xs font-semibold text-black hover:bg-neutral-50 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            onClick={handleSave}
                            disabled={isSaving || !selectedPlan || !selectedPriceObj}
                            className="w-1/2 py-2.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-black/90 transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSaving
                                ? isRenew
                                    ? "Renewing..."
                                    : "Saving..."
                                : isRenew
                                ? "Renew & Activate"
                                : "Save & Activate"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
