"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff, Infinity, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { BASE_URL } from "@/constants/constants";
import { PublicApiClient, extractApiErrorMessage } from "@/interceptors/ApiClient";
import { useAuthStore } from "@/store/authStore";
import { LoginSchemaFormValues, loginFormSchema } from "@/validations/login.validation";

const INPUT_CLASS =
    "w-full h-9 px-3 rounded-lg border border-input-border bg-white text-xs font-normal text-black placeholder:text-black/35 outline-none transition focus:border-black/60 focus:ring-2 focus:ring-neutral-400/25";

const LoginPage = () => {
    const setUser = useAuthStore((s) => s.setUser);
    const setAccessToken = useAuthStore((s) => s.setAccessToken);
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);

    const loginMutation = useMutation({
        mutationFn: async (data: { email: string; password: string }) => {
            const response = await PublicApiClient.post(`${BASE_URL}/auth/login`, {
                email: data.email.trim(),
                password: data.password,
            });
            return response.data?.user;
        },
        onSuccess: (data) => {
            setAccessToken(data?.accessToken);
            setUser(data);
            toast.success("Login successful.");
            router.push("/dashboard");
        },
        onError: (error: unknown) => {
            toast.error(extractApiErrorMessage(error, "Invalid credentials. Please try again."));
        },
    });

    const form = useForm({
        defaultValues: {
            email: "",
            password: "",
        } satisfies LoginSchemaFormValues,
        onSubmit: async ({ value }) => {
            loginMutation.mutate(value);
        },
    });

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
    };

    return (
        <section className="min-h-screen flex items-center justify-center px-4 py-10 bg-neutral-50/60 antialiased">
            <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-2xl border border-light-border bg-white shadow-xs overflow-hidden">
                {/* Left Brand Panel */}
                <div className="hidden md:flex flex-col justify-between bg-neutral-50 border-r border-light-border p-8 lg:p-10">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-black text-white flex items-center justify-center shrink-0">
                            <Infinity size={20} />
                        </div>
                        <span className="text-base font-semibold tracking-tight text-black">
                            School ERP
                        </span>
                    </div>

                    <div className="space-y-2.5 max-w-xs">
                        <h2 className="text-lg font-semibold tracking-tight text-black leading-snug">
                            Everything your school needs, in one workspace.
                        </h2>
                        <p className="text-xs text-black/55 leading-relaxed">
                            Sign in with your registered email address to manage academics,
                            attendance, fees, staff, and daily campus operations.
                        </p>
                    </div>
                </div>

                {/* Right Form Panel */}
                <div className="p-7 sm:p-10 md:p-12 flex flex-col justify-center">
                    <div className="w-full max-w-sm mx-auto">
                        {/* Mobile Brand Mark */}
                        <div className="flex md:hidden items-center justify-center gap-2 mb-6">
                            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center">
                                <Infinity size={18} />
                            </div>
                            <span className="text-base font-semibold tracking-tight text-black">
                                School ERP
                            </span>
                        </div>

                        {/* Heading */}
                        <div className="text-center md:text-left mb-7">
                            <h1 className="text-xl font-bold tracking-tight text-black">
                                Sign in to School ERP
                            </h1>
                            <p className="text-xs text-black/55 mt-1">
                                Enter your credentials to access your dashboard.
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <form.Field
                                name="email"
                                validators={{
                                    onChange: loginFormSchema.shape.email,
                                    onBlur: loginFormSchema.shape.email,
                                }}
                            >
                                {(field) => (
                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="login-email"
                                            className="block text-xs font-medium text-black/80"
                                        >
                                            Email Address
                                        </label>
                                        <input
                                            id="login-email"
                                            type="email"
                                            name="email"
                                            autoComplete="email"
                                            value={field.state.value}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                            onBlur={field.handleBlur}
                                            placeholder="name@school.com"
                                            className={INPUT_CLASS}
                                        />
                                        {field.state.meta.isTouched &&
                                            field.state.meta.errors.length > 0 && (
                                                <p className="text-[11px] text-red-600">
                                                    {field.state.meta.errors[0]?.message}
                                                </p>
                                            )}
                                    </div>
                                )}
                            </form.Field>

                            <form.Field
                                name="password"
                                validators={{
                                    onChange: loginFormSchema.shape.password,
                                    onBlur: loginFormSchema.shape.password,
                                }}
                            >
                                {(field) => (
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <label
                                                htmlFor="login-password"
                                                className="block text-xs font-medium text-black/80"
                                            >
                                                Password
                                            </label>
                                            <Link
                                                href="/forgot-password"
                                                className="text-xs font-medium text-black/55 hover:text-black hover:underline underline-offset-2 transition"
                                            >
                                                Forgot password?
                                            </Link>
                                        </div>
                                        <div className="relative">
                                            <input
                                                id="login-password"
                                                type={showPassword ? "text" : "password"}
                                                name="password"
                                                autoComplete="current-password"
                                                value={field.state.value}
                                                onChange={(e) => field.handleChange(e.target.value)}
                                                onBlur={field.handleBlur}
                                                placeholder="Enter your password"
                                                className={`${INPUT_CLASS} pr-9`}
                                            />
                                            <button
                                                type="button"
                                                aria-label={
                                                    showPassword ? "Hide password" : "Show password"
                                                }
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                className="cursor-pointer absolute top-1/2 -translate-y-1/2 right-2.5 text-black/45 hover:text-black transition"
                                            >
                                                {showPassword ? (
                                                    <Eye size={15} />
                                                ) : (
                                                    <EyeOff size={15} />
                                                )}
                                            </button>
                                        </div>
                                        {field.state.meta.isTouched &&
                                            field.state.meta.errors.length > 0 && (
                                                <p className="text-[11px] text-red-600">
                                                    {field.state.meta.errors[0]?.message}
                                                </p>
                                            )}
                                    </div>
                                )}
                            </form.Field>

                            <button
                                type="submit"
                                disabled={loginMutation.isPending}
                                className="w-full h-9 mt-1 rounded-lg bg-black text-white text-xs font-semibold hover:bg-black/90 transition inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400/50"
                            >
                                {loginMutation.isPending ? (
                                    <>
                                        <Loader2 size={14} className="animate-spin" />
                                        Signing in...
                                    </>
                                ) : (
                                    "Sign in with Email"
                                )}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="relative flex items-center my-5">
                            <div className="grow border-t border-light-border" />
                            <span className="shrink mx-3 text-[11px] text-black/45 uppercase tracking-wider">
                                or continue with
                            </span>
                            <div className="grow border-t border-light-border" />
                        </div>

                        {/* Google Button */}
                        <button
                            type="button"
                            className="w-full h-9 rounded-lg border border-input-border bg-white hover:bg-neutral-50 transition inline-flex items-center justify-center gap-2.5 text-xs font-medium text-black/85 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400/50"
                        >
                            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                                <path
                                    fill="#4285F4"
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                />
                                <path
                                    fill="#34A853"
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                />
                                <path
                                    fill="#FBBC05"
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                />
                                <path
                                    fill="#EA4335"
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                />
                            </svg>
                            Google
                        </button>

                        {/* Terms */}
                        <p className="text-[11px] text-black/45 leading-relaxed text-center mt-6">
                            By continuing, you agree to our{" "}
                            <Link
                                href="/terms"
                                className="underline underline-offset-2 hover:text-black transition"
                            >
                                Terms of Service
                            </Link>{" "}
                            and{" "}
                            <Link
                                href="/policy"
                                className="underline underline-offset-2 hover:text-black transition"
                            >
                                Privacy Policy
                            </Link>
                            .
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default LoginPage;
