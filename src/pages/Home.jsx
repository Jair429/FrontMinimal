import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import styles from "./Home.module.css";

import { listProducts } from "../api/products";
import ProductCard from "../components/ProductCard";
import Button from "../components/ui/Button";
import TextField from "../components/ui/TextField";

const TECH_CATEGORIES = [
    { value: "", label: "Todas" },
    { value: "laptop", label: "Laptop" },
    { value: "pc", label: "PC" },
    { value: "smartphone", label: "Smartphone" },
    { value: "tablet", label: "Tablet" },
    { value: "monitor", label: "Monitor" },
    { value: "teclado", label: "Teclado" },
    { value: "mouse", label: "Mouse" },
    { value: "audifonos", label: "Audífonos" },
    { value: "impresora", label: "Impresora" },
    { value: "almacenamiento", label: "Almacenamiento (SSD/HDD)" },
    { value: "componentes", label: "Componentes (RAM/GPU/CPU)" },
    { value: "redes", label: "Redes (Router/Switch)" },
    { value: "accesorios", label: "Accesorios" },
];

function toNumberOrUndefined(value) {
    if (value === "" || value === null || value === undefined) return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
}

function normalizeQuery(q) {
    const next = {};
    if (q.category) next.category = q.category;
    if (q.brand) next.brand = q.brand;

    const minPrice = toNumberOrUndefined(q.minPrice);
    const maxPrice = toNumberOrUndefined(q.maxPrice);
    if (minPrice !== undefined) next.minPrice = String(minPrice);
    if (maxPrice !== undefined) next.maxPrice = String(maxPrice);

    return next;
}

