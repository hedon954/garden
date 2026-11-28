import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parse as parseYaml } from "yaml";
import { canonicalSiteDate } from "./site-date.mjs";
import { gardenSiteRoot } from "./garden-paths.mjs";
import {checkComposeFence} from "../ui/core/scan.mjs";
import { checkGardenMarkdown } from "../ui/garden/check.mjs";
import { assetsDirFromConfig, postAssetDirectory, postLegacyDirectory } from "../ui/garden/asset-dir.mjs";
import { checkFileSources } from "../ui/garden/file-paths.mjs";
import { inlineLinkParts, inlineLinkPattern } from "../ui/garden/markdown-destination.mjs";

const siteRoot = gardenSiteRoot();
function loadAssetsDir() {
  const file = path.join(siteRoot, "site.config.yaml");
  if (!fs.existsSync(file)) return "content/assets";
  const parsed = assetsDirFromConfig(parseYaml(fs.readFileSync(file, "utf8")) ?? {});
  if (parsed.error) {
    process.stderr.write(`site.config.yaml: ${parsed.error}\n`);
    process.exit(1);
  }
  return parsed.dir;
}
const assetsDir = loadAssetsDir();
const insideDirectory = (file, directory) => {
  const relative = path.relative(directory, file);
  return Boolean(relative) && !relative.startsWith("..") && !path.isAbsolute(relative);
};
function attachmentDirectories(markdownAbsolute) {
  const siteRel = path.relative(siteRoot, markdownAbsolute).split(path.sep).join("/");
  return [postAssetDirectory(siteRel, assetsDir), postLegacyDirectory(siteRel)]
    .filter(Boolean)
    .map((directory) => path.join(siteRoot, directory));
}
const calloutTypes = new Set([
  "NOTE",
  "INFO",
  "TIP",
  "SUCCESS",
  "IMPORTANT",
  "WARNING",
  "CAUTION",
  "DANGER",
  "FAILURE",
]);
const authorDate = /^(?:\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?)$/u;
const matterOptions = {
  engines: {
    yaml: {
      parse: (input) => parseYaml(input) ?? {},
    },
  },
};

const error = (errors, code, line, message) => {
  errors.push({ code, line, message });
};

const isExternalAsset = (value) =>
  /^(?:[a-z]+:)?\/\//iu.test(value) ||
  value.startsWith("/") ||
  value.startsWith("data:") ||
  value.startsWith("#");

const normalizeUrl = (value) => {
  try {
    const url = new URL(value);
    for (const key of [...url.searchParams.keys()]) {
      if (key.startsWith("utm_")) url.searchParams.delete(key);
    }
    url.hash = "";
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/u, "");
    return url.toString();
  } catch {
    return value.trim();
  }
};

