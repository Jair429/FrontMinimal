import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import styles from "./ProductDetail.module.css";

import { getProductById } from "../api/products";
import { useCartStore } from "../stores/cartStore";
import { useAuthStore } from "../stores/authStore";

import Button from "../components/ui/Button";

function formatMoneyPEN(value) {
    const n = typeof value === "number" ? value : Number(value ?? 0);
    return new Intl.NumberFormat("es-PE", {
        style: "currency",
        currency: "PEN",
        maximumFractionDigits: 2,
    }).format(Number.isFinite(n) ? n : 0);
}

export default function ProductDetail() {
    const { id } = useParams();
    const navigate = useNavigate();

    const token = useAuthStore((s) => s.token);
    const cartAddItem = useCartStore((s) => s.addItem);
    const cartFetchCart = useCartStore((s) => s.fetchCart);

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [quantity, setQuantity] = useState(1);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");

    const stock = useMemo(() => {
        const s = product?.stock;
        const n = typeof s === "number" ? s : Number(s);
        return Number.isFinite(n) ? n : 0;
    }, [product]);

    const maxQty = useMemo(
        () => Math.max(1, Math.min(stock || 1, 99)),
        [stock],
    );

    useEffect(() => {
        let mounted = true;

        async function run() {
            setLoading(true);
            setLoadError("");
            try {
                const data = await getProductById(id);
                if (!mounted) return;
                setProduct(data);

                // Ajusta cantidad si excede stock
                setQuantity((q) => {
                    const current = Number(q) || 1;
                    const nextMax = Math.max(
                        1,
                        Math.min(Number(data?.stock) || 0, 99) || 1,
                    );
                    return Math.max(1, Math.min(current, nextMax));
                });
            } catch (err) {
                if (!mounted) {
                    return;
                }
                setLoadError(
                    err?.response?.data?.message ||
                        err?.message ||
                        "No se pudo cargar el producto.",
                );
            } finally {
                if (!mounted) {
                    return;
                }
                setLoading(false);
            }
        }

        if (!id) {
            setLoading(false);
            setLoadError("ID de producto inválido.");
            return undefined;
        }

        run();
        return () => {
            mounted = false;
        };
    }, [id]);

    async function onAddToCart() {
        setSubmitError("");

        if (!token) {
            // Carrito es persistente en backend → requiere login
            navigate("/login", {
                replace: false,
                state: { from: `/products/${id}` },
            });
            return;
        }

        const qty = Math.max(1, Math.min(Number(quantity) || 1, maxQty));

        if (!product?._id && !product?.id) {
            setSubmitError("Producto inválido.");
            return;
        }

        if (stock <= 0) {
            setSubmitError("Producto sin stock.");
            return;
        }

        setSubmitting(true);
        try {
            const productId = product?._id || product?.id;
            await cartAddItem({ productId, quantity: qty });
            await cartFetchCart();
            navigate("/cart");
        } catch (err) {
            setSubmitError(
                err?.response?.data?.message ||
                    err?.message ||
                    "No se pudo agregar al carrito.",
            );
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <div className={styles.page}>
                <div className={styles.breadcrumbs}>
                    <Link to="/" className={styles.breadcrumbLink}>
                        Inicio
                    </Link>
                    <span>/</span>
                    <span>Producto</span>
                </div>

                <div className={styles.shell}>
                    <div className={`${styles.gallery} ${styles.skeleton}`} />
                    <div className={styles.info}>
                        <div
                            className={`${styles.skeleton}`}
                            style={{ height: 240 }}
                        />
                    </div>
                </div>
            </div>
        );
    }

    if (loadError) {
        return (
            <div className={styles.page}>
                <div className={styles.breadcrumbs}>
                    <Link to="/" className={styles.breadcrumbLink}>
                        Inicio
                    </Link>
                    <span>/</span>
                    <span>Producto</span>
                </div>

                <div className={styles.error} role="alert">
                    {loadError}
                </div>

                <div style={{ marginTop: 12 }}>
                    <Button as={Link} to="/" variant="ghost">
                        Volver al catálogo
                    </Button>
                </div>
            </div>
        );
    }

    const name = product?.name || "Producto";
    const price = product?.price ?? 0;
    const category = product?.category || "";
    const brand = product?.brand || "";
    const description = product?.description || "";

    return (
        <div className={styles.page}>
            <div className={styles.breadcrumbs}>
                <Link to="/" className={styles.breadcrumbLink}>
                    Inicio
                </Link>
                <span>/</span>
                <span>{name}</span>
            </div>

            <div className={styles.shell}>
                <section
                    className={styles.gallery}
                    aria-label="Galería del producto"
                >
                    <div className={styles.media}>Imagen</div>
                    <div className={styles.thumbs} aria-hidden="true">
                        <div className={styles.thumb} />
                        <div className={styles.thumb} />
                        <div className={styles.thumb} />
                        <div className={styles.thumb} />
                    </div>
                </section>

                <aside className={styles.info}>
                    <div className={styles.titleRow}>
                        <h1 className={styles.title}>{name}</h1>
                    </div>

                    {brand ? <div className={styles.brand}>{brand}</div> : null}

                    <div className={styles.priceRow}>
                        <p className={styles.price}>{formatMoneyPEN(price)}</p>
                        <span className={styles.badge}>
                            {stock > 0 ? `Stock: ${stock}` : "Agotado"}
                        </span>
                    </div>

                    {(category || description) && (
                        <div className={styles.divider} />
                    )}

                    <div className={styles.metaGrid}>
                        {category ? (
                            <div className={styles.metaItem}>
                                <span className={styles.metaLabel}>
                                    Categoría
                                </span>
                                <span>{category}</span>
                            </div>
                        ) : null}
                        {description ? (
                            <div className={styles.metaItem}>
                                <span className={styles.metaLabel}>
                                    Descripción
                                </span>
                                <span>{description}</span>
                            </div>
                        ) : null}
                    </div>

                    <div className={styles.actions}>
                        <div className={styles.qtyRow}>
                            <div className={styles.helper}>
                                Cantidad (máx.{" "}
                                {Math.min(Math.max(stock, 0), 99)})
                            </div>
                            <input
                                className={styles.qtyInput}
                                value={quantity}
                                onChange={(e) => {
                                    const n = Number(e.target.value);
                                    if (!Number.isFinite(n)) return;
                                    setQuantity(
                                        Math.max(1, Math.min(n, maxQty)),
                                    );
                                }}
                                inputMode="numeric"
                                disabled={submitting || stock <= 0}
                            />
                        </div>

                        <Button
                            onClick={onAddToCart}
                            disabled={submitting || stock <= 0}
                            fullWidth
                            variant="primary"
                        >
                            {submitting ? "Agregando..." : "Agregar al carrito"}
                        </Button>

                        {!token ? (
                            <div className={styles.helper}>
                                Para comprar, primero inicia sesión.{" "}
                                <Link
                                    to="/login"
                                    className={styles.breadcrumbLink}
                                >
                                    Iniciar sesión
                                </Link>
                            </div>
                        ) : null}

                        {submitError ? (
                            <div className={styles.error} role="alert">
                                {submitError}
                            </div>
                        ) : null}
                    </div>
                </aside>
            </div>
        </div>
    );
}
