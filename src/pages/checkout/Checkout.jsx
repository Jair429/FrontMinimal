import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";
import {
    Elements,
    PaymentElement,
    useElements,
    useStripe,
} from "@stripe/react-stripe-js";

import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";
import { checkout as checkoutApi } from "../../api/orders";
import { useAuthStore } from "../../stores/authStore";
import { useCartStore } from "../../stores/cartStore";

/**
 * Checkout flow (backend-driven, Stripe PaymentIntent):
 * 1) Ensure user logged in (JWT)
 * 2) Load cart from backend: GET /api/cart
 * 3) Ensure shipping exists (PUT /api/cart/shipping) OR send shipping in checkout body
 * 4) POST /api/orders/checkout -> { clientSecret, orderId, purchaseCode, currency, amount }
 * 5) Stripe Elements confirm payment using clientSecret
 * 6) Webhook marks order paid/failed and clears cart server-side
 *
 * Env required:
 * - VITE_STRIPE_PUBLISHABLE_KEY
 * - VITE_API_BASE_URL (already in your http client)
 */

const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

function formatMoney(value, currency = "PEN") {
    const n = typeof value === "number" ? value : Number(value ?? 0);
    return new Intl.NumberFormat("es-PE", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(Number.isFinite(n) ? n : 0);
}

function normalizeShipping(shipping) {
    return {
        provincia: shipping?.provincia ?? "",
        distrito: shipping?.distrito ?? "",
        direccion: shipping?.direccion ?? "",
    };
}

function isShippingValid(s) {
    return (
        Boolean(String(s?.provincia || "").trim()) &&
        Boolean(String(s?.distrito || "").trim()) &&
        Boolean(String(s?.direccion || "").trim())
    );
}

function OrderSummary({ cart }) {
    const items = cart?.items ?? [];
    const total = cart?.total ?? 0;

    return (
        <section className="card" style={{ padding: 18 }}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                }}
            >
                <h2
                    style={{
                        margin: 0,
                        fontSize: 14,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                    }}
                >
                    Resumen
                </h2>
                <span className="muted" style={{ fontSize: 13 }}>
                    {items.reduce(
                        (acc, it) => acc + Number(it.quantity ?? 0),
                        0,
                    )}{" "}
                    items
                </span>
            </div>

            <hr className="hr" style={{ margin: "14px 0" }} />

            {items.length === 0 ? (
                <div className="muted">Tu carrito está vacío.</div>
            ) : (
                <div style={{ display: "grid", gap: 10 }}>
                    {items.map((it, idx) => {
                        const name =
                            it?.product?.name ??
                            it?.name ??
                            it?.product?.title ??
                            `Producto ${idx + 1}`;
                        const qty = Number(it?.quantity ?? 0);
                        const unit = Number(
                            it?.price ?? it?.product?.price ?? 0,
                        );
                        const lineTotal = unit * qty;

                        return (
                            <div
                                key={it.productId || idx}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr auto",
                                    gap: 10,
                                    alignItems: "baseline",
                                }}
                            >
                                <div>
                                    <div
                                        style={{
                                            fontWeight: 600,
                                            fontSize: 14,
                                        }}
                                    >
                                        {name}
                                    </div>
                                    <div
                                        className="muted"
                                        style={{ fontSize: 12 }}
                                    >
                                        {qty} × {formatMoney(unit, "PEN")}
                                    </div>
                                </div>

                                <div style={{ fontWeight: 600, fontSize: 14 }}>
                                    {formatMoney(lineTotal, "PEN")}
                                </div>
                            </div>
                        );
                    })}

                    <hr className="hr" style={{ margin: "10px 0" }} />

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 12,
                            alignItems: "baseline",
                        }}
                    >
                        <div
                            className="muted"
                            style={{
                                fontSize: 12,
                                letterSpacing: "0.08em",
                                textTransform: "uppercase",
                            }}
                        >
                            Total
                        </div>
                        <div style={{ fontSize: 18, fontWeight: 700 }}>
                            {formatMoney(total, "PEN")}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}

