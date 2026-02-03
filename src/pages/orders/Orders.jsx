import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getMyOrders } from "../../api/orders";
import styles from "./Orders.module.css";

function formatMoney(value, currency = "PEN") {
    const n = typeof value === "number" ? value : Number(value ?? 0);
    return new Intl.NumberFormat("es-PE", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(Number.isFinite(n) ? n : 0);
}

function formatDate(value) {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "-";
    return new Intl.DateTimeFormat("es-PE", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    }).format(d);
}

function getOrderId(order) {
    return order?._id ?? order?.id ?? order?.orderId ?? null;
}

function getOrderStatus(order) {
    // Tu backend puede usar "status" o "estado"
    return (
        order?.status ??
        order?.estado ??
        (order?.paid === true ? "pagado" : undefined) ??
        order?.paymentStatus ??
        undefined ??
        "pendiente"
    );
}

function normalizeOrdersResponse(data) {
    // Acepta: array directo o { orders: [...] } u otras variantes comunes
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.orders)) return data.orders;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.results)) return data.results;
    return [];
}

function normalizeItems(order) {
    const raw =
        order?.items ??
        order?.products ??
        order?.orderItems ??
        order?.lineItems ??
        [];
    if (!Array.isArray(raw)) return [];

    return raw.map((it) => {
        // Soporta items con producto poblado o solo ids
        const p =
            it.product ?? it.productId ?? it.productRef ?? it.item ?? null;
        const productId =
            typeof p === "string"
                ? p
                : p?._id || p?.id || it.productId?._id || it.productId || null;

        const name =
            it.name ??
            (typeof p === "object" ? (p?.name ?? p?.title) : undefined) ??
            "Producto";

        const price =
            it.price ?? (typeof p === "object" ? p?.price : undefined);
        const qty = Number(it.quantity ?? it.qty ?? 0);

        return {
            productId,
            name,
            price: typeof price === "number" ? price : Number(price ?? 0),
            quantity: Number.isFinite(qty) ? qty : 0,
            raw: it,
        };
    });
}

