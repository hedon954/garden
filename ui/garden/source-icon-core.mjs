/**
 * Pure URL-to-site-icon helpers safe for client islands (zero parser dependencies).
 */

// Common two-part public suffixes; enough for a fallback letter.
const SECOND_LEVEL = new Set(["co", "com", "net", "org", "gov", "edu", "ac", "or", "ne", "go", "gob", "nic"]);

export function sourceHost(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./u, "");
  } catch {
    return "";
  }
}

/** The main label of the registrable domain: en.wikipedia.org -> wikipedia. */
export function registrableLabel(host) {
  const parts = String(host ?? "").toLowerCase().replace(/^www\./u, "").split(".").filter(Boolean);
  if (parts.length < 2) return parts[0] ?? "";
  if (/^\d+$/u.test(parts.at(-1))) return parts[0]; // IP address
  const last = parts.at(-1);
  const second = parts.at(-2);
  if (parts.length >= 3 && last.length === 2 && SECOND_LEVEL.has(second)) return parts.at(-3);
  return second;
}

export function sourceLetter(host) {
  const label = registrableLabel(host);
  return label ? [...label][0].toUpperCase() : "·";
}

/** { src } when there is an image, else { letter }. The fetched favicon wins over an author icon. */
export function sourceIcon(url, favicons, explicit) {
  const host = sourceHost(url);
  const fetched = favicons?.[host];
  const src = (typeof fetched === "string" ? fetched : fetched?.file) || (typeof explicit === "string" && explicit ? explicit : "");
  return src ? { src } : { letter: sourceLetter(host) };
}
