import { create } from "zustand";
import http from "../api/http";
import { useAuthStore } from "./authStore";

/**
 * Cart store (persisted in backend per user).
 *
 * Endpoints used (all require JWT):
 * - GET    /api/cart
 * - POST   /api/cart/items
 * - PUT    /api/cart/items/:productId
 * - DELETE /api/cart/items/:productId
 * - DELETE /api/cart
 * - PUT    /api/cart/shipping
 *
 * Notes:
 * - Backend validates stock when adding/updating quantity.
 * - Backend does not reserve stock until Stripe webhook confirms payment.
 */

/** Normalize backend cart response to a predictable UI shape */
function normalizeCart(payload) {
  const cart = payload?.cart ?? payload ?? null;

  const items =
    cart?.items?.map((it) => {
      // Support common shapes:
      // it.productId might be string OR populated object
      // it.product might be populated product
      const p = it.product ?? it.productId ?? it.productRef ?? null;
      const productId =
        typeof p === "string"
          ? p
          : p?._id || p?.id || it.productId?._id || it.productId || null;

      return {
        productId,
        product: typeof p === "object" ? p : null,
        quantity: Number(it.quantity ?? 0),
        // optional server fields
        price: it.price ?? (typeof p === "object" ? p?.price : undefined),
        name: it.name ?? (typeof p === "object" ? p?.name : undefined),
        image: it.image ?? (typeof p === "object" ? p?.image : undefined),
      };
    }) ?? [];

  const shipping = cart?.shipping ?? null;

  // total may come from server; if not, we compute from item.product.price
  const total =
    cart?.total ??
    items.reduce((acc, it) => {
      const unit = Number(it.price ?? it.product?.price ?? 0);
      return acc + unit * Number(it.quantity ?? 0);
    }, 0);

  return {
    id: cart?._id ?? cart?.id ?? null,
    items,
    shipping,
    total,
    raw: cart,
  };
}

/** Helper: checks if you have a token; used to prevent calls when not logged in */
function ensureAuthed() {
  const token = useAuthStore.getState().token;
  if (!token) {
    const err = new Error("Necesitas iniciar sesión para usar el carrito.");
    err.code = "AUTH_REQUIRED";
    throw err;
  }
}

export const useCartStore = create((set, get) => ({
  cart: null, // normalized cart
  loading: false,
  error: null,

  /** Fetch cart from backend */
  fetchCart: async () => {
    try {
      ensureAuthed();
      set({ loading: true, error: null });
      const res = await http.get("/api/cart");
      set({ cart: normalizeCart(res.data), loading: false });
      return res.data;
    } catch (e) {
      set({ loading: false, error: e });
      throw e;
    }
  },

  /** Add item (or increment quantity) */
  addItem: async ({ productId, quantity = 1 }) => {
    try {
      ensureAuthed();
      set({ loading: true, error: null });
      const res = await http.post("/api/cart/items", {
        productId,
        quantity,
      });
      // backend may return updated cart or a message
      // safest: re-normalize if cart returned, else refetch
      if (res?.data) {
        set({ cart: normalizeCart(res.data), loading: false });
      } else {
        set({ loading: false });
        await get().fetchCart();
      }
      return res.data;
    } catch (e) {
      set({ loading: false, error: e });
      throw e;
    }
  },

  /** Set exact quantity for a product in cart */
  updateItemQuantity: async ({ productId, quantity }) => {
    try {
      ensureAuthed();
      set({ loading: true, error: null });
      const res = await http.put(`/api/cart/items/${productId}`, { quantity });
      if (res?.data) {
        set({ cart: normalizeCart(res.data), loading: false });
      } else {
        set({ loading: false });
        await get().fetchCart();
      }
      return res.data;
    } catch (e) {
      set({ loading: false, error: e });
      throw e;
    }
  },

  /** Remove product from cart */
  removeItem: async (productId) => {
    try {
      ensureAuthed();
      set({ loading: true, error: null });
      const res = await http.delete(`/api/cart/items/${productId}`);
      if (res?.data) {
        set({ cart: normalizeCart(res.data), loading: false });
      } else {
        set({ loading: false });
        await get().fetchCart();
      }
      return res.data;
    } catch (e) {
      set({ loading: false, error: e });
      throw e;
    }
  },

  /** Clear entire cart */
  clearCart: async () => {
    try {
      ensureAuthed();
      set({ loading: true, error: null });
      const res = await http.delete("/api/cart");
      // after clearing, backend might return empty cart; handle both
      if (res?.data) {
        set({ cart: normalizeCart(res.data), loading: false });
      } else {
        set({ cart: { id: null, items: [], shipping: null, total: 0, raw: null }, loading: false });
      }
      return res.data;
    } catch (e) {
      set({ loading: false, error: e });
      throw e;
    }
  },

  /** Save shipping data on cart */
  setShipping: async ({ provincia, distrito, direccion }) => {
    try {
      ensureAuthed();
      set({ loading: true, error: null });
      const res = await http.put("/api/cart/shipping", {
        provincia,
        distrito,
        direccion,
      });
      if (res?.data) {
        set({ cart: normalizeCart(res.data), loading: false });
      } else {
        set({ loading: false });
        await get().fetchCart();
      }
      return res.data;
    } catch (e) {
      set({ loading: false, error: e });
      throw e;
    }
  },

  /** Local-only: reset store (useful on logout) */
  reset: () => set({ cart: null, loading: false, error: null }),

  /** Derived: total items count (UI helper) */
  getItemsCount: () => {
    const cart = get().cart;
    if (!cart?.items?.length) return 0;
    return cart.items.reduce((acc, it) => acc + Number(it.quantity ?? 0), 0);
  },
}));
