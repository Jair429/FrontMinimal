import http from "./http";

/**
 * Orders API
 * Base URL is configured in src/api/http.js via VITE_API_BASE_URL
 *
 * Endpoints (🔒 require Authorization: Bearer <token>):
 * - POST /api/orders/checkout 🔒
 * - GET  /api/orders/my-orders 🔒
 * - GET  /api/orders/user/:id 🔒 (admin/moderator)
 */

/**
 * Creates a pending order and returns Stripe PaymentIntent info.
 * Backend uses the authenticated user's cart and optional shipping override.
 *
 * @param {Object} [params]
 * @param {Object} [params.shipping] - Optional shipping override
 * @returns {Promise<{clientSecret:string, orderId:string, purchaseCode:string, currency:string, amount:number}>}
 */
export async function checkout({ shipping } = {}) {
  const payload = shipping ? { shipping } : undefined;
  const { data } = await http.post("/api/orders/checkout", payload);
  return data;
}

/**
 * Fetch authenticated user's order history.
 *
 * @returns {Promise<any>} - Returns the backend's order list payload.
 */
export async function getMyOrders() {
  const { data } = await http.get("/api/orders/my-orders");
  return data;
}

/**
 * Fetch orders by user id (admin/moderator).
 *
 * @param {string} userId
 * @returns {Promise<any>}
 */
export async function getOrdersByUserId(userId) {
  if (!userId) throw new Error("userId is required");
  const { data } = await http.get(`/api/orders/user/${encodeURIComponent(userId)}`);
  return data;
}
