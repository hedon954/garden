import { rewriteArticleMedia } from "../ui/garden/article-assets.mjs";
import { mapNativeScenes } from "../ui/compose/scenes.mjs";
import { parseCompose } from "../ui/compose/index.mjs";
import { looksLikePlayCompose } from "../ui/compose/dil.mjs";
import crypto from "node:crypto";
import fs from "node:fs";

// Preserve mtimes of unchanged generated output to avoid dev reload storms.
function writeChanged(file, value) {
  const next = Buffer.isBuffer(value) ? value : Buffer.from(value);
  if (fs.existsSync(file) && fs.readFileSync(file).equals(next)) return;
  fs.writeFileSync(file, next);
}

import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { marked } from "marked";
import { parse as parseYaml } from "yaml";
import { canonicalSiteDate } from "./site-date.mjs";
import { contentForFeed, contentToSearchText, transformUiContent } from "../ui/core/transform.mjs";
import { countDemoWords } from "../ui/garden/word-count.mjs";
import { referenceDomain } from "../ui/garden/references.mjs";
import { linkAssetsForRender } from "./link-assets.mjs";
import { cardUrls } from "../ui/garden/markdown-links.mjs";
import { configuredSiteAddress } from "../ui/garden/same-site.mjs";
import { resolveBrand } from "./brand.mjs";
import { imageSources, readImageCache, sizeFromBytes } from "./image-sizes.mjs";
import { buildFullIndex, buildHandbookFullIndex, buildHandbookSearchIndex, buildSearchIndex } from "../ui/garden/search-index.mjs";
import { coverImageSet, loadSharp } from "./cover-images.mjs";
import { readFileSizeCache } from "./file-sizes.mjs";
import { previewDocument, previewFileName, renderFilePreview } from "./file-preview.mjs";
import { ensureExcalidrawSvg, isExcalidrawPath } from "./excalidraw.mjs";
import { embedExcalidrawImages, embedExcalidrawImgTags } from "../ui/garden/excalidraw-inline.mjs";
import { parseGardenInfo, scanFences } from "../ui/garden/parse.mjs";
import { checkGardenMarkdown } from "../ui/garden/check.mjs";
import {
  fileIcon,
  fileName,
  formatLabel,
  isRemoteSrc,
  previewKind,
  maskHtmlComments,
  readFileProps,
} from "../ui/garden/file-block.mjs";
import { assetsDirFromConfig, postAssetDirectory, postLegacyDirectory } from "../ui/garden/asset-dir.mjs";
import { resolveRepoFile } from "../ui/garden/file-paths.mjs";
import { trailingSlashEnabled, withTrailingSlash } from "../ui/garden/site-href.mjs";

const gardenPackageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Column status is a framework enum. Older sites wrote the Chinese label, so map those too. */
const COLUMN_STATUS = { ongoing: "ongoing", completed: "completed", default: "default", 持续更新: "default", 连载中: "ongoing", 更新中: "ongoing", 已完结: "completed", 完结: "completed" };
function columnStatusOf(raw) {
  if (raw === undefined) return "default";
  const key = raw.trim().toLowerCase();
  return Object.hasOwn(COLUMN_STATUS, key) ? COLUMN_STATUS[key] : raw.trim();
}

function resolveSiteRoot() {
  if (process.env.GARDEN_SITE) return path.resolve(process.env.GARDEN_SITE);
  const yaml = path.join(process.cwd(), "site.config.yaml");
  if (fs.existsSync(yaml)) return path.dirname(fs.realpathSync(yaml));
  return process.cwd();
}

const root = resolveSiteRoot();
const contentRoot = path.join(root, "content");
const siteConfigPath = path.join(root, "site.config.yaml");
const columnsConfigPath = path.join(contentRoot, "columns.yaml");
const siteConfig = parseYaml(fs.readFileSync(siteConfigPath, "utf8"));
const assetsConfig = assetsDirFromConfig(siteConfig);
if (assetsConfig.error) {
  console.error(`site.config.yaml: ${assetsConfig.error}`);
  process.exit(1);
}
const assetsDir = assetsConfig.dir;
const generatedMediaRoot = path.join(root, "public", "media");
const gardenDir = path.join(root, ".garden");
const output = path.join(gardenDir, "generated-content.ts");
const postBodiesOutput = path.join(gardenDir, "generated-post-bodies.ts");
const handbookBodiesOutput = path.join(gardenDir, "generated-handbook-bodies.ts");
const siteConfigOutput = path.join(gardenDir, "site-config.ts");
const omitContent = (entry) => {
  const rest = { ...entry };
  delete rest.content;
  return rest;
};
const includeDrafts = process.env.CONTENT_INCLUDE_DRAFTS === "1";
const gardenMode = process.env.GARDEN_MODE === "docs" ? "docs" : "blog";
// Local preview shows broken ui blocks as error cards; public builds fail on them.
const uiMode = includeDrafts || process.env.GARDEN_CONTENT_MODE === "preview" ? "preview" : "publish";
const now = Date.now();
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/u, "");
let previewIconCache;
/** The site's base-path-aware icon for file previews, so they never fall back to /favicon.ico. */
const previewIcon = () => (previewIconCache ??= resolveBrand(root, siteConfig, basePath, () => {}).favicon ?? "");
const siteUrl = (siteConfig.url ?? process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com")
  .replace(/\/+$/u, "");
const publicBaseUrl = basePath && !siteUrl.endsWith(basePath)
  ? `${siteUrl}${basePath}`
  : siteUrl;
// Full URLs to this address are internal links: no new tab, no card.
const siteAddress = configuredSiteAddress(siteConfig, process.env);
const siteName = process.env.SITE_NAME ?? siteConfig.name;
const siteDescription = process.env.SITE_DESCRIPTION ?? siteConfig.description;
const siteLang = /^en/iu.test(String(siteConfig.locale ?? "")) ? "en" : "zh";

const fail = (sourcePath, message) => {
  throw new Error(`${sourcePath}: ${message}`);
};

const requireString = (data, key, sourcePath) => {
  const value = data[key];
  if (typeof value !== "string" || !value.trim()) {
    fail(sourcePath, `front matter 缺少有效的 ${key}`);
  }
  return value.trim();
};

const optionalString = (data, key, sourcePath) => {
  const value = data[key];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") fail(sourcePath, `${key} 必须是字符串`);
  return value.trim();
};

const normalizeDate = (value, key, sourcePath) => {
  const canonical = canonicalSiteDate(value);
  if (!canonical) {
    fail(sourcePath, `${key} 必须是有效日期，例如 2026-09-18 14:39:00`);
  }
  return canonical;
};

const normalizeReferences = (value, sourcePath) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) fail(sourcePath, "references 必须是数组");
  const references = value.map((item, index) => {
    const where = `references[${index}]`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      fail(sourcePath, `${where} 必须是包含 title 的对象`);
    }
    for (const key of Object.keys(item)) {
      if (key !== "title" && key !== "url") {
        fail(sourcePath, `${where} 不支持 ${key}`);
      }
    }
    if (typeof item.title !== "string" || !item.title.trim()) {
      fail(sourcePath, `${where} 缺少有效的 title`);
    }
    const title = item.title.trim();
    if (item.url === undefined || item.url === null || item.url === "") {
      return { title };
    }
    if (typeof item.url !== "string") fail(sourcePath, `${where}.url 必须是字符串`);
    const url = item.url.trim();
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      fail(sourcePath, `${where}.url 必须是 http 或 https 链接`);
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      fail(sourcePath, `${where}.url 必须是 http 或 https 链接`);
    }
    const domain = referenceDomain(url);
    return domain ? { title, url, domain } : { title, url };
  });
  return references.length ? references : undefined;
};

