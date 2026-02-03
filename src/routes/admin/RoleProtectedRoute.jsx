import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";

/**
 * RoleProtectedRoute
 *
 * Protects nested routes by:
 * 1) requiring authentication (JWT token present)
 * 2) requiring the user's role to be included in `allowedRoles`
 *
 * Usage:
 * <Route element={<RoleProtectedRoute allowedRoles={["admin","moderador","empleado"]} />}>
 *   <Route path="/admin/products" element={<ProductsAdmin />} />
 * </Route>
 */
export default function RoleProtectedRoute({
  allowedRoles = [],
  redirectTo = "/login",
  unauthorizedTo = "/",
}) {
  const location = useLocation();
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.role);

  // Not logged in → send to login and preserve intended destination.
  if (!token) {
    return (
      <Navigate
        to={redirectTo}
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  // Logged in but role not allowed → send away.
  const allowAll = !Array.isArray(allowedRoles) || allowedRoles.length === 0;
  const isAllowed = allowAll ? true : allowedRoles.includes(role);

  if (!isAllowed) {
    return <Navigate to={unauthorizedTo} replace />;
  }

  return <Outlet />;
}
