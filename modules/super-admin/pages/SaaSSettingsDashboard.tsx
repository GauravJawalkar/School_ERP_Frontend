"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import RouteGuard from "@/shared_components/Auth/RouteGuard";
import ErrorFallback from "@/shared_components/Commons/Errors/ErrorFallback";
import { Loader2, Save, Shield, CreditCard, Cloud, Server, Mail, ShieldCheck } from "lucide-react";
import PlatformAdminsTab from "../components/saas-settings/PlatformAdminsTab";
import toast from "react-hot-toast";
import LoadingSpinner from "@/shared_components/Commons/LoadingSpinner";
import { z } from "zod";
import { Select } from "@/shared_components/Commons/Select";

const platformSettingsSchema = z.object({
  platformName: z.string().trim().min(2, "Platform name must be at least 2 characters").max(120),
  supportEmail: z.string().trim().email("Please enter a valid support email"),
  baseDomain: z.string().trim().min(3, "Base domain is required").max(120),
  trialPeriodDays: z.number().int().min(0, "Trial days must be 0 or greater").max(365, "Trial days must be 365 or less"),
  allowRegistration: z.boolean(),
  stripePublicKey: z.string().trim().max(255),
  stripeSecretKey: z.string().trim().max(255),
  razorpayKeyId: z.string().trim().max(255),
  razorpayKeySecret: z.string().trim().max(255),
  sandboxMode: z.boolean(),
  defaultStudentLimit: z.number().int().min(-1, "Must be -1 (Unlimited) or >= 0"),
  defaultStaffLimit: z.number().int().min(-1, "Must be -1 (Unlimited) or >= 0"),
  maxUploadSizeMb: z.number().int().min(1, "Must be at least 1 MB").max(100, "Maximum 100 MB"),
  backupInterval: z.enum(["HOURLY", "DAILY", "WEEKLY", "MONTHLY"]),
  maintenanceMode: z.boolean(),
  smtpHost: z.string().trim().max(255),
  smtpPort: z.number().int().min(1, "Invalid SMTP port").max(65535, "Invalid SMTP port"),
  smtpSender: z.string().trim().max(255),
  smtpUsername: z.string().trim().max(255),
  smtpPassword: z.string().trim().max(255)
});

interface SaaSConfig {
  platformName: string;
  supportEmail: string;
  baseDomain: string;
  trialPeriodDays: number;
  allowRegistration: boolean;

  stripePublicKey: string;
  stripeSecretKey: string;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  sandboxMode: boolean;

  defaultStudentLimit: number;
  defaultStaffLimit: number;
  maxUploadSizeMb: number;
  backupInterval: string;
  maintenanceMode: boolean;

  smtpHost: string;
  smtpPort: number;
  smtpSender: string;
  smtpUsername: string;
  smtpPassword?: string;
}

