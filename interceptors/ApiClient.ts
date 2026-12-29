import { useAuthStore } from "@/store/authStore";
import axios from "axios";
import toast from "react-hot-toast";
import { BASE_URL } from "@/constants/constants";

let isRedirectingForRevokedSession = false;

export interface ApiFieldError {
    field: string;
    message: string;
}

export function extractApiErrorMessage(
    error: any,
    fallback = "Something went wrong. Please try again."
): string {
    const data = error?.response?.data;
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
        return data.errors[0].message || data.message || fallback;
    }
    return data?.message || error?.message || fallback;
}

export function extractApiFieldErrors(error: any): ApiFieldError[] {
    const data = error?.response?.data;
    return Array.isArray(data?.errors) ? data.errors : [];
}

export const ApiClient = axios.create({
    baseURL: process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || BASE_URL,
    withCredentials: true
});

// For endpoints that don't require authentication
export const PublicApiClient = axios.create({
    baseURL: process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || BASE_URL,
    withCredentials: true
});

// Request Interceptor (Add the accessToken to every request)
ApiClient.interceptors.request.use((config) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
});

// Response Interceptor
ApiClient.interceptors.response.use(
    (response) => {
        const newToken = response.headers["authorization"];
        if (newToken) {
            const token = newToken.replace("Bearer ", "").trim();
            useAuthStore.getState().setAccessToken(token);
        }
        return response;
    },
    (error) => {
        const status = error.response?.status;
        const code = error.response?.data?.code;
        const isRevoked =
            code === "ACCOUNT_DEACTIVATED" || code === "ACCOUNT_REMOVED";

        if ((status === 401 || isRevoked) && typeof window !== "undefined") {
            useAuthStore.getState().clearAuth();
            if (isRevoked && !isRedirectingForRevokedSession) {
                isRedirectingForRevokedSession = true;
                toast.error(
                    error.response?.data?.message ||
                        "Your account is no longer active. Please contact your administrator."
                );
            }
            if (window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        }
        return Promise.reject(error);
    }
);