export default function Home() {
    const [searchParams, setSearchParams] = useSearchParams();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [products, setProducts] = useState([]);

    // Local draft filters (so typing doesn't instantly refetch until you apply)
    const [draft, setDraft] = useState(() => ({
        category: searchParams.get("category") ?? "",
        brand: searchParams.get("brand") ?? "",
        minPrice: searchParams.get("minPrice") ?? "",
        maxPrice: searchParams.get("maxPrice") ?? "",
    }));

    const appliedFilters = useMemo(() => {
        return {
            category: searchParams.get("category") ?? "",
            brand: searchParams.get("brand") ?? "",
            minPrice: searchParams.get("minPrice") ?? "",
            maxPrice: searchParams.get("maxPrice") ?? "",
        };
    }, [searchParams]);

    const queryForApi = useMemo(() => {
        const normalized = normalizeQuery({
            category: appliedFilters.category || undefined,
            brand: appliedFilters.brand || undefined,
            minPrice: appliedFilters.minPrice || undefined,
            maxPrice: appliedFilters.maxPrice || undefined,
        });

        return normalized;
    }, [appliedFilters]);

    useEffect(() => {
        let alive = true;

        async function load() {
            // Only update state if still mounted (avoid "unsafe return" lints by gating setState)
            const safeSet = (fn) => {
                if (alive) fn();
            };

            safeSet(() => {
                setLoading(true);
                setError("");
            });

            try {
                const data = await listProducts(queryForApi);

                // We accept both:
                // - Array directly
                // - { products: [...] } (in case backend wraps)
                const list = Array.isArray(data) ? data : data?.products;

                safeSet(() => {
                    setProducts(Array.isArray(list) ? list : []);
                });
            } catch (e) {
                const msg =
                    e?.response?.data?.message ||
                    e?.message ||
                    "No se pudo cargar el catálogo.";

                safeSet(() => {
                    setError(msg);
                });
            } finally {
                safeSet(() => {
                    setLoading(false);
                });
            }
        }

        load();
        return () => {
            alive = false;
        };
    }, [queryForApi]);

    function onApply() {
        const next = normalizeQuery({
            category: draft.category.trim() || undefined,
            brand: draft.brand.trim() || undefined,
            minPrice: draft.minPrice,
            maxPrice: draft.maxPrice,
        });

        setSearchParams(next, { replace: true });
    }

    function onClear() {
        setDraft({ category: "", brand: "", minPrice: "", maxPrice: "" });
        setSearchParams({}, { replace: true });
    }

    const total = products?.length ?? 0;

    return (
        <div className={styles.page}>
            <header className={styles.hero}>
                <div className={styles.heroInner}>
                    <div className={styles.heroLeft}>
                        <h1 className={styles.title}>Nuevos esenciales</h1>
                        <p className={styles.subtitle}>
                            Minimalista, limpio y pensado para comprar rápido.
                        </p>
                    </div>

                    <div className={styles.heroRight}>
                        <Link className={styles.ctaLink} to="/orders">
                            Ver mis compras
                        </Link>
                    </div>
                </div>
            </header>

            <section className={styles.content}>
                <aside className={styles.filters}>
                    <div className={styles.filtersHeader}>
                        <h2 className={styles.filtersTitle}>Filtros</h2>
                        <span className={styles.filtersMeta}>
                            {total} productos
                        </span>
                    </div>

                    <div className={styles.fieldGrid}>
                        <label>
                            <div
                                style={{
                                    marginBottom: 6,
                                    fontSize: 12,
                                    opacity: 0.8,
                                }}
                            >
                                Categoría
                            </div>
                            <select
                                value={draft.category}
                                onChange={(e) =>
                                    setDraft((s) => ({
                                        ...s,
                                        category: e.target.value,
                                    }))
                                }
                                style={{
                                    width: "100%",
                                    height: 40,
                                    borderRadius: 10,
                                    border: "1px solid rgba(0,0,0,0.12)",
                                    padding: "0 12px",
                                    background: "white",
                                }}
                            >
                                {TECH_CATEGORIES.map((c) => (
                                    <option
                                        key={c.value || "all"}
                                        value={c.value}
                                    >
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <TextField
                            label="Marca"
                            placeholder="Ej. Samsung, Lenovo"
                            value={draft.brand}
                            onChange={(e) =>
                                setDraft((s) => ({
                                    ...s,
                                    brand: e.target.value,
                                }))
                            }
                        />
                        <TextField
                            label="Precio mínimo"
                            placeholder="0"
                            inputMode="numeric"
                            value={draft.minPrice}
                            onChange={(e) =>
                                setDraft((s) => ({
                                    ...s,
                                    minPrice: e.target.value,
                                }))
                            }
                        />
                        <TextField
                            label="Precio máximo"
                            placeholder="999"
                            inputMode="numeric"
                            value={draft.maxPrice}
                            onChange={(e) =>
                                setDraft((s) => ({
                                    ...s,
                                    maxPrice: e.target.value,
                                }))
                            }
                        />
                    </div>

                    <div className={styles.actions}>
                        <Button onClick={onApply} variant="primary">
                            Aplicar
                        </Button>
                        <Button onClick={onClear} variant="ghost">
                            Limpiar
                        </Button>
                    </div>

                    <div className={styles.applied}>
                        <div className={styles.appliedTitle}>Aplicados</div>
                        <div className={styles.appliedChips}>
                            {Object.entries(appliedFilters)
                                .filter(
                                    ([, v]) => String(v || "").trim() !== "",
                                )
                                .map(([k, v]) => (
                                    <span key={k} className={styles.chip}>
                                        {k}: {v}
                                    </span>
                                ))}
                            {Object.entries(appliedFilters).every(
                                ([, v]) => String(v || "").trim() === "",
                            ) && (
                                <span className={styles.appliedEmpty}>
                                    Sin filtros
                                </span>
                            )}
                        </div>
                    </div>
                </aside>

                <main className={styles.main}>
                    {loading && (
                        <div className={styles.stateBox}>
                            <div className={styles.stateTitle}>
                                Cargando catálogo…
                            </div>
                            <div className={styles.stateHint}>
                                Consultando <code>/api/products</code>
                            </div>
                        </div>
                    )}

                    {!loading && error && (
                        <div className={styles.stateBox}>
                            <div className={styles.stateTitle}>
                                Ocurrió un error
                            </div>
                            <div className={styles.stateError}>{error}</div>
                            <div className={styles.stateHint}>
                                Verifica que tu backend esté corriendo en{" "}
                                <code>VITE_API_BASE_URL</code>.
                            </div>
                        </div>
                    )}

                    {!loading && !error && total === 0 && (
                        <div className={styles.stateBox}>
                            <div className={styles.stateTitle}>
                                No hay productos con esos filtros.
                            </div>
                            <div className={styles.stateHint}>
                                Prueba limpiar filtros.
                            </div>
                        </div>
                    )}

                    {!loading && !error && total > 0 && (
                        <div className={styles.grid}>
                            {products.map((p) => {
                                const id = p?._id || p?.id;
                                return (
                                    <ProductCard
                                        key={id}
                                        product={p}
                                        to={id ? `/products/${id}` : undefined}
                                    />
                                );
                            })}
                        </div>
                    )}
                </main>
            </section>
        </div>
    );
}
