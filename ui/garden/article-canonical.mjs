/**
 * One public address per article. Column routes reuse the blog URL so crawlers
 * do not see two originals. The trailing slash follows the same switch as
 * every other site link.
 */
import { trailingSlashEnabled, withTrailingSlash } from "./site-href.mjs";

export function articleCanonical(postPath, origin, trailing = trailingSlashEnabled()) {
  const slug = String(postPath ?? "").replace(/^\/+|\/+$/gu, "");
  const base = String(origin ?? "").replace(/\/+$/gu, "");
  return `${base}${withTrailingSlash(`/blog/${slug}`, trailing)}`;
}

/**
 * Giscus discussion term for one article. Matches giscus client.js pathname
 * mapping (`pathname.substring(1)`), so existing blog discussions keep working
 * when column pages load the same term.
 */
export function giscusDiscussionTerm(canonicalHref) {
  try {
    const pathname = new URL(canonicalHref, "https://example.invalid").pathname;
    return pathname.length < 2 ? "index" : pathname.substring(1).replace(/\.\w+$/u, "");
  } catch {
    return "";
  }
}
