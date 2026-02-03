import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { loginUser } from "../../api/auth";
import { setAuthToken } from "../../api/http";
import { useAuthStore } from "../../stores/authStore";
import { useCartStore } from "../../stores/cartStore";

import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";

import authStyles from "./Auth.module.css";

function getRedirectPath(state) {
    const from = state?.from;
    if (typeof from === "string" && from.startsWith("/")) return from;
    return "/";
}

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();

    const setAuth = useAuthStore((s) => s.setAuth);
    const token = useAuthStore((s) => s.token);

    const resetCartStore = useCartStore((s) => s.reset);
    const fetchCart = useCartStore((s) => s.fetchCart);

    const redirectTo = useMemo(
        () => getRedirectPath(location.state),
        [location.state],
    );

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [okMessage, setOkMessage] = useState("");

    // If already logged in, redirect
    useEffect(() => {
        if (token) {
            navigate(redirectTo, { replace: true });
        }
    }, [token, redirectTo, navigate]);

    async function onSubmit(e) {
        e.preventDefault();
        setError("");
        setOkMessage("");

        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail) {
            setError("Ingresa tu correo.");
            return;
        }
        if (!password) {
            setError("Ingresa tu contraseña.");
            return;
        }

        setSubmitting(true);

        try {
            // Login
            const data = await loginUser({ email: cleanEmail, password });

            const nextToken = data?.token;
            const role = data?.role ?? null;

            if (!nextToken) {
                throw new Error("El backend no devolvió token.");
            }

            // Persist token in BOTH places:
            // 1) localStorage key expected by axios interceptor (src/api/http.js)
            setAuthToken(nextToken);

            // 2) zustand store (keeps role + app state)
            setAuth({ token: nextToken, role });

            // Reset any stale cart UI and fetch from backend (cart is persisted server-side)
            resetCartStore();
            try {
                await fetchCart();
            } catch {
                // cart fetch is optional here; you might have empty cart or backend might block
            }

            setOkMessage("Sesión iniciada correctamente.");
            navigate(redirectTo, { replace: true });
        } catch (err) {
            const msg =
                err?.response?.data?.message ||
                err?.normalizedMessage ||
                err?.message ||
                "No se pudo iniciar sesión.";
            setError(msg);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className={authStyles.page}>
            <div className={authStyles.shell}>
                <aside className={authStyles.brandBlock}>
                    <h2 className={authStyles.brandTitle}>MINIMAL.</h2>
                    <p className={authStyles.brandSubtitle}>
                        Inicia sesión para guardar tu carrito, registrar envío y
                        completar el pago con Stripe.
                    </p>
                </aside>

                <div className={authStyles.panel}>
                    <div className={authStyles.panelInner}>
                        <div className={authStyles.header}>
                            <h1 className={authStyles.title}>Iniciar sesión</h1>
                            <p className={authStyles.subtitle}>
                                Accede para comprar rápido y revisar tus
                                órdenes.
                            </p>
                        </div>

                        {error ? (
                            <div className={authStyles.error} role="alert">
                                {error}
                            </div>
                        ) : null}

                        {okMessage ? (
                            <div className={authStyles.notice} role="status">
                                {okMessage}
                            </div>
                        ) : null}

                        <form className={authStyles.form} onSubmit={onSubmit}>
                            <div className={authStyles.row}>
                                <TextField
                                    label="Correo"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="correo@dominio.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    disabled={submitting}
                                    required
                                />

                                <TextField
                                    label="Contraseña"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    disabled={submitting}
                                    required
                                />
                            </div>

                            <div className={authStyles.actions}>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    fullWidth
                                    disabled={submitting}
                                >
                                    {submitting ? "Ingresando..." : "Ingresar"}
                                </Button>

                                <div className={authStyles.helperRow}>
                                    <span className={authStyles.muted}>
                                        ¿No tienes cuenta?
                                    </span>
                                    <Link
                                        className={authStyles.link}
                                        to="/register"
                                        state={{ from: redirectTo }}
                                    >
                                        Crear cuenta
                                    </Link>
                                </div>

                                <div className={authStyles.helperRow}>
                                    <Link className={authStyles.link} to="/">
                                        Ver productos
                                    </Link>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
