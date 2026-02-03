import http from "./http";

/**
 * Products API
 *
 * Public:
 * - GET    /api/products
 * - GET    /api/products/:id
 *
 * Protected (JWT; roles: admin|moderador|empleado):
 * - POST   /api/products
 * - PUT    /api/products/:id
 *
 * Protected (JWT; roles: admin|moderador):
 * - DELETE /api/products/:id
 *
 * Query (optional):
 * - category, brand, minPrice, maxPrice
 */

/**
 * List products with optional filters.
 * @param {Object} [filters]
 * @param {string} [filters.category]
 * @param {string} [filters.brand]
 * @param {number|string} [filters.minPrice]
 * @param {number|string} [filters.maxPrice]
 */
export async function listProducts(filters = {}) {
    // Only send defined params to keep URLs clean.
    const params = {};
    for (const [k, v] of Object.entries(filters || {})) {
        if (v !== undefined && v !== null && v !== "") params[k] = v;
    }

    const res = await http.get("/api/products", { params });
    return res.data;
}

/**
 * Get a product by id.
 * @param {string} id
 */
export async function getProductById(id) {
    if (!id) throw new Error("Product id is required");
    const res = await http.get(`/api/products/${encodeURIComponent(id)}`);
    return res.data;
}

/**
 * Create a product (admin|moderador|empleado).
 * Backend schema: { name, brand, category, price, stock? }
 *
 * @param {Object} payload
 * @param {string} payload.name
 * @param {string} payload.brand
 * @param {string} payload.category
 * @param {number} payload.price
 * @param {number} [payload.stock]
 */
export async function createProduct(payload) {
    const body = sanitizeProductPayload(payload, { requireAll: true });
    const res = await http.post("/api/products", body);
    return res.data;
}

/**
 * Update a product (admin|moderador|empleado).
 *
 * @param {string} id
 * @param {Object} patch
 */
export async function updateProduct(id, patch) {
    if (!id) throw new Error("Product id is required");
    const body = sanitizeProductPayload(patch, { requireAll: false });
    const res = await http.put(`/api/products/${encodeURIComponent(id)}`, body);
    return res.data;
}

/**
 * Delete a product (admin|moderador).
 *
 * @param {string} id
 */
export async function deleteProduct(id) {
    if (!id) throw new Error("Product id is required");
    const res = await http.delete(`/api/products/${encodeURIComponent(id)}`);
    return res.data;
}

/**
 * Allowed tech categories for the frontend (UI restriction).
 * Keep values aligned with what you store in `category`.
 */
export const TECH_CATEGORIES = [
    "laptop",
    "pc",
    "smartphone",
    "tablet",
    "monitor",
    "teclado",
    "mouse",
    "audifonos",
    "impresora",
    "almacenamiento",
    "componentes",
    "redes",
    "accesorios",
];

/**
 * Sanitize product payload according to backend schema.
 * Ensures correct types and avoids sending unknown fields.
 */
function sanitizeProductPayload(input, { requireAll } = { requireAll: false }) {
    const name =
        typeof input?.name === "string"
            ? input.name.trim()
            : requireAll
              ? ""
              : undefined;
    const brand =
        typeof input?.brand === "string"
            ? input.brand.trim()
            : requireAll
              ? ""
              : undefined;
    const category =
        typeof input?.category === "string"
            ? input.category.trim()
            : requireAll
              ? ""
              : undefined;

    const priceRaw = input?.price;
    const stockRaw = input?.stock;

    const price =
        priceRaw === undefined || priceRaw === null || priceRaw === ""
            ? requireAll
                ? NaN
                : undefined
            : Number(priceRaw);

    const stock =
        stockRaw === undefined || stockRaw === null || stockRaw === ""
            ? undefined
            : Number(stockRaw);

    if (requireAll) {
        if (!name) throw new Error("name is required");
        if (!brand) throw new Error("brand is required");
        if (!category) throw new Error("category is required");
        if (!Number.isFinite(price)) throw new Error("price is required");
    }

    const body = {};
    if (name !== undefined) body.name = name;
    if (brand !== undefined) body.brand = brand;
    if (category !== undefined) body.category = category;
    if (price !== undefined) body.price = price;
    if (stock !== undefined) body.stock = stock;

    return body;
}
