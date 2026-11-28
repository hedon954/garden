/**
 * Where a post's local files live.
 *
 * `content/posts/redis/redis-datatype.md` keeps its pictures, data files and
 * downloads in `content/assets/redis/redis-datatype/`. `assets` in
 * site.config.yaml changes the root; omitted, it is `content/assets`.
 * A directory that still sits beside the Markdown file is accepted so older
 * posts keep building.
 */

export const DEFAULT_ASSETS_DIR = "content/assets";

const isExternal = (value) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//iu.test(value) || /^[a-z][a-z0-9+.-]*:/iu.test(value);

/** `{ dir }` or `{ error }` for the `assets` value in site.config.yaml. */
export function parseAssetsDir(value) {
  if (typeof value !== "string" || !value.trim()) return { error: "assets 必须是相对站点根目录的路径" };
  const text = value.trim().replaceAll("\\", "/");
  if (text.startsWith("/") || /^[a-zA-Z]:/u.test(text)) return { error: "assets 必须是相对站点根目录的路径" };
  const segments = [];
  for (const segment of text.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") return { error: "assets 不能包含 .." };
    segments.push(segment);
  }
  if (!segments.length) return { error: "assets 不能为空" };
  return { dir: segments.join("/") };
}

/** Config object from site.config.yaml. Missing `assets` uses the default. */
export function assetsDirFromConfig(config) {
  if (config == null || config.assets == null || config.assets === "") return { dir: DEFAULT_ASSETS_DIR };
  return parseAssetsDir(String(config.assets));
}

/** A site.config.yaml document. A missing or unreadable `assets` line uses the default. */
export function assetsDirFromText(text) {
  const match = /^assets:\s*([^\n#]*)$/mu.exec(String(text ?? ""));
  if (!match) return DEFAULT_ASSETS_DIR;
  let raw = match[1].trim();
  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) raw = raw.slice(1, -1);
  const parsed = raw ? parseAssetsDir(raw) : { dir: DEFAULT_ASSETS_DIR };
  return parsed.dir ?? DEFAULT_ASSETS_DIR;
}

/**
 * The post path under `content/posts/`, plus enough of the original spelling
 * to put a resolved path back into that spelling.
 * `posts/redis/note.md`, `content/posts/redis/note.md` and
 * `/site/content/posts/redis/note.md` all share the mirror `redis/note`.
 */
function analyzePost(markdownPath) {
  const raw = String(markdownPath ?? "").replaceAll("\\", "/");
  if (!raw.endsWith(".md")) return null;
  const marker = "/content/posts/";
  const absoluteAt = raw.lastIndexOf(marker);
  let rest = "";
  let absolute = false;
  let prefix = "";
  let contentRelative = false;
  if (raw.startsWith("/") && absoluteAt >= 0) {
    absolute = true;
    prefix = raw.slice(0, absoluteAt);
    rest = raw.slice(absoluteAt + marker.length, -3);
  } else if (raw.startsWith("content/posts/")) {
    rest = raw.slice("content/posts/".length, -3);
  } else if (raw.startsWith("posts/")) {
    contentRelative = true;
    rest = raw.slice("posts/".length, -3);
  } else {
    return null;
  }
  if (!rest || rest.split("/").some((segment) => !segment || segment === "." || segment === "..")) return null;
  return { rest, absolute, prefix, contentRelative };
}

function mapBack(sitePath, analyzed) {
  if (!analyzed) return sitePath;
  if (analyzed.absolute) return `${analyzed.prefix}/${sitePath}`.replace(/\/{2,}/gu, "/");
  if (analyzed.contentRelative && sitePath.startsWith("content/")) return sitePath.slice("content/".length);
  return sitePath;
}

/** Site-relative directory for this post's files, such as `content/assets/redis/note`. */
export function postAssetDirectory(markdownPath, assetsDir = DEFAULT_ASSETS_DIR) {
  const analyzed = analyzePost(markdownPath);
  const parsed = parseAssetsDir(assetsDir || DEFAULT_ASSETS_DIR);
  if (!analyzed || parsed.error) return null;
  return `${parsed.dir}/${analyzed.rest}`;
}

/** Site-relative legacy directory beside the Markdown file: `content/posts/redis/note`. */
export function postLegacyDirectory(markdownPath) {
  const analyzed = analyzePost(markdownPath);
  if (!analyzed) return null;
  return `content/posts/${analyzed.rest}`;
}

function resolveSitePath(directory, relative) {
  const segments = directory ? directory.split("/") : [];
  for (const segment of relative.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") {
      if (!segments.length) return { error: "路径越出了站点" };
      segments.pop();
    } else {
      segments.push(segment);
    }
  }
  const path = segments.join("/");
  if (!path) return { error: "路径不能为空" };
  return { path };
}

const isInsideDir = (file, directory) => file.startsWith(`${directory}/`);

/**
 * Resolves a path written in a post. The file must land in that post's
 * attachment directory, or in the legacy directory next to the Markdown file.
 * `markdownPath` may be absolute, site-relative (`content/posts/...`) or
 * content-relative (`posts/...`). Returns `{ path }` in the same spelling, or `{ error }`.
 */
export function resolveSidecarPath(markdownPath, relative, assetsDir = DEFAULT_ASSETS_DIR) {
  if (typeof relative !== "string" || !relative.trim()) return { error: "路径不能为空" };
  const value = relative.trim().replaceAll("\\", "/");
  if (isExternal(value) || value.startsWith("/")) return { error: "只能使用这篇稿附件目录里的相对路径" };
  const analyzed = analyzePost(markdownPath);
  if (!analyzed) return { error: "稿件路径必须是 content/posts 下的 .md" };
  const parsed = parseAssetsDir(assetsDir || DEFAULT_ASSETS_DIR);
  if (parsed.error) return { error: parsed.error };
  const postDir = `content/posts/${analyzed.rest}`;
  const resolved = resolveSitePath(postDir.slice(0, postDir.lastIndexOf("/")), value);
  if (resolved.error) return resolved;
  const assetDir = `${parsed.dir}/${analyzed.rest}`;
  const legacyDir = `content/posts/${analyzed.rest}`;
  if (!isInsideDir(resolved.path, assetDir) && !isInsideDir(resolved.path, legacyDir)) {
    return { error: `只能使用附件目录 ${assetDir}/ 里的文件` };
  }
  return { path: mapBack(resolved.path, analyzed) };
}
