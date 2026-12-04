/**
 * helpers — small presentational utilities.
 */

/* Category → accent color used for the skateboard deck placeholder */
export const CATEGORY_COLORS = {
  street: "#cbd5e1",
  park: "#94a3b8",
  vert: "#64748b",
  flatground: "#e2e8f0",
  transition: "#a8b5c4",
};

export function categoryColor(name) {
  return CATEGORY_COLORS[(name || "").toLowerCase()] || "#94a3b8";
}

/* Format an ISO date string to a readable short date */
export function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* Format duration minutes into "X min" */
export function formatDuration(minutes) {
  if (minutes == null) return "-";
  return `${minutes} min`;
}

/* Backend origin without the /api suffix */
const API_BASE = (import.meta.env.VITE_API_BASE || (import.meta.env.DEV ? "http://localhost:3000" : ""))
  .replace(/\/api\/?$/, "")
  .replace(/\/$/, "");

/**
 * Resolve a stored avatar path to a browser-usable URL.
 * - Absolute HTTP(S) URLs are returned unchanged.
 * - Relative paths are resolved against the backend origin.
 * - When no backend origin is configured, relative paths use the current origin.
 */
export function resolveAvatarUrl(url) {
  if (!url || typeof url !== "string") return url;

  const trimmedUrl = url.trim();

  if (/^https?:\/\//i.test(trimmedUrl)) {
    return trimmedUrl;
  }

  if (trimmedUrl.startsWith("//")) {
    return `${window.location.protocol}${trimmedUrl}`;
  }

  if (!API_BASE) {
    return trimmedUrl;
  }

  return `${API_BASE}${trimmedUrl.startsWith("/") ? "" : "/"}${trimmedUrl}`;
}
