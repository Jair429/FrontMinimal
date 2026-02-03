import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import {
    deleteProduct,
    listProducts,
    TECH_CATEGORIES,
} from "../../api/products";
import { useAuthStore } from "../../stores/authStore";

import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";

const TECH_CATEGORY_OPTIONS = [
    { value: "", label: "Todas" },
    ...TECH_CATEGORIES.map((c) => ({
        value: c,
        label: c.charAt(0).toUpperCase() + c.slice(1),
    })),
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

function formatMoney(value, currency = "PEN") {
    const n = Number(value);
    if (!Number.isFinite(n)) return "—";
    return new Intl.NumberFormat("es-PE", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(n);
}

/**
 * Admin Products page
 * - Roles allowed to access this page: admin, moderador, empleado
 * - Create/Edit: admin|moderador|empleado
 * - Delete: admin|moderador (empleado NO puede eliminar)
 *
 * Note: products have NO images for now.
 */
export default function ProductsAdmin() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const role = useAuthStore((s) => s.role);

    const canWrite =
        role === "admin" || role === "moderador" || role === "empleado";
    const canDelete = role === "admin" || role === "moderador";

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [rows, setRows] = useState([]);

    // Draft filters (apply button controls fetch)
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
        return normalizeQuery({
            category: appliedFilters.category || undefined,
            brand: appliedFilters.brand || undefined,
            minPrice: appliedFilters.minPrice || undefined,
            maxPrice: appliedFilters.maxPrice || undefined,
        });
    }, [appliedFilters]);

    useEffect(() => {
        let alive = true;

        async function load() {
            setLoading(true);
            setError("");

            try {
                const data = await listProducts(queryForApi);

                if (alive) {
                    const list = Array.isArray(data) ? data : data?.products;
                    setRows(Array.isArray(list) ? list : []);
                }
            } catch (e) {
                if (alive) {
                    const msg =
                        e?.response?.data?.message ||
                        e?.message ||
                        "No se pudo cargar productos.";
                    setError(msg);
                }
            } finally {
                if (alive) {
                    setLoading(false);
                }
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

    async function handleDelete(productId) {
        if (!canDelete) return;
        if (!productId) return;

        const ok = window.confirm(
            "¿Eliminar este producto? Esta acción no se puede deshacer.",
        );
        if (!ok) return;

        try {
            setError("");
            await deleteProduct(productId);
            // refresh list
            const data = await listProducts(queryForApi);
            const list = Array.isArray(data) ? data : data?.products;
            setRows(Array.isArray(list) ? list : []);
        } catch (e) {
            const msg =
                e?.response?.data?.message ||
                e?.normalizedMessage ||
                e?.message ||
                "No se pudo eliminar el producto.";
            setError(msg);
        }
    }

    const total = rows?.length ?? 0;

    const ui = {
        // IMPORTANT: AppLayout already offsets content below the sticky navbar.
        // Do not add extra top padding here, otherwise content gets pushed down inconsistently.
        page: { padding: "0 18px 18px", maxWidth: 1100, margin: "0 auto" },
        header: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 8,
            marginBottom: 28,
        },
        title: { margin: 0, fontSize: 22, fontWeight: 650 },
        subtitle: {
            margin: "6px 0 0",
            fontSize: 13,
            color: "rgba(0,0,0,0.65)",
        },
        headerRight: {
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
        },

        content: {
            display: "grid",
            gridTemplateColumns: "320px 1fr",
            gap: 14,
            alignItems: "start",
        },

        card: {
            background: "#fff",
            border: "1px solid rgba(0,0,0,0.08)",
            borderRadius: 14,
            padding: 14,
        },

        filtersHeader: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            gap: 12,
            marginBottom: 10,
        },
        filtersTitle: { margin: 0, fontSize: 14, fontWeight: 650 },
        filtersMeta: { fontSize: 12, color: "rgba(0,0,0,0.62)" },

        fieldGrid: {
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: 10,
            marginTop: 10,
        },
        label: { marginBottom: 6, fontSize: 12, color: "rgba(0,0,0,0.75)" },
        select: {
            width: "100%",
            height: 40,
            borderRadius: 10,
            border: "1px solid rgba(0,0,0,0.12)",
            padding: "0 12px",
            background: "#fff",
            outline: "none",
        },
        actions: { display: "flex", gap: 10, marginTop: 12 },

        rolesHint: {
            marginTop: 14,
            paddingTop: 12,
            borderTop: "1px solid rgba(0,0,0,0.08)",
            fontSize: 12,
            color: "rgba(0,0,0,0.68)",
            lineHeight: 1.5,
        },

        stateTitle: { fontSize: 14, fontWeight: 650, marginBottom: 6 },
        stateHint: { fontSize: 12, color: "rgba(0,0,0,0.6)" },
        stateError: { fontSize: 13, color: "#b00020", whiteSpace: "pre-wrap" },

        tableWrap: {
            background: "#fff",
            border: "1px solid rgba(0,0,0,0.08)",
            borderRadius: 14,
            overflow: "hidden",
        },
        table: { width: "100%", borderCollapse: "separate", borderSpacing: 0 },
        th: {
            textAlign: "left",
            fontSize: 12,
            color: "rgba(0,0,0,0.6)",
            fontWeight: 650,
            padding: "12px 12px",
            background: "rgba(0,0,0,0.03)",
            borderBottom: "1px solid rgba(0,0,0,0.06)",
        },
        td: {
            padding: "12px 12px",
            fontSize: 13,
            borderBottom: "1px solid rgba(0,0,0,0.06)",
            verticalAlign: "middle",
        },
        name: { fontWeight: 650, color: "#111" },
        smallLink: {
            fontSize: 12,
            color: "rgba(0,0,0,0.62)",
            textDecoration: "underline",
        },
        rowActions: {
            display: "inline-flex",
            gap: 8,
            justifyContent: "flex-end",
            flexWrap: "wrap",
        },
        muted: { color: "rgba(0,0,0,0.35)", fontSize: 12 },
        note: {
            padding: "10px 12px",
            fontSize: 12,
            color: "rgba(0,0,0,0.62)",
            background: "rgba(0,0,0,0.02)",
        },
    };

    return (
        <div style={ui.page}>
            <header style={ui.header}>
                <div>
                    <h1 style={ui.title}>Admin • Productos</h1>
                    <p style={ui.subtitle}>
                        CRUD de productos tecnológicos (sin imágenes por ahora).
                    </p>
                </div>

                <div style={ui.headerRight}>
                    <Button onClick={() => navigate("/")} variant="ghost">
                        Volver al catálogo
                    </Button>

                    {canWrite && (
                        <Link
                            to="/admin/products/new"
                            style={{ textDecoration: "none" }}
                        >
                            <Button variant="primary">Nuevo producto</Button>
                        </Link>
                    )}
                </div>
            </header>

            <section style={ui.content}>
                <aside style={ui.card}>
                    <div style={ui.filtersHeader}>
                        <h2 style={ui.filtersTitle}>Filtros</h2>
                        <span style={ui.filtersMeta}>{total} productos</span>
                    </div>

                    <div style={ui.fieldGrid}>
                        <label>
                            <div style={ui.label}>Categoría</div>
                            <select
                                value={draft.category}
                                onChange={(e) =>
                                    setDraft((s) => ({
                                        ...s,
                                        category: e.target.value,
                                    }))
                                }
                                style={ui.select}
                            >
                                {TECH_CATEGORY_OPTIONS.map((c) => (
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

                    <div style={ui.actions}>
                        <Button onClick={onApply} variant="primary">
                            Aplicar
                        </Button>
                        <Button onClick={onClear} variant="ghost">
                            Limpiar
                        </Button>
                    </div>

                    <div style={ui.rolesHint}>
                        <div
                            style={{
                                fontWeight: 650,
                                color: "rgba(0,0,0,0.75)",
                                marginBottom: 8,
                            }}
                        >
                            Permisos
                        </div>
                        <ul style={{ margin: 0, paddingLeft: 18 }}>
                            <li>
                                Crear/Editar: <code>admin</code>,{" "}
                                <code>moderador</code>, <code>empleado</code>
                            </li>
                            <li>
                                Eliminar: <code>admin</code>,{" "}
                                <code>moderador</code> (empleado NO)
                            </li>
                        </ul>
                    </div>
                </aside>

                <main>
                    {loading && (
                        <div style={ui.card}>
                            <div style={ui.stateTitle}>Cargando…</div>
                            <div style={ui.stateHint}>
                                Consultando <code>/api/products</code>
                            </div>
                        </div>
                    )}

                    {!loading && error && (
                        <div style={ui.card}>
                            <div style={ui.stateTitle}>Ocurrió un error</div>
                            <div style={ui.stateError}>{error}</div>
                        </div>
                    )}

                    {!loading && !error && total === 0 && (
                        <div style={ui.card}>
                            <div style={ui.stateTitle}>No hay productos</div>
                            <div style={ui.stateHint}>
                                Prueba limpiar filtros o crear un producto.
                            </div>
                        </div>
                    )}

                    {!loading && !error && total > 0 && (
                        <div style={ui.tableWrap}>
                            <table style={ui.table}>
                                <thead>
                                    <tr>
                                        <th style={ui.th}>Nombre</th>
                                        <th style={ui.th}>Marca</th>
                                        <th style={ui.th}>Categoría</th>
                                        <th
                                            style={{
                                                ...ui.th,
                                                textAlign: "right",
                                            }}
                                        >
                                            Precio
                                        </th>
                                        <th
                                            style={{
                                                ...ui.th,
                                                textAlign: "right",
                                            }}
                                        >
                                            Stock
                                        </th>
                                        <th
                                            style={{
                                                ...ui.th,
                                                textAlign: "right",
                                            }}
                                        >
                                            Acciones
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {rows.map((p) => {
                                        const id = p?._id || p?.id;
                                        const name = p?.name ?? "—";
                                        const brand = p?.brand ?? "—";
                                        const category = p?.category ?? "—";
                                        const price = formatMoney(
                                            p?.price,
                                            "PEN",
                                        );
                                        const stock =
                                            typeof p?.stock === "number"
                                                ? p.stock
                                                : Number(p?.stock);
                                        const stockLabel = Number.isFinite(
                                            stock,
                                        )
                                            ? stock
                                            : "—";

                                        return (
                                            <tr
                                                key={
                                                    id ||
                                                    `${name}-${brand}-${category}`
                                                }
                                            >
                                                <td
                                                    style={{
                                                        ...ui.td,
                                                        width: "38%",
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            flexDirection:
                                                                "column",
                                                            gap: 4,
                                                        }}
                                                    >
                                                        <div style={ui.name}>
                                                            {name}
                                                        </div>
                                                        {id ? (
                                                            <Link
                                                                style={
                                                                    ui.smallLink
                                                                }
                                                                to={`/products/${id}`}
                                                            >
                                                                Ver en tienda
                                                            </Link>
                                                        ) : null}
                                                    </div>
                                                </td>
                                                <td style={ui.td}>{brand}</td>
                                                <td style={ui.td}>
                                                    {category}
                                                </td>
                                                <td
                                                    style={{
                                                        ...ui.td,
                                                        textAlign: "right",
                                                    }}
                                                >
                                                    {price}
                                                </td>
                                                <td
                                                    style={{
                                                        ...ui.td,
                                                        textAlign: "right",
                                                    }}
                                                >
                                                    {stockLabel}
                                                </td>
                                                <td
                                                    style={{
                                                        ...ui.td,
                                                        textAlign: "right",
                                                    }}
                                                >
                                                    <div style={ui.rowActions}>
                                                        {canWrite && id && (
                                                            <Link
                                                                to={`/admin/products/${id}/edit`}
                                                                style={{
                                                                    textDecoration:
                                                                        "none",
                                                                }}
                                                            >
                                                                <Button variant="ghost">
                                                                    Editar
                                                                </Button>
                                                            </Link>
                                                        )}

                                                        {canDelete && id ? (
                                                            <Button
                                                                variant="danger"
                                                                onClick={() =>
                                                                    handleDelete(
                                                                        id,
                                                                    )
                                                                }
                                                            >
                                                                Eliminar
                                                            </Button>
                                                        ) : (
                                                            <span
                                                                style={ui.muted}
                                                            >
                                                                —
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            <div style={ui.note}>
                                Nota: por ahora los productos no manejan
                                imágenes. Se muestran solo <code>name</code>,{" "}
                                <code>brand</code>, <code>category</code>,{" "}
                                <code>price</code> y <code>stock</code>.
                            </div>
                        </div>
                    )}
                </main>
            </section>
        </div>
    );
}