const assertLocalFile = (errors, value, baseDir, sourcePath, line, label, markdownAbsolute) => {
  if (!value || isExternalAsset(value)) return;
  const [assetPath] = value.split(/(?=[?#])/u, 2);
  const decoded = decodeURIComponent(assetPath.replace(/^<|>$/gu, ""));
  const absolute = path.resolve(baseDir, decoded);
  const allowed = attachmentDirectories(markdownAbsolute);
  if (allowed.length && !allowed.some((directory) => insideDirectory(absolute, directory))) {
    const asset = postAssetDirectory(path.relative(siteRoot, markdownAbsolute).split(path.sep).join("/"), assetsDir);
    error(errors, "asset-outside", line, `${sourcePath}: ${label} ${value} 必须放在附件目录 ${asset}/ 里`);
    return;
  }
  if (!fs.existsSync(absolute)) {
    error(errors, "missing-asset", line, `${sourcePath}: 找不到${label} ${value}`);
  }
};

const checkReferences = (data, sourcePath, errors) => {
  if (data.references === undefined) return [];
  if (!Array.isArray(data.references)) {
    error(errors, "references-type", 1, `${sourcePath}: references 必须是数组`);
    return [];
  }
  const seen = new Set();
  data.references.forEach((item, index) => {
    const where = `references[${index}]`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      error(errors, "references-type", 1, `${sourcePath}: ${where} 必须是包含 title 的对象`);
      return;
    }
    for (const key of Object.keys(item)) {
      if (key !== "title" && key !== "url") {
        error(errors, "reference-key", 1, `${sourcePath}: ${where} 不支持 ${key}`);
      }
    }
    if (typeof item.title !== "string" || !item.title.trim()) {
      error(errors, "reference-title", 1, `${sourcePath}: ${where} 缺少有效的 title`);
    }
    if (item.url === undefined || item.url === null || item.url === "") return;
    if (typeof item.url !== "string") {
      error(errors, "reference-url", 1, `${sourcePath}: ${where}.url 必须是字符串`);
      return;
    }
    let parsed;
    try {
      parsed = new URL(item.url.trim());
    } catch {
      parsed = null;
    }
    if (!parsed || (parsed.protocol !== "http:" && parsed.protocol !== "https:")) {
      error(errors, "reference-url", 1, `${sourcePath}: ${where}.url 必须是 http 或 https 链接`);
      return;
    }
    const normalized = normalizeUrl(item.url.trim());
    if (seen.has(normalized)) {
      error(errors, "reference-duplicate", 1, `${sourcePath}: ${where}.url 与前面的参考重复`);
      return;
    }
    seen.add(normalized);
  });
};

const scanBody = (errors, content, markdownPath, sourcePath, { warnings = [], draft = false } = {}) => {
  let fence = null;
  let previousDepth = 2;
  const lines = content.split(/\r?\n/u);
  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const opener = line.match(/^(`{3,}|~{3,})(.*)$/u);
    if (fence) {
      if (opener && opener[1][0] === fence.marker && opener[1].length >= fence.marker.length && !opener[2].trim()) {
        if(fence.lang==="garden"&&/^compose(?:\s|$)/u.test(fence.info)) {
          const relative=path.relative(path.join(siteRoot,"content"),markdownPath).split(path.sep).join("/");
          const check=checkComposeFence({body:fence.body.join("\n"),info:fence.info,startLine:fence.line},{markdownPath:relative,assetsDir,readData:src=>{const file=path.resolve(path.dirname(markdownPath),src);return fs.existsSync(file)?fs.readFileSync(file,"utf8"):undefined;}});
          for(const d of check.diagnostics??[])(d.severity==="warning"?warnings:errors).push({...d,message:`${sourcePath}: ${d.message}`});
        }
        fence = null;
      } else {
        fence.body.push(line);
      }
      return;
    }
    if (opener) {
      fence = { marker: opener[1], lang: opener[2].trim().split(/\s+/u)[0]?.toLowerCase() ?? "", info:opener[2].trim().split(/\s+/u).slice(1).join(" "), body: [], line: lineNumber };
      return;
    }

    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*$/u);
    if (heading) {
      const depth = heading[1].length;
      const text = heading[2].trim();
      if (depth === 1) error(errors, "heading-h1", lineNumber, `${sourcePath}: 正文不要用一级标题，页面标题写在 front matter`);
      if (depth > previousDepth + 1) {
        error(errors, "heading-skip", lineNumber, `${sourcePath}: 标题从 ${previousDepth} 级跳到了 ${depth} 级`);
      }
      if (depth === 2 && (text === "参考" || text === "参考资料")) {
        error(errors, "reference-heading", lineNumber, `${sourcePath}: 「${text}」不要写成标题，改放到 front matter 的 references`);
      }
      previousDepth = depth;
    }

    const callout = line.match(/^>\s*\[!([A-Za-z]+)\]/u);
    if (callout && !calloutTypes.has(callout[1].toUpperCase())) {
      error(errors, "callout-type", lineNumber, `${sourcePath}: 不支持的警告框类型 ${callout[1]}`);
    }

    for (const match of line.matchAll(inlineLinkPattern())) {
      const image = inlineLinkParts(match);
      if (image.image) assertLocalFile(errors, image.url, path.dirname(markdownPath), sourcePath, lineNumber, "图片", markdownPath);
    }
  });


};

const markdownBelow = (directory) =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return markdownBelow(full);
    return entry.name.endsWith(".md") ? [full] : [];
  });

/** Does the post's Markdown point at this file (garden file, a link)? Then it is there on purpose. */
const postUses = (postRaw, postPath, file) => {
  const relative = path.relative(path.dirname(postPath), file).split(path.sep).join("/");
  return postRaw.includes(`./${relative}`) || postRaw.includes(relative);
};

/**
 * `post.md` + `post/` is the post's folder of files, and the build no longer
 * publishes Markdown inside it as a post. Name each such file, so one that used
 * to be a post does not disappear from the site unnoticed.
 */
const checkFolderMarkdown = (warnings, absolute, raw) => {
  const contentRoot = path.join(siteRoot, "content");
  const warn = (file, post) => warnings.push({
    code: "folder-markdown",
    line: 1,
    message: `${path.relative(siteRoot, file)}: 在 ${path.relative(siteRoot, post)} 的同名目录里，不会作为文章发布。建议：它是给读者下载或预览的文件，就在文章的 garden compose 里用 <file> 引用；要单独发布，把它移出 ${path.relative(siteRoot, post.replace(/\.md$/u, ""))}/。`,
  });
  const folder = absolute.replace(/\.md$/u, "");
  if (fs.existsSync(folder) && fs.statSync(folder).isDirectory()) {
    for (const file of markdownBelow(folder).sort()) if (!postUses(raw, absolute, file)) warn(file, absolute);
  }
  const assetRel = postAssetDirectory(path.relative(siteRoot, absolute).split(path.sep).join("/"), assetsDir);
  if (assetRel) {
    const assetFolder = path.join(siteRoot, assetRel);
    if (fs.existsSync(assetFolder) && fs.statSync(assetFolder).isDirectory()) {
      for (const file of markdownBelow(assetFolder).sort()) {
        if (postUses(raw, absolute, file)) continue;
        warnings.push({
          code: "folder-markdown",
          line: 1,
          message: `${path.relative(siteRoot, file)}: 在 ${path.relative(siteRoot, absolute)} 的附件目录里，不会作为文章发布。建议：它是给读者下载或预览的文件，就在文章的 garden compose 里用 <file> 引用；要单独发布，把它移出 ${assetRel}/。`,
        });
      }
    }
  }
  // Checked directly: the file itself sits in some post's folder.
  for (let dir = path.dirname(absolute); dir.startsWith(contentRoot + path.sep); dir = path.dirname(dir)) {
    const post = `${dir}.md`;
    if (fs.existsSync(post)) {
      if (!postUses(fs.readFileSync(post, "utf8"), post, absolute)) warn(absolute, post);
      break;
    }
  }
};

const checkFile = (filePath) => {
  const absolute = path.resolve(siteRoot, filePath);
  const sourcePath = path.relative(siteRoot, absolute);
  const errors = [];
  const warnings = [];
  if (!fs.existsSync(absolute)) {
    error(errors, "missing-file", 1, `${sourcePath}: 找不到文件`);
    return { file: sourcePath, errors, warnings };
  }
  const parsed = matter(fs.readFileSync(absolute, "utf8"), matterOptions);
  const data = parsed.data ?? {};
  if (typeof data.title !== "string" || !data.title.trim()) {
    error(errors, "missing-title", 1, `${sourcePath}: front matter 缺少有效的 title`);
  }
  if (data.description != null && typeof data.description !== "string") {
    error(errors, "invalid-description", 1, `${sourcePath}: description 必须是字符串或留空`);
  }
  if (data.slug !== undefined) {
    error(errors, "unexpected-slug", 1, `${sourcePath}: 不要写 slug，文件名就是标识`);
  }
  const dateText = data.date instanceof Date
    ? (Number.isNaN(data.date.getTime()) ? "" : data.date.toISOString())
    : typeof data.date === "string" ? data.date.trim() : "";
  if (!authorDate.test(dateText) || !canonicalSiteDate(data.date)) {
    error(errors, "date-format", 1, `${sourcePath}: date 必须是 2026-09-18、2026-09-18 14:39:00，或带时区的 ISO 时间`);
  }
  if (typeof data.cover === "string" && data.cover.trim() && !isExternalAsset(data.cover.trim())) {
    const coverPath = path.join(siteRoot, "content", "covers", data.cover.trim());
    if (!fs.existsSync(coverPath)) {
      error(errors, "missing-cover", 1, `${sourcePath}: 找不到封面 ${data.cover}`);
    }
  }
  checkReferences(data, sourcePath, errors);
  const draft = data.draft === true || (typeof data.publishAt === "string" && Date.parse(canonicalSiteDate(data.publishAt) ?? "") > Date.now());
  scanBody(errors, parsed.content, absolute, sourcePath, { warnings, draft });
  const raw = fs.readFileSync(absolute, "utf8");
  const titleLine = Math.max(1, raw.split(/\r?\n/u).findIndex((line) => /^title:/u.test(line)) + 1);
  for (const item of checkGardenMarkdown(raw, {
    draft,
    title: typeof data.title === "string" ? data.title : "",
    titleLine,
  })) {
    const target = item.severity === "warning" ? warnings : errors;
    target.push({ code: item.code, line: item.line, message: `${sourcePath}: ${item.message} 建议：${item.suggestion}` });
  }
  for (const item of checkFileSources(raw, absolute, path.join(siteRoot, "content"), assetsDir)) {
    const target = item.severity === "warning" ? warnings : errors;
    target.push({ code: item.code, line: item.line, message: `${sourcePath}: ${item.message} 建议：${item.suggestion}` });
  }
  checkFolderMarkdown(warnings, absolute, raw);
  return { file: sourcePath, errors, warnings };
};

const files = process.argv.slice(2);
if (!files.length) {
  process.stderr.write("用法：garden check content/posts/文章.md\n");
  process.exit(1);
}

const results = files.map((file) => checkFile(file));
const ok = results.every((result) => result.errors.length === 0);
process.stdout.write(`${JSON.stringify({ ok, results }, null, 2)}\n`);
process.exit(ok ? 0 : 1);
