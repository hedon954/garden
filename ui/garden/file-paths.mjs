import {inspectComposeBody} from "../compose/inspect.mjs";
// Node only: where a Compose file src points on disk. Kept apart from
// file-block.mjs so the page bundle never pulls in node:path.
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_ASSETS_DIR, postAssetDirectory, postLegacyDirectory } from "./asset-dir.mjs";
import { isRemoteSrc, LARGE_FILE_BYTES, formatSize, maskHtmlComments, readFileProps } from "./file-block.mjs";
import { parseGardenInfo, scanFences } from "./parse.mjs";

const insideDirectory = (file, directory) => {
  const relative = path.relative(directory, file);
  return Boolean(relative) && !relative.startsWith("..") && !path.isAbsolute(relative);
};

/** `guide.md` or `notes/guide.md` inside this post's attachment directory. `..` stays rejected. */
function attachmentFile(src, siteRoot, assetDir) {
  const normalized = String(src ?? "").replaceAll("\\", "/");
  if (!normalized || normalized.split("/").some((segment) => segment === "..")) return null;
  const directory = path.resolve(siteRoot, assetDir);
  const absolute = path.resolve(directory, normalized);
  return insideDirectory(absolute, directory) ? absolute : null;
}

/**
 * Absolute path of a repo file named by a relative `src`.
 * A post file must land in that post's attachment directory (or the legacy
 * directory beside the Markdown). Anything else must stay inside `contentRoot`.
 * Returns `{ path }` or `{ error }`.
 */
export function resolveRepoFile(src, markdownPath, contentRoot, assetsDir = DEFAULT_ASSETS_DIR) {
  const [assetPath] = String(src ?? "").trim().replace(/^<|>$/gu, "").split(/(?=[?#])/u, 1);
  let decoded = assetPath;
  try {
    decoded = decodeURIComponent(assetPath);
  } catch {
    // Keep the raw path; a missing file is reported by the caller.
  }
  const absolute = path.resolve(path.dirname(markdownPath), decoded);
  const siteRoot = path.dirname(contentRoot);
  const relativeToSite = path.relative(siteRoot, absolute);
  if (!relativeToSite || relativeToSite.startsWith("..") || path.isAbsolute(relativeToSite)) {
    return { error: `文件必须放在站点目录里：${src}` };
  }
  const assetDir = postAssetDirectory(markdownPath, assetsDir);
  const legacyDir = postLegacyDirectory(markdownPath);
  if (assetDir) {
    const allowed = [path.resolve(siteRoot, assetDir)];
    if (legacyDir) allowed.push(path.resolve(siteRoot, legacyDir));
    if (allowed.some((directory) => insideDirectory(absolute, directory))) return { path: absolute };
    // A bare name, or a path inside the attachment directory, is that file.
    // Authors write `guide.md`; Typora paths like `../assets/.../guide.md` already matched above.
    const fromAttachment = attachmentFile(decoded, siteRoot, assetDir);
    if (fromAttachment) return { path: fromAttachment };
    return { error: `文件必须放在附件目录 ${assetDir}/ 里：${src}` };
  }
  const relative = path.relative(contentRoot, absolute);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    return { error: `文件必须放在 content 目录里：${src}` };
  }
  return { path: absolute };
}

/**
 * `garden check` for the files a post links: every repo file must exist
 * inside content/, and one above 5 MB gets a warning (Git keeps every version
 * forever; object storage suits big files). Remote URLs are not fetched here.
 * `line` is 1-based in `markdown`.
 */
export function checkFileSources(markdown, markdownPath, contentRoot, assetsDir = DEFAULT_ASSETS_DIR) {
  const diagnostics = [];
  for (const fence of scanFences(maskHtmlComments(markdown))) {
    if(parseGardenInfo(fence.info)?.name!=="compose")continue;
    for(const node of inspectComposeBody(fence.body).filter(node=>node.type==="feature"&&node.name==="file")) {
    if(node.props.resolved!==undefined){diagnostics.push({line:fence.line,code:"compose-file",severity:"error",message:"resolved 由构建生成，不要手写。",suggestion:"作者只写 file src 或 files/file。"});continue;}
    for (const file of readFileProps(node.props).files) {
      if (!file.src || isRemoteSrc(file.src) || file.src.startsWith("/")) continue;
      const resolved = resolveRepoFile(file.src, markdownPath, contentRoot, assetsDir);
      if (resolved.error) {
        const assetDir = postAssetDirectory(markdownPath, assetsDir);
        diagnostics.push({ line: fence.line, code: "file-outside", severity: "error", message: resolved.error, suggestion: assetDir ? `把文件放进 ${assetDir}/，src 写从这篇 Markdown 指向它的相对路径。` : "src 相对这篇 Markdown，并且留在 content 目录里。" });
        continue;
      }
      if (!fs.existsSync(resolved.path) || !fs.statSync(resolved.path).isFile()) {
        diagnostics.push({ line: fence.line, code: "missing-asset", severity: "error", message: `找不到文件 ${file.src}`, suggestion: "src 相对这篇 Markdown；文章附件放在配置的附件目录里。" });
        continue;
      }
      const size = fs.statSync(resolved.path).size;
      if (size > LARGE_FILE_BYTES) {
        diagnostics.push({
          line: fence.line,
          code: "file-large",
          severity: "warning",
          message: `${file.src} 有 ${formatSize(size)}，超过 5 MB。`,
          suggestion: "大文件放到对象存储（如阿里云 OSS），src 写完整的 https 地址；Git 会永久保存每个版本。",
        });
      }
    }
  }
  }
  return diagnostics;
}