export function SaaSSettingsDashboard() {
  const [activeTab, setActiveTab] = useState<"general" | "billing" | "limits" | "mailer" | "system" | "admins">("general");

  const [platformName, setPlatformName] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [baseDomain, setBaseDomain] = useState("");
  const [trialPeriodDays, setTrialPeriodDays] = useState<number>(14);
  const [allowRegistration, setAllowRegistration] = useState(true);

  const [stripePublicKey, setStripePublicKey] = useState("");
  const [stripeSecretKey, setStripeSecretKey] = useState("");
  const [razorpayKeyId, setRazorpayKeyId] = useState("");
  const [razorpayKeySecret, setRazorpayKeySecret] = useState("");
  const [sandboxMode, setSandboxMode] = useState(true);

  const [defaultStudentLimit, setDefaultStudentLimit] = useState<number>(1000);
  const [defaultStaffLimit, setDefaultStaffLimit] = useState<number>(100);
  const [maxUploadSizeMb, setMaxUploadSizeMb] = useState<number>(10);
  const [backupInterval, setBackupInterval] = useState("DAILY");
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState<number>(587);
  const [smtpSender, setSmtpSender] = useState("");
  const [smtpUsername, setSmtpUsername] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");

  const queryClient = useQueryClient();

  const getSystemConfig = async (): Promise<SaaSConfig> => {
    const response = await ApiClient.get(`${BASE_URL}/saas/settings/config`);
    return response.data.data;
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["getSystemConfig"],
    queryFn: getSystemConfig,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (data) {
      setPlatformName(data.platformName);
      setSupportEmail(data.supportEmail);
      setBaseDomain(data.baseDomain);
      setTrialPeriodDays(data.trialPeriodDays);
      setAllowRegistration(data.allowRegistration);

      setStripePublicKey(data.stripePublicKey);
      setStripeSecretKey(data.stripeSecretKey);
      setRazorpayKeyId(data.razorpayKeyId);
      setRazorpayKeySecret(data.razorpayKeySecret);
      setSandboxMode(data.sandboxMode);

      setDefaultStudentLimit(data.defaultStudentLimit);
      setDefaultStaffLimit(data.defaultStaffLimit);
      setMaxUploadSizeMb(data.maxUploadSizeMb);
      setBackupInterval(data.backupInterval);
      setMaintenanceMode(data.maintenanceMode);

      setSmtpHost(data.smtpHost);
      setSmtpPort(data.smtpPort);
      setSmtpSender(data.smtpSender);
      setSmtpUsername(data.smtpUsername);
      setSmtpPassword(data.smtpPassword || "");
    }
  }, [data]);

  const saveConfigMutation = useMutation({
    mutationFn: async (updatedConfig: SaaSConfig) => {
      const response = await ApiClient.put(`${BASE_URL}/saas/settings/config`, updatedConfig);
      return response.data;
    },
    onSuccess: (res) => {
      toast.success(res?.message || "Global SaaS settings saved successfully!");
      queryClient.invalidateQueries({ queryKey: ["getSystemConfig"] });
    },
    onError: (err: any) => {
      toast.error(extractApiErrorMessage(err, "Failed to save global SaaS settings."));
    }
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      platformName,
      supportEmail,
      baseDomain,
      trialPeriodDays,
      allowRegistration,
      stripePublicKey,
      stripeSecretKey,
      razorpayKeyId,
      razorpayKeySecret,
      sandboxMode,
      defaultStudentLimit,
      defaultStaffLimit,
      maxUploadSizeMb,
      backupInterval,
      maintenanceMode,
      smtpHost,
      smtpPort,
      smtpSender,
      smtpUsername,
      smtpPassword
    };

    const parsed = platformSettingsSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Please fix validation errors.");
      return;
    }

    saveConfigMutation.mutate(parsed.data);
  };

  if (isLoading) {
    return <LoadingSpinner message="Reading cluster settings..." containerHeight="h-[75vh]" />;
  }

  if (isError) {
    return <ErrorFallback refetch={refetch} title="Platform Settings" />;
  }

  return (
    <RouteGuard permission="saas.settings">
      <div className="pb-10 space-y-7">
        <div className="flex items-center justify-between border-b border-light-border pb-5">
          <div>
            <h1 className="text-xl font-bold text-black">SaaS Core Settings</h1>
            <p className="text-xs text-black/50 font-medium">Configure global DNS base mappings, payment gates, student capacity rules, system mailers, and node health</p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="w-full md:w-1/4 flex flex-col gap-1 text-xs">
            {[
              { id: "general", label: "General Config", icon: <Shield size={13} /> },
              { id: "billing", label: "Payment Gateways", icon: <CreditCard size={13} /> },
              { id: "limits", label: "Resource Limits", icon: <Server size={13} /> },
              { id: "mailer", label: "SMTP Emailer", icon: <Mail size={13} /> },
              { id: "system", label: "Backups & System", icon: <Cloud size={13} /> },
              { id: "admins", label: "Platform Admins", icon: <ShieldCheck size={13} /> }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full px-3 py-2.5 rounded-lg font-semibold text-left transition flex items-center gap-2 cursor-pointer ${activeTab === tab.id
                    ? "bg-black text-white"
                    : "text-black/60 bg-white border border-light-border hover:bg-neutral-50"
                  }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "admins" ? (
            <div className="w-full md:w-3/4">
              <PlatformAdminsTab />
            </div>
          ) : (
          <form onSubmit={handleSave} className="w-full md:w-3/4 bg-white border border-light-border rounded-xl p-6 shadow-xs space-y-6">
            {activeTab === "general" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <h3 className="text-xs font-semibold text-black/80 uppercase tracking-wider mb-2">Global Platform Config</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Platform Title Name</label>
                    <input
                      type="text"
                      required
                      value={platformName}
                      onChange={(e) => setPlatformName(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-semibold focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Support Contact Email</label>
                    <input
                      type="email"
                      required
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-medium focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Base Domain DNS Mapping</label>
                    <input
                      type="text"
                      required
                      value={baseDomain}
                      onChange={(e) => setBaseDomain(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Default Trial Span (Days)</label>
                    <input
                      type="number"
                      required
                      value={trialPeriodDays}
                      onChange={(e) => setTrialPeriodDays(Number(e.target.value))}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-bold focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border border-light-border bg-gray-50/50 text-xs">
                  <div className="space-y-0.5">
                    <span className="font-bold text-black">Allow Public Onboarding</span>
                    <p className="text-[10px] text-black/40">Permit schools to register subdomains from landing pages</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={allowRegistration}
                    onChange={(e) => setAllowRegistration(e.target.checked)}
                    className="h-4 w-4 accent-black cursor-pointer animate-in fade-in duration-100"
                  />
                </div>
              </div>
            )}

            {activeTab === "billing" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <h3 className="text-xs font-semibold text-black/80 uppercase tracking-wider mb-2">Payment Gateway Credentials</h3>

                <div className="flex items-center justify-between p-3 rounded-lg border border-light-border bg-gray-50/50 text-xs">
                  <div className="space-y-0.5">
                    <span className="font-bold text-black">Sandbox Testing Mode</span>
                    <p className="text-[10px] text-black/40">Forces all transaction hooks to process test tokens only</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={sandboxMode}
                    onChange={(e) => setSandboxMode(e.target.checked)}
                    className="h-4 w-4 accent-black cursor-pointer"
                  />
                </div>

                <div className="space-y-3 pt-2">
                  <span className="text-[10px] font-bold text-black/40 uppercase tracking-widest block border-b border-gray-50 pb-1">Stripe Checkout Parameters</span>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Stripe Public Key</label>
                    <input
                      type="text"
                      value={stripePublicKey}
                      onChange={(e) => setStripePublicKey(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Stripe Secret Key</label>
                    <input
                      type="password"
                      value={stripeSecretKey}
                      onChange={(e) => setStripeSecretKey(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <span className="text-[10px] font-bold text-black/40 uppercase tracking-widest block border-b border-gray-50 pb-1">Razorpay API Keys</span>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Razorpay Key ID</label>
                    <input
                      type="text"
                      value={razorpayKeyId}
                      onChange={(e) => setRazorpayKeyId(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Razorpay Key Secret</label>
                    <input
                      type="password"
                      value={razorpayKeySecret}
                      onChange={(e) => setRazorpayKeySecret(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "limits" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <h3 className="text-xs font-semibold text-black/80 uppercase tracking-wider mb-2">Global System Limits & Capacities</h3>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Default Allowed Students Limit</label>
                  <input
                    type="number"
                    required
                    value={defaultStudentLimit}
                    onChange={(e) => setDefaultStudentLimit(Number(e.target.value))}
                    className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-bold focus:ring-2 focus:ring-black/10 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Default Allowed Staff Limit</label>
                  <input
                    type="number"
                    required
                    value={defaultStaffLimit}
                    onChange={(e) => setDefaultStaffLimit(Number(e.target.value))}
                    className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-bold focus:ring-2 focus:ring-black/10 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Maximum Allowed Document Upload Size (MB)</label>
                  <input
                    type="number"
                    required
                    value={maxUploadSizeMb}
                    onChange={(e) => setMaxUploadSizeMb(Number(e.target.value))}
                    className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-bold focus:ring-2 focus:ring-black/10 transition"
                  />
                </div>
              </div>
            )}

            {activeTab === "mailer" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <h3 className="text-xs font-semibold text-black/80 uppercase tracking-wider mb-2">Outbound SMTP Mailer Configuration</h3>

                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2 space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">SMTP Outbound Host</label>
                    <input
                      type="text"
                      required
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      placeholder="smtp.mailgun.org"
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">SMTP Port</label>
                    <input
                      type="number"
                      required
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(Number(e.target.value))}
                      placeholder="587"
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-bold focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Default Outbound Sender Address</label>
                  <input
                    type="text"
                    required
                    value={smtpSender}
                    onChange={(e) => setSmtpSender(e.target.value)}
                    placeholder="no-reply@layernlooms.com"
                    className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg font-medium focus:ring-2 focus:ring-black/10 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">SMTP Account Username</label>
                    <input
                      type="text"
                      required
                      value={smtpUsername}
                      onChange={(e) => setSmtpUsername(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">SMTP Account Password</label>
                    <input
                      type="password"
                      required
                      value={smtpPassword}
                      onChange={(e) => setSmtpPassword(e.target.value)}
                      className="w-full border border-input-border text-xs p-2.5 outline-none rounded-lg focus:ring-2 focus:ring-black/10 transition"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "system" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <h3 className="text-xs font-semibold text-black/80 uppercase tracking-wider mb-2">Backup & Standing Status</h3>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-black/70 block uppercase tracking-wider">Automated Backup Interval</label>
                  <Select
                      size="sm"
                      value={backupInterval}
                      onChange={setBackupInterval}
                      className="w-full"
                      options={[
                          { value: "DAILY", label: "Daily Backups" },
                          { value: "WEEKLY", label: "Weekly Syncs" },
                          { value: "MONTHLY", label: "Monthly Cycle Archive" }
                      ]}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border border-red-100 bg-red-50/20 text-xs mt-4">
                  <div className="space-y-0.5">
                    <span className="font-bold text-red-700">Platform Maintenance Mode</span>
                    <p className="text-[10px] text-red-600/70">Locks access to all school subdomains during system updates</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="h-4 w-4 accent-red-600 cursor-pointer"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-light-border">
              <button
                type="submit"
                disabled={saveConfigMutation.isPending}
                className="h-9 px-4 rounded-lg bg-black text-white text-xs font-bold hover:bg-black/90 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Save size={13} />
                {saveConfigMutation.isPending ? "Applying Changes..." : "Save Settings"}
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </RouteGuard>
  );
}
