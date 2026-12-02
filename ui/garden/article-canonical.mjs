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
