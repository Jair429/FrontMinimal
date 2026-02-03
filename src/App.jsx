import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import NavBar from "./components/NavBar";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleProtectedRoute from "./routes/admin/RoleProtectedRoute";

import Home from "./pages/Home";
import ProductDetail from "./pages/ProductDetail";

// Admin (products)
import ProductsAdmin from "./pages/admin/ProductsAdmin";
import ProductForm from "./pages/admin/ProductForm";

// These pages are part of the pending work you asked to finish.
// Make sure these files exist:
// - src/pages/auth/Login.jsx
// - src/pages/auth/Register.jsx
// - src/pages/cart/Cart.jsx
// - src/pages/checkout/Checkout.jsx
// - src/pages/orders/Orders.jsx
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Cart from "./pages/cart/Cart";
import Checkout from "./pages/checkout/Checkout";
import Orders from "./pages/orders/Orders";

import { useAuthStore } from "./stores/authStore";
import { useCartStore } from "./stores/cartStore";

export default function App() {
    const token = useAuthStore((s) => s.token);
    const role = useAuthStore((s) => s.role);
    const logout = useAuthStore((s) => s.logout);

    const cartCount = useCartStore((s) => s.getItemsCount());
    const fetchCart = useCartStore((s) => s.fetchCart);
    const resetCart = useCartStore((s) => s.reset);

    useEffect(() => {
        // Hydrate cart when user is authenticated; clear it on logout.
        if (token) {
            fetchCart().catch(() => {
                // ignore here; UI pages will show errors when needed
            });
        } else {
            resetCart();
        }
    }, [token, fetchCart, resetCart]);

    return (
        <>
            <NavBar
                isAuthed={Boolean(token)}
                userRole={role}
                cartCount={cartCount}
                onLogout={logout}
            />

            <Routes>
                {/* Public */}
                <Route path="/" element={<Home />} />
                <Route path="/products/:id" element={<ProductDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Protected */}
                <Route element={<ProtectedRoute />}>
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/orders" element={<Orders />} />
                </Route>

                {/* Admin (roles: admin | moderador | empleado) */}
                <Route
                    element={
                        <RoleProtectedRoute
                            allowedRoles={["admin", "moderador", "empleado"]}
                        />
                    }
                >
                    <Route path="/admin/products" element={<ProductsAdmin />} />
                    <Route
                        path="/admin/products/new"
                        element={<ProductForm />}
                    />
                    <Route
                        path="/admin/products/:id/edit"
                        element={<ProductForm />}
                    />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    );
}
