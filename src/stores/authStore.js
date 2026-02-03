import { create } from "zustand";

const STORAGE_KEY = "shop_auth_v1";

function safeParse(json) {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function readInitialState() {
  if (typeof window === "undefined") {
    return { token: null, role: null };
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return { token: null, role: null };

  const parsed = safeParse(raw);
  if (!parsed || typeof parsed !== "object") return { token: null, role: null };

  const token = typeof parsed.token === "string" ? parsed.token : null;
  const role = typeof parsed.role === "string" ? parsed.role : null;

  return { token, role };
}

function persistState({ token, role }) {
  if (typeof window === "undefined") return;
  if (!token) {
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, role }));
}

/**
 * Auth store
 * - Persists { token, role } in localStorage
 * - Provides login/logout helpers
 *
 * Note: HTTP layer should read the token from this store (or localStorage) and
 * attach it as: Authorization: Bearer <token>
 */
export const useAuthStore = create((set, get) => {
  const initial = readInitialState();

  return {
    token: initial.token,
    role: initial.role,

    isAuthenticated: () => Boolean(get().token),

    /**
     * Sets auth data after successful login.
     * @param {{ token: string, role?: string }} payload
     */
    setAuth: (payload) => {
      const token = typeof payload?.token === "string" ? payload.token : null;
      const role = typeof payload?.role === "string" ? payload.role : null;

      set({ token, role });
      persistState({ token, role });
    },

    /**
     * Clears auth data (local + persisted)
     */
    logout: () => {
      set({ token: null, role: null });
      persistState({ token: null, role: null });
    },

    /**
     * Convenience method to hydrate state from localStorage (if needed).
     * Useful if you want to call it on app start.
     */
    hydrate: () => {
      const next = readInitialState();
      set({ token: next.token, role: next.role });
    },

    /**
     * Returns an Authorization header object if token exists.
     * Useful for manual fetch calls.
     */
    getAuthHeader: () => {
      const token = get().token;
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
  };
});