function CheckoutForm({ clientSecret, orderMeta, onPaid, onError }) {
    const stripe = useStripe();
    const elements = useElements();

    const [processing, setProcessing] = useState(false);
    const [message, setMessage] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setMessage("");

        if (!stripe || !elements) return;

        setProcessing(true);
        try {
            // Recommended for PaymentElement:
            // confirmPayment will handle required actions (3DS) automatically.
            // return_url is required for some payment methods; for card it often stays inline.
            const returnUrl = `${window.location.origin}/orders`;

            const { error, paymentIntent } = await stripe.confirmPayment({
                elements,
                confirmParams: {
                    return_url: returnUrl,
                },
                redirect: "if_required",
            });

            if (error) {
                const msg =
                    error.message ||
                    "No se pudo confirmar el pago. Intenta nuevamente.";
                setMessage(msg);
                if (typeof onError === "function") onError(error);
                return;
            }

            // paymentIntent may be undefined if redirect happened, but redirect: if_required prevents that for cards.
            if (paymentIntent?.status === "succeeded") {
                if (typeof onPaid === "function") onPaid(paymentIntent);
                return;
            }

            // Other possible statuses: processing, requires_payment_method, requires_action, etc.
            setMessage(
                `Estado del pago: ${paymentIntent?.status || "desconocido"}.`,
            );
        } catch (err) {
            setMessage(err?.message || "Ocurrió un error procesando el pago.");
            if (typeof onError === "function") onError(err);
        } finally {
            setProcessing(false);
        }
    }

    return (
        <section className="card" style={{ padding: 18 }}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    alignItems: "baseline",
                }}
            >
                <h2
                    style={{
                        margin: 0,
                        fontSize: 14,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                    }}
                >
                    Pago
                </h2>
                <span className="badge" title="Orden creada en backend">
                    Orden:{" "}
                    {orderMeta?.purchaseCode || orderMeta?.orderId || "-"}
                </span>
            </div>

            <div className="muted" style={{ marginTop: 8, fontSize: 13 }}>
                Completa tus datos de pago. Stripe protegerá tu información.
            </div>

            <hr className="hr" style={{ margin: "14px 0" }} />

            <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
                <div
                    style={{
                        padding: 12,
                        border: "1px solid var(--border)",
                        borderRadius: 14,
                        background: "rgba(0,0,0,0.01)",
                    }}
                >
                    <PaymentElement />
                </div>

                {message ? (
                    <div
                        style={{
                            padding: "10px 12px",
                            borderRadius: 12,
                            background: "rgba(220, 38, 38, 0.08)",
                            border: "1px solid rgba(220, 38, 38, 0.22)",
                            color: "rgba(185, 28, 28, 0.92)",
                            fontSize: 13,
                        }}
                        role="alert"
                    >
                        {message}
                    </div>
                ) : null}

                <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    disabled={
                        !stripe || !elements || processing || !clientSecret
                    }
                >
                    {processing ? "Procesando…" : "Pagar ahora"}
                </Button>

                <div
                    className="muted"
                    style={{ fontSize: 12, lineHeight: 1.5 }}
                >
                    Al confirmar, crearás el pago con Stripe. Tu orden se
                    marcará como <b>pagada</b> cuando Stripe confirme (webhook)
                    y se actualizará tu historial.
                </div>
            </form>
        </section>
    );
}

