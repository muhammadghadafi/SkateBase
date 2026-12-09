/** "12 Mar 2026" */
export function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "–";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "–" : date.toLocaleDateString(undefined, options);
}

/** 754 → "12:34" */
export function formatSeconds(total) {
  if (!total) return null;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function capitalize(text = "") {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Backend origin (without /api) for files the server hosts, e.g. uploaded avatars.
const SERVER_ORIGIN = (import.meta.env.VITE_API_BASE || "").replace(/\/api\/?$/, "").replace(/\/$/, "");

/** Turns a stored avatar path into a URL the browser can load. */
export function resolveAvatarUrl(url) {
  if (!url || typeof url !== "string") return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${SERVER_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** Initials for avatar fallbacks: "Alex Morgan" → "AM". */
export function initials(name = "") {
  return (
    name
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "S"
  );
}
