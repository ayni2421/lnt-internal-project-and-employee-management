/**
 * Shared API fetch helper.
 * Usage: apiFetch("/api/tasks", { token })
 *        apiFetch("/api/tasks", { token, method: "POST", body: { ... } })
 */
import API_BASE_URL from "../config/api";

const apiFetch = async (path, { token, method = "GET", body } = {}) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
};

export default apiFetch;
