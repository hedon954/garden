/** GoatCounter site origin, count endpoint, and public counter URLs. */

export const GOATCOUNTER_SCRIPT = "https://gc.zgo.at/count.js";

/** Site origin such as https://example.goatcounter.com, or empty when unset/invalid. */
export function goatcounterEndpoint(value) {
  const raw = String(value ?? "").trim().replace(/\/+$/u, "");
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    if (url.username || url.password) return "";
    return url.origin;
  } catch {
    return "";
  }
}

export function goatcounterCountUrl(endpoint) {
  const origin = goatcounterEndpoint(endpoint);
  return origin ? `${origin}/count` : "";
}

/** Path GoatCounter should record: canonical article path when present. */
export function goatcounterPath(canonicalHref, fallbackPath = "/") {
  const fallback = normalizePath(fallbackPath);
  if (!canonicalHref) return fallback;
  try {
    const url = new URL(canonicalHref, "https://example.invalid");
    return normalizePath(url.pathname);
  } catch {
    return fallback;
  }
}

/**
 * Public JSON counter for one path.
 * GoatCounter expects the path to keep its leading slash, so `/blog/a` becomes
 * `/counter//blog/a.json`.
 */
export function goatcounterCounterJsonUrl(endpoint, path) {
  const origin = goatcounterEndpoint(endpoint);
  if (!origin) return "";
  return `${origin}/counter/${normalizePath(path)}.json`;
}

export function goatcounterCountText(payload) {
  if (!payload || typeof payload !== "object") return "";
  const count = payload.count;
  return typeof count === "string" && count.trim() ? count.trim() : "";
}

function normalizePath(path) {
  const raw = String(path ?? "").trim() || "/";
  const withSlash = raw.startsWith("/") ? raw : `/${raw}`;
  return withSlash.replace(/\/{2,}/gu, "/") || "/";
}
