import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuthStore } from "../../stores/authStore";
import { useCartStore } from "../../stores/cartStore";

import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";

function formatMoneyPEN(value) {
    const n = typeof value === "number" ? value : Number(value ?? 0);
    return new Intl.NumberFormat("es-PE", {
        style: "currency",
        currency: "PEN",
        maximumFractionDigits: 2,
    }).format(Number.isFinite(n) ? n : 0);
}

function getProductId(item) {
    return (
        item?.productId ||
        item?.product?._id ||
        item?.product?.id ||
        item?._id ||
        item?.id ||
        ""
    );
}

function getProductName(item) {
    return item?.product?.name || item?.name || "Producto";
}

function getProductPrice(item) {
    const p = item?.product?.price ?? item?.price;
    const n = typeof p === "number" ? p : Number(p ?? 0);
    return Number.isFinite(n) ? n : 0;
}

function getProductImage(item) {
    const p = item?.product || {};
    return (
        (Array.isArray(p.images) && p.images[0]) ||
        p.imageUrl ||
        p.image ||
        item?.image ||
        null
    );
}

export default function Cart() {
    const navigate = useNavigate();

    const token = useAuthStore((s) => s.token);

    const cart = useCartStore((s) => s.cart);
    const loading = useCartStore((s) => s.loading);
    const error = useCartStore((s) => s.error);

    const fetchCart = useCartStore((s) => s.fetchCart);
    const updateItemQuantity = useCartStore((s) => s.updateItemQuantity);
    const removeItem = useCartStore((s) => s.removeItem);
    const clearCart = useCartStore((s) => s.clearCart);
    const setShipping = useCartStore((s) => s.setShipping);

    const [qtyDraft, setQtyDraft] = useState({}); // productId -> string/number
    const [shippingDraft, setShippingDraft] = useState(() => ({
        provincia: "",
        distrito: "",
        direccion: "",
    }));

    const [actionError, setActionError] = useState("");
    const [savingShipping, setSavingShipping] = useState(false);

    // Hydrate cart on mount
    useEffect(() => {
        let alive = true;

        async function run() {
            if (!token) return;
            try {
                await fetchCart();
            } catch (e) {
                if (!alive) return;
                // error already stored in store; keep a friendly message here too
                setActionError(
                    e?.normalizedMessage ||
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

    // Keep shipping draft in sync once cart loads
    useEffect(() => {
        const s = cart?.shipping;
        if (!s) return;
        setShippingDraft({
            provincia: s.provincia ?? "",
            distrito: s.distrito ?? "",
            direccion: s.direccion ?? "",
        });
    }, [cart?.shipping]);

    const items = cart?.items ?? [];

    const computed = useMemo(() => {
        const subtotal = items.reduce(
            (acc, it) => acc + getProductPrice(it) * Number(it.quantity ?? 0),
            0,
        );
        const count = items.reduce(
            (acc, it) => acc + Number(it.quantity ?? 0),
            0,
        );
        const serverTotal = typeof cart?.total === "number" ? cart.total : null;

        return {
            count,
            subtotal,
            total: serverTotal ?? subtotal,
        };
    }, [items, cart?.total]);

    const hasItems = items.length > 0;

    async function handleUpdateQuantity(productId) {
        setActionError("");
        const raw = qtyDraft[productId];
        const nextQty = Math.max(1, Math.min(Number(raw ?? 1) || 1, 99));

        try {
            await updateItemQuantity({ productId, quantity: nextQty });
            // After updating, refresh draft value from store
            setQtyDraft((s) => ({ ...s, [productId]: String(nextQty) }));
        } catch (e) {
            setActionError(
                e?.response?.data?.message ||
                    e?.normalizedMessage ||
                    e?.message ||
                    "No se pudo actualizar la cantidad.",
            );
        }
    }

    async function handleRemove(productId) {
        setActionError("");
        try {
            await removeItem(productId);
            setQtyDraft((s) => {
                const next = { ...s };
                delete next[productId];
                return next;
            });
        } catch (e) {
            setActionError(
                e?.response?.data?.message ||
                    e?.normalizedMessage ||
                    e?.message ||
                    "No se pudo eliminar el producto del carrito.",
            );
        }
    }

    async function handleClear() {
        setActionError("");
        try {
            await clearCart();
            setQtyDraft({});
        } catch (e) {
            setActionError(
                e?.response?.data?.message ||
                    e?.normalizedMessage ||
                    e?.message ||
                    "No se pudo vaciar el carrito.",
            );
        }
    }

    async function handleSaveShipping() {
        setActionError("");
        setSavingShipping(true);

        try {
            await setShipping({
                provincia: shippingDraft.provincia?.trim(),
                distrito: shippingDraft.distrito?.trim(),
                direccion: shippingDraft.direccion?.trim(),
            });
        } catch (e) {
            setActionError(
                e?.response?.data?.message ||
                    e?.normalizedMessage ||
                    e?.message ||
                    "No se pudo guardar el envío.",
            );
        } finally {
            setSavingShipping(false);
        }
    }

    function handleGoCheckout() {
        // Checkout needs shipping (recommended) and items
        if (!token) {
            navigate("/login", { state: { from: "/cart" } });
            return;
        }
        navigate("/checkout");
    }

    if (!token) {
        return (
            <div
                style={{
                    maxWidth: 1100,
                    margin: "0 auto",
                    padding: "28px 20px 64px",
                }}
            >
                <h1
                    style={{
                        margin: 0,
                        fontSize: 18,
                        letterSpacing: "0.02em",
                        textTransform: "uppercase",
                    }}
                >
                    Carrito
                </h1>

                <div
                    style={{
                        marginTop: 16,
                        border: "1px solid rgba(17,17,17,0.12)",
                        borderRadius: 16,
                        padding: 18,
                    }}
                >
                    <p style={{ margin: 0, color: "rgba(0,0,0,0.65)" }}>
                        Tu carrito es persistente en el backend, por eso
                        necesitas iniciar sesión para verlo.
                    </p>
                    <div
                        style={{
                            marginTop: 14,
                            display: "flex",
                            gap: 10,
                            flexWrap: "wrap",
                        }}
                    >
                        <Button as={Link} to="/login" variant="primary">
                            Iniciar sesión
                        </Button>
                        <Button as={Link} to="/register" variant="ghost">
                            Crear cuenta
                        </Button>
                        <Button as={Link} to="/" variant="ghost">
                            Ver productos
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            style={{
                maxWidth: 1100,
                margin: "0 auto",
                padding: "28px 20px 64px",
            }}
        >
            <div
                style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    gap: 12,
                }}
            >
                <h1
                    style={{
                        margin: 0,
                        fontSize: 18,
                        letterSpacing: "0.02em",
                        textTransform: "uppercase",
                    }}
                >
                    Carrito
                </h1>
                <div style={{ fontSize: 12, color: "rgba(0,0,0,0.6)" }}>
                    {computed.count} items · Total{" "}
                    {formatMoneyPEN(computed.total)}
                </div>
            </div>

            {(actionError || error) && (
                <div
                    style={{
                        marginTop: 14,
                        padding: "10px 12px",
                        borderRadius: 12,
                        background: "rgba(220,38,38,0.08)",
                        border: "1px solid rgba(220,38,38,0.22)",
                        color: "rgba(185,28,28,0.92)",
                        fontSize: 13,
                    }}
                >
                    {actionError ||
                        error?.normalizedMessage ||
                        error?.message ||
                        "Ocurrió un error."}
                </div>
            )}

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "1.3fr 0.7fr",
                    gap: 18,
                    marginTop: 18,
                }}
            >
                {/* Items */}
                <section
                    style={{
                        border: "1px solid rgba(17,17,17,0.12)",
                        borderRadius: 16,
                        background: "#fff",
                    }}
                >
                    <div
                        style={{
                            padding: 16,
                            borderBottom: "1px solid rgba(17,17,17,0.08)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                        }}
                    >
                        <div style={{ fontWeight: 600 }}>Productos</div>
                        {hasItems && (
                            <Button
                                onClick={handleClear}
                                variant="ghost"
                                disabled={loading}
                            >
                                Vaciar carrito
                            </Button>
                        )}
                    </div>

                    {!hasItems && (
                        <div style={{ padding: 16, color: "rgba(0,0,0,0.65)" }}>
                            Tu carrito está vacío.{" "}
                            <Link
                                to="/"
                                style={{
                                    textDecoration: "underline",
                                    textUnderlineOffset: 3,
                                }}
                            >
                                Volver al catálogo
                            </Link>
                            .
                        </div>
                    )}

                    {hasItems && (
                        <ul
                            style={{ listStyle: "none", padding: 0, margin: 0 }}
                        >
                            {items.map((it) => {
                                const productId = getProductId(it);
                                const name = getProductName(it);
                                const unit = getProductPrice(it);
                                const qty = Number(it.quantity ?? 0);
                                const line = unit * qty;
                                const img = getProductImage(it);

                                const draftVal = qtyDraft[productId];
                                const shownQty =
                                    draftVal !== undefined
                                        ? draftVal
                                        : String(qty);

                                return (
                                    <li
                                        key={productId}
                                        style={{
                                            padding: 16,
                                            borderTop:
                                                "1px solid rgba(17,17,17,0.08)",
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "grid",
                                                gridTemplateColumns: "92px 1fr",
                                                gap: 14,
                                            }}
                                        >
                                            <div
                                                style={{
                                                    width: 92,
                                                    height: 120,
                                                    borderRadius: 14,
                                                    overflow: "hidden",
                                                    border: "1px solid rgba(17,17,17,0.10)",
                                                    background:
                                                        "rgba(0,0,0,0.04)",
                                                }}
                                            >
                                                {img ? (
                                                    <img
                                                        src={img}
                                                        alt={name}
                                                        style={{
                                                            width: "100%",
                                                            height: "100%",
                                                            objectFit: "cover",
                                                        }}
                                                        loading="lazy"
                                                    />
                                                ) : null}
                                            </div>

                                            <div
                                                style={{
                                                    display: "grid",
                                                    gap: 10,
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        justifyContent:
                                                            "space-between",
                                                        gap: 10,
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            display: "grid",
                                                            gap: 4,
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                fontWeight: 600,
                                                            }}
                                                        >
                                                            {name}
                                                        </div>
                                                        <div
                                                            style={{
                                                                fontSize: 12,
                                                                color: "rgba(0,0,0,0.6)",
                                                            }}
                                                        >
                                                            Unitario:{" "}
                                                            {formatMoneyPEN(
                                                                unit,
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div
                                                        style={{
                                                            textAlign: "right",
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                fontWeight: 700,
                                                            }}
                                                        >
                                                            {formatMoneyPEN(
                                                                line,
                                                            )}
                                                        </div>
                                                        <div
                                                            style={{
                                                                fontSize: 12,
                                                                color: "rgba(0,0,0,0.6)",
                                                            }}
                                                        >
                                                            Subtotal
                                                        </div>
                                                    </div>
                                                </div>

                                                <div
                                                    style={{
                                                        display: "grid",
                                                        gridTemplateColumns:
                                                            "1fr auto",
                                                        gap: 10,
                                                        alignItems: "end",
                                                    }}
                                                >
                                                    <TextField
                                                        label="Cantidad"
                                                        inputMode="numeric"
                                                        value={shownQty}
                                                        onChange={(e) =>
                                                            setQtyDraft(
                                                                (s) => ({
                                                                    ...s,
                                                                    [productId]:
                                                                        e.target
                                                                            .value,
                                                                }),
                                                            )
                                                        }
                                                        hint="Actualiza y validamos stock en backend"
                                                    />

                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            gap: 10,
                                                            justifyContent:
                                                                "flex-end",
                                                            flexWrap: "wrap",
                                                        }}
                                                    >
                                                        <Button
                                                            onClick={() =>
                                                                handleUpdateQuantity(
                                                                    productId,
                                                                )
                                                            }
                                                            variant="primary"
                                                            disabled={loading}
                                                        >
                                                            Actualizar
                                                        </Button>

                                                        <Button
                                                            onClick={() =>
                                                                handleRemove(
                                                                    productId,
                                                                )
                                                            }
                                                            variant="ghost"
                                                            disabled={loading}
                                                        >
                                                            Eliminar
                                                        </Button>
                                                    </div>
                                                </div>

                                                <div
                                                    style={{
                                                        fontSize: 12,
                                                        color: "rgba(0,0,0,0.6)",
                                                    }}
                                                >
                                                    ID: <code>{productId}</code>
                                                </div>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                {/* Summary + Shipping */}
                <aside style={{ display: "grid", gap: 14 }}>
                    <section
                        style={{
                            border: "1px solid rgba(17,17,17,0.12)",
                            borderRadius: 16,
                            background: "#fff",
                        }}
                    >
                        <div
                            style={{
                                padding: 16,
                                borderBottom: "1px solid rgba(17,17,17,0.08)",
                            }}
                        >
                            <div style={{ fontWeight: 600 }}>Resumen</div>
                        </div>

                        <div style={{ padding: 16, display: "grid", gap: 10 }}>
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    gap: 10,
                                    fontSize: 14,
                                }}
                            >
                                <span style={{ color: "rgba(0,0,0,0.65)" }}>
                                    Items
                                </span>
                                <span style={{ fontWeight: 600 }}>
                                    {computed.count}
                                </span>
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    gap: 10,
                                    fontSize: 14,
                                }}
                            >
                                <span style={{ color: "rgba(0,0,0,0.65)" }}>
                                    Subtotal
                                </span>
                                <span style={{ fontWeight: 600 }}>
                                    {formatMoneyPEN(computed.subtotal)}
                                </span>
                            </div>

                            <div
                                style={{
                                    height: 1,
                                    background: "rgba(17,17,17,0.12)",
                                    margin: "6px 0",
                                }}
                            />

                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    gap: 10,
                                    fontSize: 14,
                                }}
                            >
                                <span style={{ color: "rgba(0,0,0,0.65)" }}>
                                    Total
                                </span>
                                <span style={{ fontWeight: 800 }}>
                                    {formatMoneyPEN(computed.total)}
                                </span>
                            </div>

                            <Button
                                onClick={handleGoCheckout}
                                variant="primary"
                                fullWidth
                                disabled={!hasItems || loading}
                            >
                                Ir a pagar
                            </Button>

                            <Button as={Link} to="/" variant="ghost" fullWidth>
                                Seguir comprando
                            </Button>
                        </div>
                    </section>

                    <section
                        style={{
                            border: "1px solid rgba(17,17,17,0.12)",
                            borderRadius: 16,
                            background: "#fff",
                        }}
                    >
                        <div
                            style={{
                                padding: 16,
                                borderBottom: "1px solid rgba(17,17,17,0.08)",
                            }}
                        >
                            <div style={{ fontWeight: 600 }}>Envío</div>
                        </div>

                        <div style={{ padding: 16, display: "grid", gap: 12 }}>
                            <TextField
                                label="Provincia"
                                value={shippingDraft.provincia}
                                onChange={(e) =>
                                    setShippingDraft((s) => ({
                                        ...s,
                                        provincia: e.target.value,
                                    }))
                                }
                                placeholder="Ej. Lima"
                            />

                            <TextField
                                label="Distrito"
                                value={shippingDraft.distrito}
                                onChange={(e) =>
                                    setShippingDraft((s) => ({
                                        ...s,
                                        distrito: e.target.value,
                                    }))
                                }
                                placeholder="Ej. Miraflores"
                            />

                            <TextField
                                label="Dirección"
                                as="textarea"
                                rows={3}
                                value={shippingDraft.direccion}
                                onChange={(e) =>
                                    setShippingDraft((s) => ({
                                        ...s,
                                        direccion: e.target.value,
                                    }))
                                }
                                placeholder="Av. X 123"
                            />

                            <Button
                                onClick={handleSaveShipping}
                                variant="primary"
                                fullWidth
                                disabled={savingShipping || loading}
                            >
                                {savingShipping
                                    ? "Guardando..."
                                    : "Guardar envío"}
                            </Button>
                        </div>
                    </section>
                </aside>
            </div>

            <div
                style={{
                    marginTop: 18,
                    fontSize: 12,
                    color: "rgba(0,0,0,0.6)",
                }}
            >
                {loading ? "Sincronizando con backend…" : null}
            </div>

            <style>{`
        @media (max-width: 980px) {
          .cartShell {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
        </div>
    );
}