const isExternalAsset = (value) =>
  /^(?:[a-z]+:)?\/\//i.test(value) ||
  value.startsWith("/") ||
  value.startsWith("data:") ||
  value.startsWith("#");

const assetCache = new Map();
/** Published URL → original file and its copy, for making resized covers later. */
const assetFiles = new Map();

function locateLocalAsset(value, markdownPath, sourcePath, options = {}) {
  if (!value || isExternalAsset(value)) return null;
  const baseDir = options.baseDir ?? path.dirname(markdownPath);
  const allowedRoot = options.allowedRoot ?? contentRoot;
  const [assetPath, suffix = ""] = value.split(/(?=[?#])/u, 2);
  const decodedPath = decodeURIComponent(assetPath.replace(/^<|>$/g, ""));
  let absoluteSource = path.resolve(baseDir, decodedPath);
  if (options.confineTo?.length) {
    const inside = (file) => options.confineTo.some((directory) => {
      const relative = path.relative(directory, file);
      return relative && !relative.startsWith("..") && !path.isAbsolute(relative);
    });
    // `guide.md` is the file in this post's attachment directory. A path that
    // already lands there, such as `../assets/<post>/guide.md`, is unchanged.
    if (!inside(absoluteSource)) {
      const resolved = resolveRepoFile(decodedPath, markdownPath, allowedRoot, options.assetsDir ?? assetsDir);
      if (resolved.path && inside(resolved.path)) absoluteSource = resolved.path;
    }
    const siteRelative = path.relative(root, absoluteSource);
    if (!siteRelative || siteRelative.startsWith("..") || path.isAbsolute(siteRelative) || !inside(absoluteSource)) {
      const where = options.outsideMessage ?? "本地文件必须放在这篇稿的附件目录里：";
      fail(sourcePath, `${where}${value}`);
    }
  } else {
    const relativeToRoot = path.relative(allowedRoot, absoluteSource);
    if (relativeToRoot.startsWith("..") || path.isAbsolute(relativeToRoot)) {
      fail(sourcePath, options.missingMessage ?? `找不到本地媒体文件 ${value}`);
    }
  }
  // Published copies always land under public/media. A handbook file lives in the
  // engine tree, outside the docs site root, so a root-relative path would be
  // `../../docs/handbook/...` and path.join would write it next to media/.
  let relativeSource = path.relative(contentRoot, absoluteSource);
  if (relativeSource.startsWith("..") || path.isAbsolute(relativeSource)) {
    const fromAllowed = path.relative(allowedRoot, absoluteSource);
    relativeSource = fromAllowed.startsWith("..") || path.isAbsolute(fromAllowed)
      ? path.relative(root, absoluteSource)
      : fromAllowed;
  }
  if (relativeSource.split(path.sep).includes("..") || path.isAbsolute(relativeSource)) {
    fail(sourcePath, options.missingMessage ?? `找不到本地媒体文件 ${value}`);
  }
  return { absoluteSource, relativeSource, decodedPath, suffix, mediaPrefix: options.mediaPrefix ?? "" };
}

/** Absolute directories a post may read local files from. */
function postAttachmentDirs(markdownPath) {
  const siteRel = path.relative(root, markdownPath).split(path.sep).join("/");
  const asset = postAssetDirectory(siteRel, assetsDir);
  const legacy = postLegacyDirectory(siteRel);
  if (!asset) return null;
  return [path.resolve(root, asset), legacy ? path.resolve(root, legacy) : ""].filter(Boolean);
}

/** Export the sibling flat SVG and return its text. The page inlines this; it is not an image URL. */
function readExportedSvg(value, markdownPath, sourcePath, options = {}) {
  const located = locateLocalAsset(value, markdownPath, sourcePath, options);
  if (!located || !isExcalidrawPath(located.decodedPath)) {
    fail(sourcePath, `找不到 Excalidraw 源文件 ${value}`);
  }
  try {
    const svgPath = ensureExcalidrawSvg(located.absoluteSource);
    return fs.readFileSync(svgPath, "utf8");
  } catch (error) {
    fail(sourcePath, error instanceof Error ? error.message : String(error));
  }
}

function copyLocalAsset(value, markdownPath, sourcePath, options = {}) {
  const located = locateLocalAsset(value, markdownPath, sourcePath, options);
  if (!located) return value;
  const { absoluteSource, relativeSource, suffix, mediaPrefix } = located;

  if (!fs.existsSync(absoluteSource) || !fs.statSync(absoluteSource).isFile()) {
    fail(sourcePath, options.missingMessage ?? `找不到本地媒体文件 ${value}`);
  }

  if (!assetCache.has(absoluteSource)) {
    const extension = path.extname(relativeSource);
    const stem = relativeSource.slice(0, Math.max(0, relativeSource.length - extension.length));
    const prefixedStem = mediaPrefix ? path.join(mediaPrefix, stem) : stem;
    const safeRelative = `${prefixedStem
      .split(path.sep)
      .map((segment) => segment.replace(/[^\w\u3400-\u9fff.-]+/gu, "-"))
      .join(path.sep)}${extension.toLowerCase()}`;
    const destination = path.join(generatedMediaRoot, safeRelative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    writeChanged(destination, fs.readFileSync(absoluteSource));
    const url = `${basePath}/media/${safeRelative.split(path.sep).map(encodeURIComponent).join("/")}`;
    assetCache.set(absoluteSource, url);
    assetFiles.set(url, { source: absoluteSource, destination });
  }

  return `${assetCache.get(absoluteSource)}${suffix}`;
}

function rewriteMarkdownAssets(content, markdownPath, sourcePath, options = {}) {
  // `![alt](<a b (1).png>)` keeps its angle brackets: without them the space
  // and the parentheses would no longer be one destination.
  // `.excalidraw` images stay in the source until the AST embed below, which
  // swaps them for the inline SVG instead of an image URL.
  const withAssets = rewriteArticleMedia(content, src =>
    isExcalidrawPath(src) ? src : copyLocalAsset(src, markdownPath, sourcePath, options),
  );

  const read = (url) => readExportedSvg(url, markdownPath, sourcePath, options);
  return embedExcalidrawImgTags(embedExcalidrawImages(withAssets, read), read);
}

const remoteFileSizes = readFileSizeCache(root).files;

/** One file of a `Compose file` fence, resolved for the page. */
function resolveFileEntry(file, markdownPath, sourcePath, options = {}) {
  const allowedRoot = options.allowedRoot ?? contentRoot;
  const assetOptions = options.assetOptions ?? {};
  const src = file.src;
  const name = fileName(src);
  const lang = options.lang ?? siteLang;
  const entry = {
    name,
    title: file.title || name,
    ...(file.note ? { note: file.note } : {}),
    format: formatLabel(src, lang),
    icon: fileIcon(src),
  };
  if (isRemoteSrc(src)) {
    const size = remoteFileSizes[src]?.size;
    return { ...entry, url: src, remote: true, preview: "", ...(size > 0 ? { size } : {}) };
  }
  if (src.startsWith("/")) {
    // A site path: served as is, download only.
    const file = path.join(root, "public", src.split(/[?#]/u, 1)[0]);
    const size = fs.existsSync(file) && fs.statSync(file).isFile() ? fs.statSync(file).size : 0;
    return { ...entry, url: `${basePath}${src}`, remote: false, preview: "", ...(size > 0 ? { size } : {}) };
  }
  const resolved = resolveRepoFile(src, markdownPath, allowedRoot, options.assetsDir ?? assetsDir);
  if (resolved.error) fail(sourcePath, `Compose file：${resolved.error}`);
  const missingMessage = `Compose file 找不到 ${src}；src 相对这篇 Markdown，文件要在这篇稿的附件目录里`;
  if (!fs.existsSync(resolved.path) || !fs.statSync(resolved.path).isFile()) fail(sourcePath, missingMessage);
  const url = copyLocalAsset(src, markdownPath, sourcePath, { ...assetOptions, missingMessage });
  const preview = previewKind(src, { remote: false });
  const next = { ...entry, url, size: fs.statSync(resolved.path).size, remote: false, preview };
  if (preview === "md") {
    // Rendered now into its own file next to the copy; the page only links to it and the
    // preview fetches it on demand. Images next to the Markdown file are copied too.
    const { content } = matter(fs.readFileSync(resolved.path, "utf8"));
    const html = renderFilePreview(rewriteMarkdownAssets(content.trim(), resolved.path, sourcePath, assetOptions), { lang });
    const { destination } = assetFiles.get(url.split(/[?#]/u, 1)[0]);
    writeChanged(previewFileName(destination), previewDocument(html, { title: entry.title, lang, icon: previewIcon() }));
    next.previewSrc = previewFileName(url.split(/[?#]/u, 1)[0]);
  }
  return next;
}

/**
 * `Compose file` fences: resolve every src next to the Markdown file, copy repo
 * files to the public folder, and replace the YAML with `resolved:` data the
 * page renders without reading the file system.
 */
function rewriteComposeFiles(content, markdownPath, sourcePath, options) {
  const fences = scanFences(maskHtmlComments(content)).filter(fence => parseGardenInfo(fence.info)?.name === "compose" && !fence.unclosed);
  const lines = content.split("\n");
  for (const fence of [...fences].reverse()) {
    const scenes = [];
    if (looksLikePlayCompose(fence.body)) mapNativeScenes(fence.body, source => {scenes.push(parseCompose(source));return source;});
    else scenes.push(parseCompose(fence.body));
    const parsed = {ok:scenes.every(scene=>scene.ok),doc:{nodes:scenes.flatMap(scene=>scene.doc?.nodes??[])}};
    if (!parsed.ok) continue; // Existing authoritative check reports syntax diagnostics.
    const files = [];
    const walk = nodes => { for (const node of nodes) { if (node.type === "feature" && node.name === "file") files.push(node); if (node.children) walk(node.children); } };
    walk(parsed.doc.nodes);
    if (!files.length) continue;
    let body = fence.body;
    for (const node of files) {
      if (node.props.resolved) fail(sourcePath, `第 ${fence.line} 行 Compose file：resolved 由构建生成，不要手写`);
      const read = readFileProps(node.props);
      if (read.errors.length) fail(sourcePath, read.errors.join("；"));
      const resolved = {layout:read.layout,...(read.title?{title:read.title}:{}),files:read.files.map(file=>resolveFileEntry(file,markdownPath,sourcePath,options)),source:node.written};
      const replacement = `<file resolved="${encodeURIComponent(JSON.stringify(resolved))}"/>`;
      body = body.replace(node.written, replacement);
    }
    const indent = " ".repeat(fence.indent);
    lines.splice(fence.line-1,fence.endLine-fence.line+1,`${indent}${fence.marker}${fence.info}`,body.trimEnd(),`${indent}${fence.marker}`);
  }
  return lines.join("\n");
}

function rewriteFileFences(content, markdownPath, sourcePath, options={}) {
  return rewriteComposeFiles(content,markdownPath,sourcePath,options);
}

function rewriteUiFences(content, markdownPath, sourcePath, lineOffset, assetOptions = {}) {
  const { content: transformed, errors } = transformUiContent(content, {
    mode: uiMode,
    markdownPath: sourcePath.split(path.sep).join("/"),
    lineOffset,
    readData: (src) => {
      const absolute = path.resolve(path.dirname(markdownPath), src);
      return fs.existsSync(absolute) && fs.statSync(absolute).isFile() ? fs.readFileSync(absolute, "utf8") : undefined;
    },
    assetsDir: assetOptions.assetsDir ?? assetsDir,
    resolveAsset: (_sidecarPath, written) => copyLocalAsset(written, markdownPath, sourcePath, assetOptions),
  });
  if (errors.length) {
    fail(
      sourcePath,
      `ui 块没有通过检查：\n${errors.map((item) => `  第 ${item.line} 行 ${item.code}：${item.message}`).join("\n")}\n修好后再发布；可以运行 npx garden ui check ${path.join("content", sourcePath)} 拿到修复提示词。`,
    );
  }
  return transformed;
}

function validateAndNormalize(data, content, markdownPath, kind, sourcePath, lineOffset = 0) {
  const title = requireString(data, "title", sourcePath);
  const slug = path.basename(markdownPath, ".md");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)) {
    fail(sourcePath, "文件名只能包含小写字母、数字和连字符");
  }
  if (data.slug !== undefined) {
    fail(sourcePath, "不要写 slug，文件名就是标识");
  }

  const date = normalizeDate(data.date, "date", sourcePath);
  const updated = data.updated
    ? normalizeDate(data.updated, "updated", sourcePath)
    : undefined;
  const publishAt = data.publishAt
    ? normalizeDate(data.publishAt, "publishAt", sourcePath)
    : undefined;
  if (data.tags && !Array.isArray(data.tags)) fail(sourcePath, "tags 必须是数组");
  if (data.pinned !== undefined && typeof data.pinned !== "boolean") {
    fail(sourcePath, "pinned 必须是布尔值");
  }
  if (data.draft !== undefined && typeof data.draft !== "boolean") {
    fail(sourcePath, "draft 必须是布尔值");
  }
  if (data.numbering !== undefined && typeof data.numbering !== "boolean") {
    fail(sourcePath, "numbering 必须是布尔值");
  }

  if (kind === "post") {
    const description = optionalString(data, "description", sourcePath);
    // An explicit blank is intentional: never replace it with an excerpt from the body.
    if (!description) data.description = "";
  }

  const publishTime = Date.parse(publishAt ?? date);
  if (!includeDrafts && (data.draft === true || publishTime > now)) return null;
  const cover = optionalString(data, "cover", sourcePath);
  delete data.cover;
  delete data.coverAlt;
  // Older posts may still carry `topic:`; it is no longer used.
  delete data.topic;
  const references = normalizeReferences(data.references, sourcePath);
  delete data.references;

  return {
    ...data,
    references,
    title,
    slug,
    path: kind === "post"
      ? sourcePath.replace(/^posts\//u, "").replace(/\.md$/u, "")
      : slug,
    date,
    updated,
    publishAt,
    kind,
    draft: Boolean(data.draft),
    sourcePath,
    cover: cover
      ? copyLocalAsset(cover, markdownPath, sourcePath, {
          baseDir: path.join(contentRoot, "covers"),
          missingMessage: `找不到封面 ${cover}；本地路径相对 content/covers`,
        })
      : undefined,
    columnCover: data.columnCover
      ? copyLocalAsset(data.columnCover, markdownPath, sourcePath)
      : undefined,
    content: (() => {
      const confineTo = postAttachmentDirs(markdownPath);
      const attachment = confineTo
        ? {
            assetsDir,
            confineTo,
            outsideMessage: `本地文件必须放在 ${path.relative(root, confineTo[0]).split(path.sep).join("/")}/：`,
          }
        : {};
      return rewriteFileFences(
        rewriteMarkdownAssets(
          rewriteUiFences(content.trim(), markdownPath, sourcePath, lineOffset + leadingLines(content), attachment),
          markdownPath,
          sourcePath,
          attachment,
        ),
        markdownPath,
        sourcePath,
        { lang: siteLang, assetOptions: attachment },
      );
    })(),
  };
}

const leadingLines = (content) => (/^\s*/u.exec(content)?.[0].match(/\n/gu) ?? []).length;

function readMarkdownTree(directory, kind) {
  if (!fs.existsSync(directory)) return [];

  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    // `post.md` + `post/` is the post's own folder of files (Compose resources and files):
    // Markdown inside it is a file to download or preview, not another post.
    if (entry.isDirectory()) return fs.existsSync(`${fullPath}.md`) ? [] : readMarkdownTree(fullPath, kind);
    if (!entry.name.endsWith(".md")) return [];

    const raw = fs.readFileSync(fullPath, "utf8");
    const parsed = matter(raw, {
      engines: {
        yaml: {
          parse: (input) => parseYaml(input) ?? {},
        },
      },
    });
    const sourcePath = path.relative(contentRoot, fullPath);
    const frontMatterLines = raw.slice(0, raw.length - parsed.content.length).split("\n").length - 1;
    const normalized = validateAndNormalize(
      parsed.data,
      parsed.content,
      fullPath,
      kind,
      sourcePath,
      frontMatterLines,
    );
    return normalized ? [normalized] : [];
  });
}

function assertUnique(items, keyFor, label) {
  const seen = new Map();
  for (const item of items) {
    const key = keyFor(item);
    const previous = seen.get(key);
    if (previous) {
      throw new Error(`${label} "${key}" 重复：${previous} 与 ${item.sourcePath}`);
    }
    seen.set(key, item.sourcePath);
  }
}

function normalizePostReference(value, sourcePath) {
  if (typeof value !== "string" || !value.trim()) {
    fail(sourcePath, "posts 中的引用必须是非空字符串。");
  }
  const raw = value.trim().replaceAll("\\", "/");
  const relativePath = raw
    .replace(/^(?:content\/)?posts\//u, "")
    .replace(/\.md$/u, "");
  if (
    relativePath.startsWith("/") ||
    relativePath.split("/").some((segment) => segment === ".." || segment === ".")
  ) {
    fail(sourcePath, `博文引用 ${value} 不能越出 content/posts。`);
  }
  return { raw, relativePath };
}

function readColumnReferences(posts) {
  if (!fs.existsSync(columnsConfigPath)) return [];
  let config;
  try {
    config = parseYaml(fs.readFileSync(columnsConfigPath, "utf8"));
  } catch {
    fail("content/columns.yaml", "不是有效的 YAML。");
  }
  if (!Array.isArray(config.columns)) fail("content/columns.yaml", "columns 必须是数组。");
  const postsBySlug = new Map(posts.map((post) => [post.slug, post]));
  const postsByPath = new Map(
    posts.map((post) => [
      post.sourcePath.replace(/^posts\//u, "").replace(/\.md$/u, ""),
      post,
    ]),
  );
  const seenColumns = new Set();
  return config.columns.flatMap((column, index) => {
    const sourcePath = `columns.yaml#columns[${index}]`;
    if (!column || typeof column !== "object") fail(sourcePath, "专栏配置必须是对象。");
    const value = column;
    const slug = requireString(value, "slug", sourcePath);
    const title = requireString(value, "title", sourcePath);
    const description = requireString(value, "description", sourcePath);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)) {
      fail(sourcePath, "slug 只能包含小写字母、数字和连字符。");
    }
    if (seenColumns.has(slug)) fail(sourcePath, `专栏 slug ${slug} 重复。`);
    seenColumns.add(slug);
    if (!Array.isArray(value.posts) || !value.posts.every((entry) => typeof entry === "string")) {
      fail(sourcePath, "posts 必须是博文相对路径数组。");
    }
    const referenced = new Set();
    return value.posts.map((postReference, order) => {
      const { raw, relativePath } = normalizePostReference(postReference, sourcePath);
      const post = postsByPath.get(relativePath) ?? postsBySlug.get(raw);
      if (!post) fail(sourcePath, `引用的博文 ${postReference} 不存在。`);
      if (referenced.has(post.path)) {
        fail(sourcePath, `博文 ${postReference} 在同一专栏中重复。`);
      }
      referenced.add(post.path);
      return {
        ...post,
        kind: "column",
        column: slug,
        columnTitle: title,
        columnDescription: description,
        columnStatus: columnStatusOf(optionalString(value, "status", sourcePath)),
        columnCover: optionalString(value, "cover", sourcePath),
        columnCoverAlt: optionalString(value, "coverAlt", sourcePath),
        order: order + 1,
      };
    });
  });
}

const handbookRoot = path.join(gardenPackageRoot, "docs", "handbook");

function readHandbookDocs() {
  if (!fs.existsSync(handbookRoot)) return [];
  const assetOptions = { allowedRoot: handbookRoot, mediaPrefix: "garden-docs" };
  const fileOptions = { allowedRoot: handbookRoot, assetOptions };

  function walk(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(fullPath);
      if (!entry.name.endsWith(".md")) return [];

      const raw = fs.readFileSync(fullPath, "utf8");
      const parsed = matter(raw, {
        engines: {
          yaml: {
            parse: (input) => parseYaml(input) ?? {},
          },
        },
      });
      // Sidecar Markdown attachments (such as docs/handbook/components/file/checklist.md)
      // do not carry handbook front matter (`section`) and are served as downloadable files.
      if (!parsed.data || typeof parsed.data.section !== "string") return [];
      const relativeMd = path.relative(handbookRoot, fullPath).split(path.sep).join("/");
      const sourcePath = `docs/handbook/${relativeMd}`;
      const docPath = relativeMd
        .replace(/(?:^|\/)index\.md$/u, (match) => (match.startsWith("/") ? "" : "index"))
        .replace(/\.md$/u, "");
      const slug = path.basename(fullPath, ".md");
      const frontMatterLines = raw.slice(0, raw.length - parsed.content.length).split("\n").length - 1;
      const title = requireString(parsed.data, "title", sourcePath);
      const description = requireString(parsed.data, "description", sourcePath);
      const section = requireString(parsed.data, "section", sourcePath);
      const navTitle = optionalString(parsed.data, "navTitle", sourcePath);
      const navIcon = optionalString(parsed.data, "navIcon", sourcePath);
      const badge = optionalString(parsed.data, "badge", sourcePath);
      const order = typeof parsed.data.order === "number" ? parsed.data.order : 999;
      const references = normalizeReferences(parsed.data.references, sourcePath);

      const diagnostics = checkGardenMarkdown(parsed.content.trim(), { title });
      const blocking = diagnostics.filter((item) => item.severity === "error");
      if (blocking.length) {
        fail(
          sourcePath,
          blocking.map((item) => `第 ${item.line + frontMatterLines} 行 ${item.code}：${item.message}`).join("；"),
        );
      }

      const docLang = docPath === "en" || docPath.startsWith("en/") ? "en" : "zh";
      if (gardenMode !== "docs" && siteLang === "en" && docLang === "zh") return [];
      const content = rewriteFileFences(
        rewriteMarkdownAssets(
          rewriteUiFences(parsed.content.trim(), fullPath, sourcePath, frontMatterLines + leadingLines(parsed.content), assetOptions),
          fullPath,
          sourcePath,
          assetOptions,
        ),
        fullPath,
        sourcePath,
        { ...fileOptions, lang: docLang },
      );

      return [{
        title,
        slug,
        ...(navTitle ? { navTitle } : {}),
        ...(navIcon ? { navIcon } : {}),
        description,
        path: docPath,
        section,
        order,
        ...(badge ? { badge } : {}),
        ...(references ? { references } : {}),
        sourcePath,
        content,
      }];
    });
  }

  return walk(handbookRoot).sort((a, b) => a.order - b.order || a.path.localeCompare(b.path));
}

// Keep existing preview assets while regenerating; deleting the whole tree
// triggers browser reloads before validation finishes (and destroys last-good
// output on an invalid save). Public builds still clean stale assets.
if (uiMode !== "preview") fs.rmSync(generatedMediaRoot, { recursive: true, force: true });

const posts = gardenMode === "docs"
  ? []
  : readMarkdownTree(path.join(contentRoot, "posts"), "post").sort(
      (a, b) => Date.parse(b.date) - Date.parse(a.date),
    );
const columns = gardenMode === "docs"
  ? []
  : readColumnReferences(posts).sort(
      (a, b) => (a.column === b.column ? a.order - b.order : a.column.localeCompare(b.column)),
    );
// User blogs never ship or index the Garden framework handbook; only GARDEN_MODE=docs builds it.
const allHandbookDocs = gardenMode === "docs"
  ? readHandbookDocs().map((doc) =>
      doc.path === "en" || doc.path.startsWith("en/")
        ? { ...doc, lang: "en", path: doc.path === "en" ? "index" : doc.path.slice(3) }
        : { ...doc, lang: "zh" },
    )
  : [];
const enHandbookDocs = allHandbookDocs.filter((doc) => doc.lang === "en");
const zhHandbookDocs = gardenMode === "docs"
  ? allHandbookDocs.filter((doc) => doc.lang === "zh")
  : (siteLang === "en" ? enHandbookDocs : allHandbookDocs.filter((doc) => doc.lang === "zh"));
const gardenIndexDoc = zhHandbookDocs.find((doc) => doc.path === "index") ?? null;
const gardenDocs = zhHandbookDocs.filter((doc) => doc.path !== "index");
const gardenIndexDocEn = enHandbookDocs.find((doc) => doc.path === "index") ?? null;
const gardenDocsEn = enHandbookDocs.filter((doc) => doc.path !== "index");

// Intrinsic image sizes for width/height on <img>: local files are read now,
// remote ones come from .garden/image-sizes.json (written by scripts/image-sizes.mjs).
function localImageFile(src) {
  const clean = src.split(/[?#]/u, 1)[0];
  const copied = assetFiles.get(clean)?.destination;
  if (copied) return copied;
  if (!clean.startsWith("/") || clean.startsWith("//")) return null;
  let pathname;
  try {
    pathname = decodeURIComponent(basePath && clean.startsWith(`${basePath}/`) ? clean.slice(basePath.length) : clean);
  } catch {
    return null;
  }
  const publicDir = path.join(root, "public");
  const file = path.resolve(publicDir, `.${pathname}`);
  return file.startsWith(publicDir + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
}
const remoteImageSizes = readImageCache(root).images;
const imageSizes = {};
for (const entry of [...posts, ...columns, ...allHandbookDocs]) {
  for (const src of imageSources(entry.content)) {
    if (imageSizes[src]) continue;
    if (/^https?:\/\//iu.test(src)) {
      const size = remoteImageSizes[src];
      if (size?.width > 0 && size?.height > 0) imageSizes[src] = { width: size.width, height: size.height };
      continue;
    }
    const file = localImageFile(src);
    const size = file ? sizeFromBytes(fs.readFileSync(file)) : null;
    if (size) imageSizes[src] = size;
    else if (file) console.warn(`警告：读不到图片尺寸，这张图不带宽高：${src}`);
  }
}

assertUnique(posts, (item) => item.path, "博文路径");
assertUnique(columns, (item) => `${item.column}/${item.path}`, "专栏路径");
assertUnique(
  columns,
  (item) => `${item.column}/${item.order}`,
  "专栏文章顺序",
);
assertUnique(gardenDocs, (item) => item.path, "Garden 文档路径");
assertUnique(gardenDocsEn, (item) => item.path, "Garden English handbook path");

const parityDir = path.join(root, "parity", "articles");
const a2WordCounts = fs.existsSync(parityDir)
  ? Object.fromEntries(fs.readdirSync(parityDir).filter((name) => name.endsWith(".md")).sort().map((name) => {
      const parsed = matter(fs.readFileSync(path.join(parityDir, name), "utf8"));
      return [name.slice(0, -3), countDemoWords(parsed.content)];
    }))
  : {};

// Resized WebP covers for lists and article heroes; skipped quietly without sharp.
const sharp = await loadSharp();
if (sharp) {
  const sets = new Map();
  for (const entry of [...posts, ...columns]) {
    const files = entry.cover ? assetFiles.get(entry.cover) : undefined;
    if (!files) continue;
    if (!sets.has(entry.cover)) sets.set(entry.cover, await coverImageSet({ sharp, ...files, url: entry.cover }));
    const set = sets.get(entry.cover);
    if (set) entry.coverImage = set;
  }
}

const contentHash = crypto
  .createHash("sha256")
  .update(JSON.stringify({ posts, columns, a2WordCounts, handbook: gardenMode === "docs" ? allHandbookDocs : [] }))
  .digest("hex")
  .slice(0, 12);

const source = `// Generated by garden sync. Edit files in content/ instead.
export type ContentEntry = {
  title: string;
  slug: string;
  path: string;
  description?: string;
  date: string;
  updated?: string;
  publishAt?: string;
  draft?: boolean;
  tags?: string[];
  references?: { title: string; url?: string; domain?: string }[];
  pinned?: boolean;
  numbering?: boolean;
  readingTime?: string;
  kind: "post" | "column";
  sourcePath: string;
  content?: string;
  column?: string;
  columnTitle?: string;
  columnDescription?: string;
  columnStatus?: string;
  columnCover?: string;
  columnCoverAlt?: string;
  order?: number;
  cover?: string;
  coverImage?: { src: string; srcset: string; width: number; height: number };
};

export type GardenDocEntry = {
  title: string;
  navTitle?: string;
  navIcon?: string;
  description: string;
  path: string;
  section: string;
  order: number;
  badge?: string;
  references?: { title: string; url?: string; domain?: string }[];
  content?: string;
};

export type LinkCardMeta = { title: string; description?: string; siteName?: string; author?: string; publishedTime?: string; image?: string };
export type LinkAssets = { favicons: Record<string, string>; cards: Record<string, LinkCardMeta> };

export const contentHash = "${contentHash}";
export const posts = ${JSON.stringify(posts.map(omitContent), null, 2)} as ContentEntry[];
export const columns = ${JSON.stringify(columns.map(omitContent), null, 2)} as ContentEntry[];
export const gardenDocs = ${JSON.stringify(gardenDocs.map(omitContent), null, 2)} as GardenDocEntry[];
export const gardenIndexDoc = ${JSON.stringify(gardenIndexDoc ? omitContent(gardenIndexDoc) : null, null, 2)} as GardenDocEntry | null;
export const gardenDocsEn = ${JSON.stringify(gardenDocsEn.map(omitContent), null, 2)} as GardenDocEntry[];
export const gardenIndexDocEn = ${JSON.stringify(gardenIndexDocEn ? omitContent(gardenIndexDocEn) : null, null, 2)} as GardenDocEntry | null;
export const a2WordCounts = ${JSON.stringify(a2WordCounts, null, 2)} as Record<string, number>;
export const linkAssets = ${JSON.stringify(linkAssetsForRender(root, basePath), null, 2)} as LinkAssets;
export const imageSizes: Record<string, { width: number; height: number }> = ${JSON.stringify(imageSizes)};
`;

fs.mkdirSync(path.dirname(output), { recursive: true });
writeChanged(output, source);
writeChanged(
  postBodiesOutput,
  `// Generated by garden sync. Edit files in content/ instead.
export const postBodies = ${JSON.stringify(Object.fromEntries(posts.map((post) => [post.path, post.content])))} as Record<string, string>;
`,
);
writeChanged(
  handbookBodiesOutput,
  `// Generated by garden sync. Edit files in docs/handbook/ instead.
export const handbookBodies = ${JSON.stringify(Object.fromEntries(allHandbookDocs.map((doc) => [`${doc.lang}:${doc.path}`, doc.content])), null, 2)} as Record<string, string>;
`,
);
const DOCS_SECTION_TITLES_ZH = {
  overview: "总览",
  guide: "使用指南",
  design: "框架设计",
  components: "内置组件",
  diagrams: "内置组件 · 常用图示",
  scripts: "常用脚本",
  extensions: "扩展插件",
  "getting-started": "使用指南",
  "writing-and-reading": "框架设计",
  workflow: "常用脚本",
  reference: "组件参考",
};
const DOCS_SECTION_TITLES_EN = {
  overview: "Overview",
  guide: "User Guide",
  design: "Framework Design",
  components: "Built-in Components",
  diagrams: "Built-in Components · Figures",
  scripts: "Scripts & Tooling",
  extensions: "Extensions",
};

const fullIndex = gardenMode === "docs"
  ? buildHandbookFullIndex(zhHandbookDocs, { sectionTitles: DOCS_SECTION_TITLES_ZH, lang: "zh" })
  : buildFullIndex({ posts, columns });
const enFullIndex = gardenMode === "docs" && enHandbookDocs.length > 0
  ? buildHandbookFullIndex(enHandbookDocs, { sectionTitles: DOCS_SECTION_TITLES_EN, lang: "en", filePrefix: "search-full.en" })
  : null;
const docsSearchEnConfig = enFullIndex
  ? {
      indexUrl: `${basePath}/search-index.en.json?v=${contentHash}`,
      full: { url: `${basePath}/${enFullIndex.fileName}`, hash: enFullIndex.hash },
    }
  : null;

writeChanged(
  siteConfigOutput,
  `// Generated by garden sync. Edit site.config.yaml instead.
export const siteConfig = ${JSON.stringify(siteConfig, null, 2)} as const;
export const githubUrl = ${JSON.stringify(`https://github.com/${siteConfig.author.github}`)};
export const gardenMode = ${JSON.stringify(gardenMode)} as const;
// Loaded by the header only when search opens; the hash busts stale caches.
export const searchIndexUrl = ${JSON.stringify(`${basePath}/search-index.json?v=${contentHash}`)};
// Every body as plain text, fetched in the background after load; the name changes with the text.
export const searchFull = ${JSON.stringify({ url: `${basePath}/${fullIndex.fileName}`, hash: fullIndex.hash })};
export const docsSearchEn = ${JSON.stringify(docsSearchEnConfig)};
// Header logo (inlined SVG) and icon URLs, from brand in site.config.yaml.
export const brand = ${JSON.stringify(resolveBrand(root, siteConfig, basePath, (line) => console.warn(line)))};
// Full URLs to this address render as internal links.
export const siteLinks = ${JSON.stringify({ address: siteAddress, basePath, trailingSlash: trailingSlashEnabled(process.env) })};
`,
);
fs.mkdirSync(path.join(root, "public"), { recursive: true });
const primarySearchJson = gardenMode === "docs"
  ? JSON.stringify(buildHandbookSearchIndex(zhHandbookDocs, { sectionTitles: DOCS_SECTION_TITLES_ZH, lang: "zh" }))
  : JSON.stringify(buildSearchIndex({ posts, columns }, { lang: siteLang }));
writeChanged(path.join(root, "public", "search-index.json"), primarySearchJson);
for (const name of fs.readdirSync(path.join(root, "public"))) {
  if (/^search-full\.[0-9a-f]+\.json$/u.test(name) && name !== fullIndex.fileName) fs.rmSync(path.join(root, "public", name));
  if (/^search-full\.en\.[0-9a-f]+\.json$/u.test(name) && name !== enFullIndex?.fileName) fs.rmSync(path.join(root, "public", name));
}
writeChanged(path.join(root, "public", fullIndex.fileName), fullIndex.json);
if (enFullIndex) {
  writeChanged(
    path.join(root, "public", "search-index.en.json"),
    JSON.stringify(buildHandbookSearchIndex(enHandbookDocs, { sectionTitles: DOCS_SECTION_TITLES_EN, lang: "en" })),
  );
  writeChanged(path.join(root, "public", enFullIndex.fileName), enFullIndex.json);
} else if (fs.existsSync(path.join(root, "public", "search-index.en.json"))) {
  fs.rmSync(path.join(root, "public", "search-index.en.json"), { force: true });
}

const escapeXml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
const cdata = (value) => value.replaceAll("]]>", "]]]]><![CDATA[>");
const publicRoot = path.join(root, "public");
const columnEntryPath = (entry) => entry.path.startsWith(`${entry.column}/`)
  ? entry.path.slice(entry.column.length + 1)
  : entry.path;
// Page addresses in the feeds and the sitemap follow trailingSlash like every site link.
const pageAddress = (pathname) => withTrailingSlash(pathname, trailingSlashEnabled(process.env));
// A feed item's guid is how readers tell items apart: it keeps the form it has had since 0.5.14
// (`/blog/<path>/`) whatever the link looks like, or every reader would show
// the whole feed as new again.
const feedEntry = (entry, pathname) => ({ ...entry, path: pageAddress(pathname), guidPath: pathname });
const feedEntries = [
  ...posts.map((entry) => feedEntry(entry, `/blog/${entry.path}/`)),
].sort((left, right) => Date.parse(right.date) - Date.parse(left.date));

const feedLastBuildDate = (entries) => new Date(entries.reduce(
  (latest, entry) => Math.max(latest, Date.parse(entry.updated ?? entry.date)),
  0,
)).toUTCString();

function writeRssFeed(fileName, entries) {
  const rssItems = entries.map((entry) => `
    <item>
      <title>${escapeXml(entry.title)}</title>
      <link>${escapeXml(`${publicBaseUrl}${entry.path}`)}</link>
      <guid isPermaLink="true">${escapeXml(`${publicBaseUrl}${entry.guidPath}`)}</guid>
      <pubDate>${new Date(entry.date).toUTCString()}</pubDate>
      <description>${escapeXml(entry.description ?? contentToSearchText(entry.content).replace(/\s+/gu, " ").trim().slice(0, 180))}</description>
      ${(entry.tags ?? []).map((tag) => `<category>${escapeXml(tag)}</category>`).join("")}
      <content:encoded><![CDATA[${cdata(marked.parse(contentForFeed(entry.content, { pageUrl: `${publicBaseUrl}${entry.path}`, siteUrl: publicBaseUrl })))}]]></content:encoded>
    </item>`).join("");

  writeChanged(path.join(publicRoot, fileName), `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <link>${escapeXml(publicBaseUrl)}</link>
    <atom:link href="${escapeXml(`${publicBaseUrl}/${fileName}`)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(siteDescription)}</description>
    <language>${siteLang === "en" ? "en-US" : "zh-CN"}</language>
    <lastBuildDate>${feedLastBuildDate(entries)}</lastBuildDate>${rssItems}
  </channel>
</rss>
`);
}

if (gardenMode !== "docs") {
  writeRssFeed("rss.xml", feedEntries);
  writeRssFeed(
    "posts.xml",
    posts.map((entry) => feedEntry(entry, `/blog/${entry.path}/`)),
  );
}
const sitemapEntries = gardenMode === "docs"
  ? [
      ...new Set([
        "/",
        ...gardenDocs.map((entry) => `/${entry.path}/`),
        ...(gardenIndexDocEn ? ["/en/"] : []),
        ...gardenDocsEn.map((entry) => `/en/${entry.path}/`),
      ].map(pageAddress)),
    ]
  : [
      ...new Set([
        "/", "/blog/", "/columns/", "/about/",
        ...posts.map((entry) => `/blog/${entry.path}/`),
        ...columns.map((entry) => `/columns/${entry.column}/${columnEntryPath(entry)}/`),
      ].map(pageAddress)),
    ];
// Card URLs in published entries: the only pages the link-card Worker may read.
const cardAllowlistEntries = gardenMode === "docs" ? allHandbookDocs : [...posts, ...columns];
writeChanged(
  path.join(publicRoot, "link-allowlist.json"),
  `${JSON.stringify({ urls: [...new Set(cardAllowlistEntries.flatMap((entry) => cardUrls(entry.content)))].sort() }, null, 2)}\n`,
);
writeChanged(path.join(publicRoot, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8" ?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapEntries.map((entry) => `
  <url><loc>${escapeXml(`${publicBaseUrl}${entry}`)}</loc></url>`).join("")}
</urlset>
`);
writeChanged(path.join(publicRoot, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${publicBaseUrl}/sitemap.xml\n`);
if (gardenMode === "docs") {
  console.log(siteLang === "en"
    ? `Updated the handbook index and search from the docs: ${allHandbookDocs.length} pages.`
    : `已根据手册文稿更新索引和搜索：${allHandbookDocs.length} 页。`);
} else {
  console.log(siteLang === "en"
    ? `Updated the site index, search, RSS, and sitemap from content/: ${posts.length} posts, ${columns.length} column entries.`
    : `已根据 content/ 更新站点索引、搜索、RSS 和站点地图：${posts.length} 篇博文，${columns.length} 条专栏引用。`);
}
