/**
 * Small utility helpers to normalize error messages coming from:
 * - Axios (error.response.data.message / error.response.data.error)
 * - Fetch-like errors (message)
 * - Generic unknown throwables
 */

export function getErrorMessage(err, fallback = "Ocurrió un error.") {
  if (!err) return fallback;

  // Axios-style: err.response.data can be object/string
  const axiosMessage =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    (typeof err?.response?.data === "string" ? err.response.data : null);

  if (typeof axiosMessage === "string" && axiosMessage.trim()) {
    return axiosMessage.trim();
  }

  // Custom normalized message (if you set it in an interceptor)
  if (typeof err?.normalizedMessage === "string" && err.normalizedMessage.trim()) {
    return err.normalizedMessage.trim();
  }

  // Standard Error
  if (typeof err?.message === "string" && err.message.trim()) {
    return err.message.trim();
  }

  // Last resort
  try {
    const s = JSON.stringify(err);
    if (typeof s === "string" && s !== "{}") return s;
  } catch {
    // ignore
  }

  return fallback;
}

export function isAuthError(err) {
  const status = err?.response?.status;
  return status === 401 || status === 403;
}
