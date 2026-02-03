import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";

import {
    TECH_CATEGORIES,
    createProduct,
    getProductById,
    updateProduct,
} from "../../api/products";
import { useAuthStore } from "../../stores/authStore";

/**
 * Admin Product Form
 * - Create/Edit for roles: admin | moderador | empleado
 * - Delete is NOT handled here (empleado cannot delete). Deletion should live in the list page
 *   and be shown only to admin/moderador.
 *
 * Routes (recommended):
 * - /admin/products/new
 * - /admin/products/:id/edit
 */
export default function ProductForm() {
    const navigate = useNavigate();
    const params = useParams();

    const role = useAuthStore((s) => s.role);

    const canWrite =
        role === "admin" || role === "moderador" || role === "empleado";

    const isEdit = Boolean(params?.id);
    const productId = params?.id;

    const categoryOptions = useMemo(() => {
        const base = TECH_CATEGORIES.map((c) => ({
            value: c,
            label: c === "pc" ? "PC" : c.charAt(0).toUpperCase() + c.slice(1),
        }));
        return [{ value: "", label: "Selecciona una categoría" }, ...base];
    }, []);

    const [loading, setLoading] = useState(false);
    const [loadingProduct, setLoadingProduct] = useState(Boolean(isEdit));
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const [form, setForm] = useState({
        name: "",
        brand: "",
        category: "",
        price: "",
        stock: "0",
    });

    useEffect(() => {
        let alive = true;

        async function load() {
            // Avoid early returns inside the async flow (some linters flag them as unsafe).
            if (!isEdit) {
                if (alive) setLoadingProduct(false);
                return;
            }

            if (alive) {
                setLoadingProduct(true);
                setError("");
                setFieldErrors({});
            }

            let nextForm = null;
            let nextError = "";
            let shouldStopLoading = true;

            try {
                const data = await getProductById(productId);

                nextForm = {
                    name: data?.name ?? "",
                    brand: data?.brand ?? "",
                    category: data?.category ?? "",
                    price:
                        data?.price === 0 || data?.price
                            ? String(data.price)
                            : "",
                    stock:
                        data?.stock === 0 || data?.stock
                            ? String(data.stock)
                            : "0",
                };
            } catch (e) {
                nextError =
                    e?.response?.data?.message ||
                    e?.normalizedMessage ||
                    e?.message ||
                    "No se pudo cargar el producto.";
            } finally {
                if (alive) {
                    if (nextForm) setForm(nextForm);
                    if (nextError) setError(nextError);
                    if (shouldStopLoading) setLoadingProduct(false);
                }
            }
        }

        load();
        return () => {
            alive = false;
        };
    }, [isEdit, productId]);

    function setValue(key, value) {
        setForm((s) => ({ ...s, [key]: value }));
        setFieldErrors((s) => ({ ...s, [key]: "" }));
        setError("");
    }

    function validate() {
        const next = {};

        const name = String(form.name || "").trim();
        const brand = String(form.brand || "").trim();
        const category = String(form.category || "").trim();

        const priceNum = Number(form.price);
        const stockNum = Number(form.stock);

        if (!name) next.name = "Nombre es requerido.";
        if (!brand) next.brand = "Marca es requerida.";
        if (!category) next.category = "Categoría es requerida.";

        if (
            form.price === "" ||
            form.price === null ||
            form.price === undefined
        ) {
            next.price = "Precio es requerido.";
        } else if (!Number.isFinite(priceNum) || priceNum < 0) {
            next.price = "Precio debe ser un número válido (>= 0).";
        }

        // Stock es opcional en backend, pero en UI lo pedimos como número (>= 0)
        if (
            form.stock !== "" &&
            form.stock !== null &&
            form.stock !== undefined
        ) {
            if (!Number.isFinite(stockNum) || stockNum < 0) {
                next.stock = "Stock debe ser un número válido (>= 0).";
            }
        }

        // Enforce tech-only categories (frontend rule)
        if (category && !TECH_CATEGORIES.includes(category)) {
            next.category =
                "Categoría inválida (solo categorías tecnológicas).";
        }

        setFieldErrors(next);
        return Object.keys(next).length === 0;
    }

    async function onSubmit(e) {
        e.preventDefault();

        if (!canWrite) {
            setError("No tienes permisos para crear/editar productos.");
            return;
        }

        if (!validate()) return;

        setLoading(true);
        setError("");

        try {
            const payload = {
                name: String(form.name || "").trim(),
                brand: String(form.brand || "").trim(),
                category: String(form.category || "").trim(),
                price: Number(form.price),
                stock: form.stock === "" ? undefined : Number(form.stock),
            };

            if (isEdit) {
                await updateProduct(productId, payload);
            } else {
                await createProduct(payload);
            }

            navigate("/admin/products", { replace: true });
        } catch (e2) {
            const msg =
                e2?.response?.data?.message ||
                e2?.normalizedMessage ||
                e2?.message ||
                (isEdit
                    ? "No se pudo actualizar el producto."
                    : "No se pudo crear el producto.");
            setError(msg);
        } finally {
            setLoading(false);
        }
    }

    if (!canWrite) {
        return (
            <div style={{ padding: 18, maxWidth: 900, margin: "0 auto" }}>
                <h1 style={{ margin: "16px 0" }}>Admin • Productos</h1>
                <div
                    style={{
                        background: "#fff",
                        border: "1px solid rgba(0,0,0,0.08)",
                        borderRadius: 14,
                        padding: 16,
                    }}
                >
                    No tienes permisos para acceder a este formulario.
                    <div style={{ marginTop: 12 }}>
                        <Link to="/">Volver al catálogo</Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div style={{ padding: 18, maxWidth: 900, margin: "0 auto" }}>
            <header
                style={{
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    marginTop: 8,
                    marginBottom: 14,
                }}
            >
                <div>
                    <h1 style={{ margin: 0, fontSize: 22, fontWeight: 650 }}>
                        {isEdit ? "Editar producto" : "Nuevo producto"}
                    </h1>
                    <div
                        style={{
                            marginTop: 6,
                            fontSize: 13,
                            color: "rgba(0,0,0,0.65)",
                        }}
                    >
                        Productos tecnológicos • sin imágenes por ahora
                    </div>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <Link
                        to="/admin/products"
                        style={{ textDecoration: "none" }}
                    >
                        <Button variant="ghost">Volver</Button>
                    </Link>
                </div>
            </header>

            <section
                style={{
                    background: "#fff",
                    border: "1px solid rgba(0,0,0,0.08)",
                    borderRadius: 14,
                    padding: 16,
                }}
            >
                {loadingProduct ? (
                    <div style={{ padding: 10, color: "rgba(0,0,0,0.7)" }}>
                        Cargando producto…
                    </div>
                ) : (
                    <form onSubmit={onSubmit}>
                        {error ? (
                            <div
                                style={{
                                    marginBottom: 12,
                                    padding: 12,
                                    borderRadius: 12,
                                    border: "1px solid rgba(176,0,32,0.2)",
                                    background: "rgba(176,0,32,0.06)",
                                    color: "#b00020",
                                    whiteSpace: "pre-wrap",
                                }}
                            >
                                {error}
                            </div>
                        ) : null}

                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: 12,
                            }}
                        >
                            <TextField
                                label="Nombre"
                                placeholder="Ej. Laptop Gamer X"
                                value={form.name}
                                onChange={(e) =>
                                    setValue("name", e.target.value)
                                }
                            />
                            {fieldErrors.name ? (
                                <div
                                    style={{
                                        gridColumn: "1 / -1",
                                        color: "#b00020",
                                        fontSize: 12,
                                    }}
                                >
                                    {fieldErrors.name}
                                </div>
                            ) : null}

                            <TextField
                                label="Marca"
                                placeholder="Ej. Lenovo, ASUS, Samsung"
                                value={form.brand}
                                onChange={(e) =>
                                    setValue("brand", e.target.value)
                                }
                            />
                            {fieldErrors.brand ? (
                                <div
                                    style={{
                                        gridColumn: "1 / -1",
                                        color: "#b00020",
                                        fontSize: 12,
                                    }}
                                >
                                    {fieldErrors.brand}
                                </div>
                            ) : null}

                            <label style={{ display: "block" }}>
                                <div
                                    style={{
                                        marginBottom: 6,
                                        fontSize: 12,
                                        color: "rgba(0,0,0,0.75)",
                                    }}
                                >
                                    Categoría
                                </div>
                                <select
                                    value={form.category}
                                    onChange={(e) =>
                                        setValue("category", e.target.value)
                                    }
                                    style={{
                                        width: "100%",
                                        height: 40,
                                        borderRadius: 10,
                                        border: "1px solid rgba(0,0,0,0.12)",
                                        padding: "0 12px",
                                        background: "white",
                                        outline: "none",
                                    }}
                                >
                                    {categoryOptions.map((c) => (
                                        <option
                                            key={c.value || "empty"}
                                            value={c.value}
                                        >
                                            {c.label}
                                        </option>
                                    ))}
                                </select>
                                {fieldErrors.category ? (
                                    <div
                                        style={{
                                            marginTop: 6,
                                            color: "#b00020",
                                            fontSize: 12,
                                        }}
                                    >
                                        {fieldErrors.category}
                                    </div>
                                ) : null}
                            </label>

                            <TextField
                                label="Precio (PEN)"
                                placeholder="Ej. 1999.90"
                                inputMode="decimal"
                                value={form.price}
                                onChange={(e) =>
                                    setValue("price", e.target.value)
                                }
                            />
                            {fieldErrors.price ? (
                                <div
                                    style={{
                                        gridColumn: "1 / -1",
                                        color: "#b00020",
                                        fontSize: 12,
                                    }}
                                >
                                    {fieldErrors.price}
                                </div>
                            ) : null}

                            <TextField
                                label="Stock"
                                placeholder="0"
                                inputMode="numeric"
                                value={form.stock}
                                onChange={(e) =>
                                    setValue("stock", e.target.value)
                                }
                            />
                            {fieldErrors.stock ? (
                                <div
                                    style={{
                                        gridColumn: "1 / -1",
                                        color: "#b00020",
                                        fontSize: 12,
                                    }}
                                >
                                    {fieldErrors.stock}
                                </div>
                            ) : null}
                        </div>

                        <div
                            style={{
                                display: "flex",
                                gap: 10,
                                marginTop: 16,
                                flexWrap: "wrap",
                            }}
                        >
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={loading}
                            >
                                {loading
                                    ? "Guardando…"
                                    : isEdit
                                      ? "Guardar cambios"
                                      : "Crear producto"}
                            </Button>

                            <Link
                                to="/admin/products"
                                style={{ textDecoration: "none" }}
                            >
                                <Button
                                    type="button"
                                    variant="ghost"
                                    disabled={loading}
                                >
                                    Cancelar
                                </Button>
                            </Link>
                        </div>

                        <div
                            style={{
                                marginTop: 14,
                                fontSize: 12,
                                color: "rgba(0,0,0,0.6)",
                            }}
                        >
                            Nota: el borrado no se muestra aquí. Solo{" "}
                            <code>admin</code> y <code>moderador</code> pueden
                            eliminar desde el listado.
                        </div>
                    </form>
                )}
            </section>
        </div>
    );
}
