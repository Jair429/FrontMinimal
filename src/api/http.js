import axios from "axios";

const API_BASE_URL =
    // In dev, keep requests relative so Vite proxy (/api -> http://localhost:5000) can avoid CORS
    // and prevent double "/api" when VITE_API_BASE_URL already includes it.
    import.meta.env.DEV
        ? ""
        : import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:5000";

const TOKEN_STORAGE_KEY =
    import.meta.env.VITE_AUTH_TOKEN_KEY?.trim() || "auth_token";

export const http = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 20000,
});

export default http;

/**
 * Reads the auth token from localStorage.
 * Keep this function small and synchronous because it runs on every request.
 */
export function getAuthToken() {
    try {
        return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
        return null;
    }
}

/**
 * Stores the auth token in localStorage.
 */
export function setAuthToken(token) {
    try {
        if (!token) localStorage.removeItem(TOKEN_STORAGE_KEY);
        else localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch {
        // ignore storage failures (e.g. privacy mode)
    }
}

/**
 * Axios request interceptor:
 * If a token exists, inject `Authorization: Bearer <token>`
 */
http.interceptors.request.use((config) => {
    const token = getAuthToken();
    if (token) {
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

/**
 * Optional response interceptor:
 * Normalize errors a bit and allow app-level handling if needed.
 */
http.interceptors.response.use(
    (response) => response,
    (error) => {
        // If backend returns JSON { message }, keep it accessible
        const message =
            error?.response?.data?.message ||
            error?.response?.data?.error ||
            error?.message ||
            "Request failed";

        error.normalizedMessage = message;

        // Common case: token expired/invalid → you can react in UI/store if desired
        // if (error?.response?.status === 401) { ... }

        return Promise.reject(error);
    },
);
