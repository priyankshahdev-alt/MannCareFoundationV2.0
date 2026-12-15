// Browser-side admin API client. All mutations carry the custom header required by
// the server's CSRF check and use the HttpOnly admin session cookie.

const BASE_HEADERS = { "X-Requested-With": "mcf-admin" };

async function request(path, { method = "GET", body, formData } = {}) {
  const headers = { ...BASE_HEADERS };
  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: payload,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    const networkError = new Error("Could not reach the server. Check your connection and try again.");
    networkError.status = 0;
    throw networkError;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = data?.details || null;
    if (response.status === 401 && !path.endsWith("/login")) {
      window.dispatchEvent(new CustomEvent("mcf-admin-unauthorized"));
    }
    throw error;
  }
  return data;
}

export const adminApi = {
  me: () => request("/api/admin/me"),
  login: (username, password) => request("/api/admin/login", { method: "POST", body: { username, password } }),
  logout: () => request("/api/admin/logout", { method: "POST", body: {} }),
  sections: () => request("/api/admin/sections"),
  revisions: ({ sectionKey, limit } = {}) => {
    const params = new URLSearchParams();
    if (sectionKey) params.set("sectionKey", sectionKey);
    if (limit) params.set("limit", String(limit));
    const query = params.toString();
    return request(`/api/admin/revisions${query ? `?${query}` : ""}`);
  },
  saveSection: (sectionKey, content, expectedVersion) =>
    request(`/api/admin/sections/${encodeURIComponent(sectionKey)}`, {
      method: "PUT",
      body: { content, expectedVersion },
    }),
  restoreRevision: (revisionId, expectedVersion) =>
    request(`/api/admin/revisions/${encodeURIComponent(revisionId)}/restore`, {
      method: "POST",
      body: { expectedVersion },
    }),
  upload: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request("/api/admin/uploads", { method: "POST", formData });
  },
};

export function formatRelativeTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  if (!Number.isFinite(diff)) return "—";
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}