export default function Orders() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [orders, setOrders] = useState([]);
    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => {
        let alive = true;

        async function load() {
            setLoading(true);
            setError("");

            try {
                const data = await getMyOrders();
                if (!alive) return;

                const list = normalizeOrdersResponse(data);
                // Ordena de más nuevo a más viejo si hay createdAt
                const sorted = [...list].sort((a, b) => {
                    const da = new Date(a?.createdAt ?? a?.date ?? 0).getTime();
                    const db = new Date(b?.createdAt ?? b?.date ?? 0).getTime();
                    return db - da;
                });

                setOrders(sorted);
            } catch (e) {
                if (!alive) return;
                const msg =
                    e?.response?.data?.message ||
                    e?.normalizedMessage ||
                    e?.message ||
                    "No se pudo cargar tu historial de compras.";
                setError(msg);
            } finally {
                if (!alive) return;
                setLoading(false);
            }
        }

        load();
        return () => {
            alive = false;
        };
    }, []);

    const totalOrders = orders.length;

    const summary = useMemo(() => {
        const totalAmount = orders.reduce((acc, o) => {
            const amount = o?.amount ?? o?.total ?? o?.totalAmount ?? 0;
            const n = typeof amount === "number" ? amount : Number(amount ?? 0);
            return acc + (Number.isFinite(n) ? n : 0);
        }, 0);

        return { totalOrders, totalAmount };
    }, [orders, totalOrders]);

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.title}>Mis compras</h1>
                    <p className={styles.subtitle}>
                        Aquí verás tus órdenes y el detalle de productos
                        comprados.
                    </p>
                </div>

                <div className={styles.right}>
                    <span className={[styles.pill, styles.pillMuted].join(" ")}>
                        Órdenes: <strong>{summary.totalOrders}</strong>
                    </span>
                    <span className={styles.pill}>
                        Total:{" "}
                        <strong>
                            {formatMoney(summary.totalAmount, "PEN")}
                        </strong>
                    </span>
                    <ButtonLink to="/" className={styles.pill}>
                        Seguir comprando
                    </ButtonLink>
                </div>
            </header>

            {loading ? (
                <div className={styles.stateBox}>
                    <div className={styles.stateTitle}>Cargando historial…</div>
                    <div className={styles.stateText}>
                        Consultando <code>/api/orders/my-orders</code>
                    </div>
                </div>
            ) : error ? (
                <div className={styles.stateBox}>
                    <div className={styles.stateTitle}>No se pudo cargar</div>
                    <div className={styles.stateText}>{error}</div>
                </div>
            ) : totalOrders === 0 ? (
                <div className={styles.stateBox}>
                    <div className={styles.stateTitle}>
                        Aún no tienes compras.
                    </div>
                    <div className={styles.stateText}>
                        Ve al catálogo y agrega productos al carrito.
                    </div>
                </div>
            ) : (
                <div className={styles.grid}>
                    {orders.map((order) => {
                        const id = getOrderId(order) || crypto.randomUUID();
                        const status = String(
                            getOrderStatus(order),
                        ).toLowerCase();

                        const createdAt =
                            order?.createdAt ??
                            order?.date ??
                            order?.created ??
                            null;

                        const amount =
                            order?.amount ?? order?.total ?? order?.totalAmount;
                        const currency = (
                            order?.currency ?? "pen"
                        ).toUpperCase();

                        const purchaseCode =
                            order?.purchaseCode ??
                            order?.code ??
                            order?.purchase_code ??
                            null;

                        const items = normalizeItems(order);
                        const itemsCount = items.reduce(
                            (acc, it) => acc + Number(it.quantity ?? 0),
                            0,
                        );

                        const isExpanded = expandedId === id;

                        const statusLabel =
                            status === "pagado" ||
                            status === "paid" ||
                            status === "succeeded"
                                ? "Pagado"
                                : status === "fallido" ||
                                    status === "failed" ||
                                    status === "canceled" ||
                                    status === "cancelado"
                                  ? "Fallido"
                                  : "Pendiente";

                        const statusClass =
                            statusLabel === "Pagado"
                                ? styles.statusPaid
                                : statusLabel === "Fallido"
                                  ? styles.statusFailed
                                  : styles.statusPending;

                        return (
                            <article key={id} className={styles.card}>
                                <div className={styles.cardTop}>
                                    <div className={styles.cardMain}>
                                        <div className={styles.orderCode}>
                                            <span className={styles.code}>
                                                {purchaseCode ||
                                                    String(id).slice(-8)}
                                            </span>
                                            <span className={styles.date}>
                                                {formatDate(createdAt)}
                                            </span>
                                        </div>

                                        <div className={styles.metaRow}>
                                            <span
                                                className={[
                                                    styles.pill,
                                                    statusClass,
                                                ].join(" ")}
                                            >
                                                {statusLabel}
                                            </span>
                                            <span
                                                className={[
                                                    styles.pill,
                                                    styles.pillMuted,
                                                ].join(" ")}
                                            >
                                                Items:{" "}
                                                <strong>{itemsCount}</strong>
                                            </span>
                                            <span
                                                className={[
                                                    styles.pill,
                                                    styles.pillMuted,
                                                ].join(" ")}
                                            >
                                                Moneda:{" "}
                                                <strong>{currency}</strong>
                                            </span>
                                        </div>
                                    </div>

                                    <div
                                        style={{
                                            display: "grid",
                                            justifyItems: "end",
                                            gap: 10,
                                        }}
                                    >
                                        <div className={styles.amount}>
                                            {formatMoney(
                                                typeof amount === "number"
                                                    ? amount
                                                    : Number(amount ?? 0),
                                                currency === "PEN"
                                                    ? "PEN"
                                                    : currency,
                                            )}
                                        </div>

                                        <div className={styles.cardActions}>
                                            <button
                                                type="button"
                                                className={styles.toggleBtn}
                                                onClick={() =>
                                                    setExpandedId(
                                                        isExpanded ? null : id,
                                                    )
                                                }
                                                aria-expanded={isExpanded}
                                            >
                                                {isExpanded
                                                    ? "Ocultar detalle"
                                                    : "Ver detalle"}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {isExpanded ? (
                                    <>
                                        <div className={styles.rule} />

                                        <div className={styles.details}>
                                            {order?.shipping ? (
                                                <>
                                                    <h3
                                                        className={
                                                            styles.sectionTitle
                                                        }
                                                    >
                                                        Envío
                                                    </h3>
                                                    <div
                                                        className={
                                                            styles.shipping
                                                        }
                                                    >
                                                        <div
                                                            className={
                                                                styles.shippingItem
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    styles.shippingLabel
                                                                }
                                                            >
                                                                Provincia
                                                            </div>
                                                            <div
                                                                className={
                                                                    styles.shippingValue
                                                                }
                                                            >
                                                                {order.shipping
                                                                    ?.provincia ??
                                                                    "-"}
                                                            </div>
                                                        </div>
                                                        <div
                                                            className={
                                                                styles.shippingItem
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    styles.shippingLabel
                                                                }
                                                            >
                                                                Distrito
                                                            </div>
                                                            <div
                                                                className={
                                                                    styles.shippingValue
                                                                }
                                                            >
                                                                {order.shipping
                                                                    ?.distrito ??
                                                                    "-"}
                                                            </div>
                                                        </div>
                                                        <div
                                                            className={
                                                                styles.shippingItem
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    styles.shippingLabel
                                                                }
                                                            >
                                                                Dirección
                                                            </div>
                                                            <div
                                                                className={
                                                                    styles.shippingValue
                                                                }
                                                            >
                                                                {order.shipping
                                                                    ?.direccion ??
                                                                    "-"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </>
                                            ) : null}

                                            <h3 className={styles.sectionTitle}>
                                                Productos
                                            </h3>

                                            {items.length === 0 ? (
                                                <div
                                                    className={styles.stateText}
                                                >
                                                    No hay items visibles en
                                                    esta orden.
                                                </div>
                                            ) : (
                                                <div className={styles.items}>
                                                    {items.map((it, idx) => (
                                                        <div
                                                            key={`${it.productId || idx}`}
                                                            className={
                                                                styles.itemRow
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    styles.itemThumb
                                                                }
                                                            >
                                                                Img
                                                            </div>

                                                            <div
                                                                className={
                                                                    styles.itemMain
                                                                }
                                                            >
                                                                <div
                                                                    className={
                                                                        styles.itemName
                                                                    }
                                                                >
                                                                    {it.name}
                                                                </div>
                                                                <div
                                                                    className={
                                                                        styles.itemMeta
                                                                    }
                                                                >
                                                                    <span>
                                                                        Precio:{" "}
                                                                        <strong>
                                                                            {formatMoney(
                                                                                it.price,
                                                                                currency ===
                                                                                    "PEN"
                                                                                    ? "PEN"
                                                                                    : currency,
                                                                            )}
                                                                        </strong>
                                                                    </span>
                                                                    <span
                                                                        className={
                                                                            styles.dot
                                                                        }
                                                                        aria-hidden="true"
                                                                    />
                                                                    <span>
                                                                        Cantidad:{" "}
                                                                        <strong>
                                                                            {
                                                                                it.quantity
                                                                            }
                                                                        </strong>
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div
                                                                className={
                                                                    styles.itemQty
                                                                }
                                                            >
                                                                {it.productId ? (
                                                                    <Link
                                                                        to={`/products/${it.productId}`}
                                                                    >
                                                                        Ver
                                                                        producto
                                                                    </Link>
                                                                ) : (
                                                                    <span
                                                                        className={
                                                                            styles.pillMuted
                                                                        }
                                                                    >
                                                                        Sin link
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                ) : null}
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function ButtonLink({ to, className, children }) {
    return (
        <Link to={to} className={className} style={{ textDecoration: "none" }}>
            {children}
        </Link>
    );
}
