import http from "./http";

/**
 * POST /api/users/register
 * Body:
 *  { name, lastname, email, password }
 */
export async function registerUser({ name, lastname, email, password }) {
    const payload = { name, lastname, email, password };
    const { data } = await http.post("/api/users/register", payload);
    return data;
}

/**
 * POST /api/users/login
 * Body:
 *  { email, password }
 * Response:
 *  { token, role }
 */
export async function loginUser({ email, password }) {
    const payload = { email, password };
    const { data } = await http.post("/api/users/login", payload);
    return data;
}
