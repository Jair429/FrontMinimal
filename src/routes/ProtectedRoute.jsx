import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

/**
 * Protects routes that require authentication.
 *
 * Usage:
 * <Route element={<ProtectedRoute />}>
 *   <Route path="/cart" element={<Cart />} />
 * </Route>
 *
 * Or:
 * <Route element={<ProtectedRoute redirectTo="/login" />}>
 *   ...
 * </Route>
 */
export default function ProtectedRoute({ redirectTo = "/login" }) {
  const location = useLocation();
  const token = useAuthStore((s) => s.token);

  // If there's no token, force login and preserve the intended destination.
  if (!token) {
    return (
      <Navigate
        to={redirectTo}
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return <Outlet />;
}