export default function Checkout() {
    const navigate = useNavigate();

    const token = useAuthStore((s) => s.token);
    const cart = useCartStore((s) => s.cart);
    const cartLoading = useCartStore((s) => s.loading);
    const cartError = useCartStore((s) => s.error);
    const fetchCart = useCartStore((s) => s.fetchCart);
    const setShipping = useCartStore((s) => s.setShipping);

    const [shipping, setShippingState] = useState(() =>
        normalizeShipping(cart?.shipping),
    );

    const [creatingIntent, setCreatingIntent] = useState(false);
    const [clientSecret, setClientSecret] = useState("");
    const [orderMeta, setOrderMeta] = useState(null);
    const [pageError, setPageError] = useState("");

    // Stripe instance memo
    const stripePromise = useMemo(() => {
        if (!STRIPE_PUBLISHABLE_KEY) return null;
        return loadStripe(STRIPE_PUBLISHABLE_KEY);
    }, []);

    // Keep local shipping in sync when cart loads/changes
    useEffect(() => {
        setShippingState(normalizeShipping(cart?.shipping));
    }, [cart?.shipping]);

    // Load cart on enter
    useEffect(() => {
        let alive = true;

        async function run() {
            if (!token) return;
            try {
                await fetchCart();
            } catch (e) {
                if (!alive) return;
                setPageError(
                    e?.response?.data?.message ||
                        e?.message ||
                        "No se pudo cargar el carrito.",
                );
            }
        }

        run();
        return () => {
            alive = false;
        };
    }, [token, fetchCart]);

    // Guard: require login
    useEffect(() => {
        if (!token)
            navigate("/login", { replace: true, state: { from: "/checkout" } });
    }, [token, navigate]);

    const itemsCount = (cart?.items || []).reduce(
        (acc, it) => acc + Number(it.quantity ?? 0),
        0,
    );

    const total = cart?.total ?? 0;

    const canCreateIntent =
        Boolean(token) &&
        itemsCount > 0 &&
        isShippingValid(shipping) &&
        Boolean(stripePromise) &&
        Boolean(STRIPE_PUBLISHABLE_KEY);

    async function handleSaveShipping() {
        setPageError("");
        try {
            await setShipping({
                provincia: shipping.provincia,
                distrito: shipping.distrito,
                direccion: shipping.direccion,
            });
            await fetchCart();
        } catch (e) {
            setPageError(
                e?.response?.data?.message ||
                    e?.message ||
                    "No se pudo guardar el envío.",
            );
        }
    }

    async function handleCreatePaymentIntent() {
        setPageError("");
        setCreatingIntent(true);

        try {
            // Ensure shipping is persisted in cart too (recommended)
            await setShipping({
                provincia: shipping.provincia,
                distrito: shipping.distrito,
                direccion: shipping.direccion,
            });

            const data = await checkoutApi({
                shipping: {
                    provincia: shipping.provincia,
                    distrito: shipping.distrito,
                    direccion: shipping.direccion,
                },
            });

            // Expected: { clientSecret, orderId, purchaseCode, currency: "pen", amount }
            const cs = data?.clientSecret;
            if (!cs) throw new Error("El backend no devolvió clientSecret.");

            setClientSecret(cs);
            setOrderMeta({
                orderId: data?.orderId,
                purchaseCode: data?.purchaseCode,
                currency: data?.currency,
                amount: data?.amount,
            });
        } catch (e) {
            setPageError(
                e?.response?.data?.message ||
                    e?.message ||
                    "No se pudo iniciar el pago.",
            );
        } finally {
            setCreatingIntent(false);
        }
    }

    function handlePaid() {
        // After successful confirmation on client, webhook will update order status and clear cart.
        // We send user to orders; they can refresh if needed.
        navigate("/orders", { replace: true });
    }

    const stripeElementsOptions = useMemo(() => {
        if (!clientSecret) return null;
        return {
            clientSecret,
            appearance: {
                theme: "stripe",
                variables: {
                    fontFamily:
                        "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, Noto Sans, Liberation Sans, sans-serif",
                    colorText: "#111111",
                    colorBackground: "#ffffff",
                    colorPrimary: "#111111",
                    borderRadius: "10px",
                },
                rules: {
                    ".Input": {
                        border: "1px solid rgba(17, 17, 17, 0.12)",
                    },
                    ".Input:focus": {
                        boxShadow: "0 0 0 4px rgba(17, 17, 17, 0.10)",
                        borderColor: "rgba(17, 17, 17, 0.35)",
                    },
                    ".Label": {
                        color: "rgba(17, 17, 17, 0.65)",
                    },
                },
            },
        };
    }, [clientSecret]);

    // Basic page layout (inline styles to keep this file self-contained).
    // If you prefer, move to Checkout.module.css and import it.
    return (
        <div
            style={{
                maxWidth: 1200,
                margin: "0 auto",
                padding: "24px 20px 64px",
            }}
        >
            <div
                style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    gap: 12,
                    marginBottom: 14,
                }}
            >
                <h1
                    style={{
                        margin: 0,
                        fontSize: 18,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                    }}
                >
                    Checkout
                </h1>
                <Link to="/cart" className="muted">
                    Volver al carrito
                </Link>
            </div>

            {!STRIPE_PUBLISHABLE_KEY ? (
                <div
                    style={{
                        padding: 14,
                        borderRadius: 14,
                        border: "1px solid rgba(220, 38, 38, 0.22)",
                        background: "rgba(220, 38, 38, 0.08)",
                        color: "rgba(185, 28, 28, 0.92)",
                        marginBottom: 16,
                        fontSize: 13,
                    }}
                >
                    Falta configurar <code>VITE_STRIPE_PUBLISHABLE_KEY</code> en
                    tu <code>.env</code>.
                </div>
            ) : null}

            {pageError ? (
                <div
                    style={{
                        padding: 14,
                        borderRadius: 14,
                        border: "1px solid rgba(220, 38, 38, 0.22)",
                        background: "rgba(220, 38, 38, 0.08)",
                        color: "rgba(185, 28, 28, 0.92)",
                        marginBottom: 16,
                        fontSize: 13,
                    }}
                    role="alert"
                >
                    {pageError}
                </div>
            ) : null}

            {cartError ? (
                <div
                    style={{
                        padding: 14,
                        borderRadius: 14,
                        border: "1px solid rgba(220, 38, 38, 0.22)",
                        background: "rgba(220, 38, 38, 0.08)",
                        color: "rgba(185, 28, 28, 0.92)",
                        marginBottom: 16,
                        fontSize: 13,
                    }}
                    role="alert"
                >
                    {cartError?.normalizedMessage ||
                        cartError?.message ||
                        "Error con el carrito."}
                </div>
            ) : null}

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 420px",
                    gap: 18,
                    alignItems: "start",
                }}
            >
                <div style={{ display: "grid", gap: 18 }}>
                    <section className="card" style={{ padding: 18 }}>
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: 12,
                                alignItems: "baseline",
                            }}
                        >
                            <h2
                                style={{
                                    margin: 0,
                                    fontSize: 14,
                                    letterSpacing: "0.08em",
                                    textTransform: "uppercase",
                                }}
                            >
                                Envío
                            </h2>
                            <span className="muted" style={{ fontSize: 13 }}>
                                {isShippingValid(shipping)
                                    ? "Completo"
                                    : "Pendiente"}
                            </span>
                        </div>

                        <div
                            className="muted"
                            style={{ marginTop: 8, fontSize: 13 }}
                        >
                            Estos datos se guardan en tu carrito (backend) y se
                            usan para crear la orden.
                        </div>

                        <hr className="hr" style={{ margin: "14px 0" }} />

                        <div style={{ display: "grid", gap: 12 }}>
                            <TextField
                                label="Provincia"
                                placeholder="Ej. Lima"
                                value={shipping.provincia}
                                onChange={(e) =>
                                    setShippingState((s) => ({
                                        ...s,
                                        provincia: e.target.value,
                                    }))
                                }
                                required
                            />
                            <TextField
                                label="Distrito"
                                placeholder="Ej. Miraflores"
                                value={shipping.distrito}
                                onChange={(e) =>
                                    setShippingState((s) => ({
                                        ...s,
                                        distrito: e.target.value,
                                    }))
                                }
                                required
                            />
                            <TextField
                                label="Dirección"
                                placeholder="Ej. Av. X 123"
                                value={shipping.direccion}
                                onChange={(e) =>
                                    setShippingState((s) => ({
                                        ...s,
                                        direccion: e.target.value,
                                    }))
                                }
                                required
                                as="textarea"
                                rows={3}
                            />

                            <div style={{ display: "flex", gap: 10 }}>
                                <Button
                                    variant="ghost"
                                    onClick={handleSaveShipping}
                                    disabled={
                                        cartLoading ||
                                        !isShippingValid(shipping)
                                    }
                                >
                                    Guardar envío
                                </Button>

                                {!clientSecret ? (
                                    <Button
                                        variant="primary"
                                        onClick={handleCreatePaymentIntent}
                                        disabled={
                                            !canCreateIntent ||
                                            creatingIntent ||
                                            cartLoading
                                        }
                                    >
                                        {creatingIntent
                                            ? "Iniciando pago…"
                                            : "Continuar a pago"}
                                    </Button>
                                ) : (
                                    <Button
                                        variant="ghost"
                                        onClick={() => {
                                            // allow restarting checkout if needed
                                            setClientSecret("");
                                            setOrderMeta(null);
                                        }}
                                        disabled={creatingIntent}
                                    >
                                        Cambiar método / reiniciar
                                    </Button>
                                )}
                            </div>

                            <div
                                className="muted"
                                style={{ fontSize: 12, lineHeight: 1.5 }}
                            >
                                Para pruebas con Stripe, usa una tarjeta de test
                                como <code>4242 4242 4242 4242</code>, fecha
                                futura, CVC cualquiera.
                            </div>
                        </div>
                    </section>

                    {clientSecret && stripePromise && stripeElementsOptions ? (
                        <Elements
                            stripe={stripePromise}
                            options={stripeElementsOptions}
                        >
                            <CheckoutForm
                                clientSecret={clientSecret}
                                orderMeta={orderMeta}
                                onPaid={handlePaid}
                                onError={() => {
                                    // Keep UI simple; details already displayed in the form message.
                                }}
                            />
                        </Elements>
                    ) : (
                        <section className="card" style={{ padding: 18 }}>
                            <h2
                                style={{
                                    margin: 0,
                                    fontSize: 14,
                                    letterSpacing: "0.08em",
                                    textTransform: "uppercase",
                                }}
                            >
                                Pago
                            </h2>
                            <div
                                className="muted"
                                style={{ marginTop: 10, fontSize: 13 }}
                            >
                                Primero completa el envío y crea la orden para
                                mostrar Stripe Elements.
                            </div>
                        </section>
                    )}
                </div>

                <div style={{ position: "sticky", top: 18 }}>
                    <OrderSummary cart={cart} />

                    <div style={{ marginTop: 12 }} />

                    <section className="card" style={{ padding: 18 }}>
                        <div style={{ display: "grid", gap: 8 }}>
                            <div
                                className="muted"
                                style={{
                                    fontSize: 12,
                                    letterSpacing: "0.08em",
                                    textTransform: "uppercase",
                                }}
                            >
                                Información
                            </div>
                            <div
                                className="muted"
                                style={{ fontSize: 13, lineHeight: 1.5 }}
                            >
                                Total actual del carrito:{" "}
                                <b>{formatMoney(total, "PEN")}</b>.
                                <br />
                                La orden se crea como <b>pendiente</b> y se
                                marca como <b>pagada</b> cuando Stripe confirma
                                (webhook).
                            </div>
                            <div
                                style={{
                                    display: "flex",
                                    gap: 10,
                                    flexWrap: "wrap",
                                }}
                            >
                                <Link to="/" className="badge">
                                    Seguir comprando
                                </Link>
                                <Link to="/orders" className="badge">
                                    Mis compras
                                </Link>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            <style>{`
        @media (max-width: 980px) {
          .checkout-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
        </div>
    );
}
