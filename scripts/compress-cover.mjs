#!/usr/bin/env node
// Compress one image into a JPEG under 300KB and point a post's cover at it.
//
// Usage:
//   node scripts/compress-cover.mjs
//   node scripts/compress-cover.mjs <image> <post.md>
//
// <post.md> may omit the content/posts/ prefix (clean-code-10-rules.md,
// go/go-start.md). The JPEG is written to content/covers/<post basename>.jpg.
// The `cover` field in the post's opening YAML front matter is set to that file name.
//
// ffmpeg resizes with Lanczos, never upscales, and caps the long edge at
// 2400px. Transparency is flattened onto white. cjpeg encodes progressive
// JPEG with optimized Huffman tables. The search keeps the largest size that
// still fits under 300KB at quality 82 or above, and keeps 4:4:4 when that
// quality is within 3 points of 4:2:0.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POSTS = path.join(ROOT, "content", "posts");
const COVERS = path.join(ROOT, "content", "covers");

// Decimal kilobytes, so the result is under 300KB in Finder and `ls -lh`.
const MAX_BYTES = 300 * 1000;
const MAX_QUALITY = 93;
const TARGET_QUALITY = 82;
const MIN_QUALITY = 72;
const LAST_RESORT_QUALITY = 55;
const MAX_LONG_EDGE = 2400;
const MIN_LONG_EDGE = 1440;
const LAST_RESORT_EDGE = 1200;
const CHROMA_GAP = 3;

function usage() {
  return [
    "用法：node scripts/compress-cover.mjs [图片] [博文.md]",
    "      make cover",
    "",
    "不带参数时，先后用文件选择器选择图片和博文。",
    "博文路径可省略 content/posts/，例如 clean-code-10-rules.md 或 go/go-start.md。",
    "把图片压成不足 300KB 的 JPEG，写入 content/covers/<博文文件名>.jpg，",
    "并把这篇博文开头 front matter 的 cover 改成该文件名。",
  ].join("\n");
}

function blank(value) {
  const text = (value ?? "").trim();
  return text || null;
}

function commandExists(name) {
  const finder = process.platform === "win32" ? "where" : "which";
  return spawnSync(finder, [name], { stdio: "ignore" }).status === 0;
}

function appleScriptString(value) {
  return `"${value.replaceAll("\\", "\\\\").replaceAll("\"", "\\\"")}"`;
}

/** Native file dialog. Returns the path, null when no dialog is available, or throws on cancel. */
function chooseFile({ prompt, directory, types }) {
  if (process.platform === "darwin" && commandExists("osascript")) {
    const typeClause = types?.length ? ` of type {${types.map(appleScriptString).join(", ")}}` : "";
    const location = directory && fs.existsSync(directory)
      ? ` default location POSIX file ${appleScriptString(directory)}`
      : "";
    const source = `POSIX path of (choose file with prompt ${appleScriptString(prompt)}${typeClause}${location})`;
    const result = spawnSync("osascript", ["-e", source], { encoding: "utf8" });
    if (result.status !== 0) {
      if (/user canceled|-128/iu.test(`${result.stderr || ""}`)) throw new Error("已取消。");
      return null;
    }
    return blank(result.stdout);
  }
  if (process.platform === "linux" && commandExists("zenity")) {
    const args = ["--file-selection", "--title", prompt];
    if (directory && fs.existsSync(directory)) args.push("--filename", directory.endsWith(path.sep) ? directory : `${directory}${path.sep}`);
    const result = spawnSync("zenity", args, { encoding: "utf8" });
    if (result.status !== 0) {
      if (result.status === 1) throw new Error("已取消。");
      return null;
    }
    return blank(result.stdout);
  }
  if (process.platform === "win32") {
    const filter = types?.includes("public.image")
      ? "Images|*.png;*.jpg;*.jpeg;*.gif;*.webp;*.heic;*.tif;*.bmp|All files|*.*"
      : "Markdown|*.md|All files|*.*";
    const start = directory && fs.existsSync(directory) ? directory : "";
    const script = [
      "Add-Type -AssemblyName System.Windows.Forms",
      "$dialog = New-Object System.Windows.Forms.OpenFileDialog",
      `$dialog.Title = ${JSON.stringify(prompt)}`,
      `$dialog.Filter = ${JSON.stringify(filter)}`,
      start ? `$dialog.InitialDirectory = ${JSON.stringify(start)}` : "",
      "if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $dialog.FileName }",
    ].filter(Boolean).join("; ");
    const result = spawnSync("powershell", ["-NoProfile", "-STA", "-Command", script], { encoding: "utf8" });
    if (result.status !== 0) return null;
    const picked = blank(result.stdout);
    if (!picked) throw new Error("已取消。");
    return picked;
  }
  return null;
}

async function askPath(label, picker) {
  process.stdout.write(`${label}：`);
  let picked;
  try {
    picked = chooseFile(picker);
  } catch (error) {
    process.stdout.write("\n");
    throw error;
  }
  if (picked) {
    process.stdout.write(`${pathText(picked)}\n`);
    return picked;
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return blank(await rl.question(""));
  } finally {
    rl.close();
  }
}

async function promptMissing(image, post) {
  if (image && post) return { image, post };
  if (!process.stdin.isTTY) {
    console.error(usage());
    process.exit(2);
  }
  if (!image) {
    const pictures = path.join(os.homedir(), "Pictures");
    image = await askPath("选择封面图片", {
      prompt: "选择封面图片",
      directory: fs.existsSync(pictures) ? pictures : os.homedir(),
      types: ["public.image"],
    });
    if (!image) throw new Error("没有选择图片。");
  }
  if (!post) {
    post = await askPath("选择博文", {
      prompt: "选择博文",
      directory: fs.existsSync(POSTS) ? POSTS : undefined,
    });
    if (!post) throw new Error("没有选择博文。");
  }
  return { image, post };
}

function run(command, args) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) {
    if (result.error.code === "ENOENT") {
      throw new Error(`找不到 ${command}。先安装：brew install ffmpeg jpeg-turbo`);
    }
    throw result.error;
  }
  if (result.status !== 0) {
    const detail = (result.stderr || "").trim();
    throw new Error(detail ? `${command} 失败：${detail}` : `${command} 失败。`);
  }
  return result;
}

function assertTools() {
  for (const command of ["ffmpeg", "cjpeg"]) {
    const found = spawnSync("which", [command], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    if (found.status !== 0) {
      throw new Error(`找不到 ${command}。先安装：brew install ffmpeg jpeg-turbo`);
    }
  }
}

function expandHome(file) {
  if (file === "~") return os.homedir();
  if (file.startsWith("~/")) return path.join(os.homedir(), file.slice(2));
  return file;
}

function resolveExisting(file, label) {
  const resolved = path.resolve(expandHome(file));
  if (!fs.existsSync(resolved)) throw new Error(`找不到${label}：${file}`);
  const stat = fs.statSync(resolved);
  if (!stat.isFile()) throw new Error(`${label}不是文件：${file}`);
  return fs.realpathSync(resolved);
}

function existingFile(file) {
  if (!fs.existsSync(file)) return null;
  const stat = fs.statSync(file);
  if (!stat.isFile()) throw new Error(`博文不是文件：${file}`);
  return fs.realpathSync(file);
}

/** Resolve a post path, looking under content/posts/ when the prefix is omitted. */
export function resolvePost(file) {
  const expanded = expandHome(file);
  const direct = path.resolve(expanded);
  const found = existingFile(direct);
  if (found) return found;
  if (path.isAbsolute(expanded)) throw new Error(`找不到博文：${file}`);

  let relative = path.normalize(expanded.replace(/^\.\//, ""));
  const prefix = `content${path.sep}posts${path.sep}`;
  if (relative.startsWith(prefix)) relative = relative.slice(prefix.length);
  if (!relative || relative === ".") throw new Error(`找不到博文：${file}`);
  const underPosts = existingFile(path.resolve(POSTS, relative));
  if (!underPosts) throw new Error(`找不到博文：${file}（已在 content/posts/ 下查找）`);
  return underPosts;
}

function rel(file) {
  const relative = path.relative(ROOT, file);
  return relative.startsWith("..") ? file : relative;
}

function displayPath(file) {
  const resolved = path.resolve(file);
  const home = os.homedir();
  if (resolved === home || resolved.startsWith(`${home}${path.sep}`)) return `~${resolved.slice(home.length)}`;
  return rel(resolved);
}

const paint = (code, text) => process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${code}m${text}\x1b[0m` : text;

function displayWidth(text) {
  let width = 0;
  for (const char of text) {
    width += /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe6f\uff00-\uff60\uffe0-\uffe6]/u.test(char) ? 2 : 1;
  }
  return width;
}

function pathText(file) {
  return paint("1;36", displayPath(file));
}

function row(label, value) {
  const gap = " ".repeat(Math.max(1, 8 - displayWidth(label)));
  process.stdout.write(`${paint("2", label)}${gap}${value}\n`);
}

function formatKB(bytes) {
  return `${(bytes / 1000).toFixed(1)} KB`;
}

function splitFrontMatter(markdown) {
  const match = /^---\r?\n([\s\S]*?\r?\n)?---/.exec(markdown);
  if (!match) return null;
  const raw = match[1] ?? "";
  const newline = match[0].startsWith("---\r\n") ? "\r\n" : "\n";
  return {
    inner: raw.replace(/\r?\n$/, ""),
    newline,
    rest: markdown.slice(match[0].length),
  };
}

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function coverScalar(fileName) {
  return /^[A-Za-z0-9._-]+$/.test(fileName) ? fileName : JSON.stringify(fileName);
}

/** Replace or insert the opening front matter `cover` field. */
export function setCover(markdown, fileName) {
  const parsed = splitFrontMatter(markdown);
  if (!parsed) throw new Error("博文开头没有 YAML front matter。");
  const lines = parsed.inner.match(/^cover:[^\r\n]*$/gm) ?? [];
  if (lines.length > 1) throw new Error("front matter 里有多行 cover，请先留一行再运行。");

  const found = parsed.inner.match(/^cover:[ \t]*(.*)$/m);
  const previous = found ? unquote(found[1]) : null;
  const coverLine = `cover: ${coverScalar(fileName)}`;
  const inner = found
    ? parsed.inner.replace(/^cover:[^\r\n]*$/m, coverLine)
    : parsed.inner.length === 0
      ? coverLine
      : `${parsed.inner}${parsed.newline}${coverLine}`;
  const next = `---${parsed.newline}${inner}${parsed.newline}---${parsed.rest}`;
  return { markdown: next, previous };
}

function renderPpm(input, edge, ppm) {
  const scale = [
    "scale=",
    `w='if(gte(iw\\,ih),trunc(min(${edge}\\,iw)/2)*2,-2)'`,
    `:h='if(gte(iw\\,ih),-2,trunc(min(${edge}\\,ih)/2)*2)'`,
    ":flags=lanczos+accurate_rnd+full_chroma_int",
  ].join("");
  const graph = [
    "[0:v]format=rgba[fg]",
    "color=c=white:s=16x16,format=rgb24[c]",
    "[c][fg]scale=rw:rh[bg]",
    `[bg][fg]overlay=shortest=1:format=rgb,format=rgb24,${scale}`,
  ].join(";");
  run("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-nostdin",
    "-y",
    "-i",
    input,
    "-filter_complex",
    graph,
    "-frames:v",
    "1",
    "-pix_fmt",
    "rgb24",
    ppm,
  ]);
  if (!fs.existsSync(ppm) || fs.statSync(ppm).size < 16) {
    throw new Error("ffmpeg 没有写出可用的图像。");
  }
}

function readPpmSize(file) {
  const fd = fs.openSync(file, "r");
  try {
    const buf = Buffer.alloc(256);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    const head = buf.subarray(0, n).toString("latin1");
    const match = /^P6\s+(?:#[^\n]*\n\s*)*(\d+)\s+(\d+)\s+255/.exec(head);
    if (!match) throw new Error("ffmpeg 没有写出 PPM。");
    return { width: Number(match[1]), height: Number(match[2]) };
  } finally {
    fs.closeSync(fd);
  }
}

function planEdges(longEdge) {
  const start = Math.min(longEdge, MAX_LONG_EDGE);
  const floor = Math.min(start, MIN_LONG_EDGE);
  const edges = [];
  let edge = start;
  for (;;) {
    edges.push(edge);
    if (edge <= floor) break;
    let next = Math.floor(edge * 0.85);
    if (next < floor) next = floor;
    if (next >= edge) break;
    edge = next;
  }
  return edges;
}

function encodeJpeg(ppm, dest, quality, sample) {
  const sampleArg = sample === "444" ? "1x1,1x1,1x1" : "2x2,1x1,1x1";
  run("cjpeg", [
    "-quality",
    String(quality),
    "-optimize",
    "-progressive",
    "-sample",
    sampleArg,
    "-outfile",
    dest,
    ppm,
  ]);
  return fs.statSync(dest).size;
}

function highestQuality(ppm, scratch, sample, minQuality) {
  let best = null;
  let lo = minQuality;
  let hi = MAX_QUALITY;
  while (lo <= hi) {
    const quality = Math.floor((lo + hi) / 2);
    const size = encodeJpeg(ppm, scratch, quality, sample);
    if (size < MAX_BYTES) {
      best = { q: quality, size, sample };
      lo = quality + 1;
    } else {
      hi = quality - 1;
    }
  }
  return best;
}

function annotate(fit, edge, image, ppm) {
  if (!fit) return null;
  return { ...fit, edge, width: image.width, height: image.height, ppm };
}

function fitsAt(ppm, scratch, edge, image, minQuality) {
  const fit420 = annotate(highestQuality(ppm, scratch, "420", minQuality), edge, image, ppm);
  const tryChroma = fit420 && fit420.q >= TARGET_QUALITY - CHROMA_GAP;
  const fit444 = tryChroma
    ? annotate(highestQuality(ppm, scratch, "444", minQuality), edge, image, ppm)
    : null;
  return [fit444, fit420].filter(Boolean);
}

function pickTarget(fits) {
  const ready = fits.filter((fit) => fit.q >= TARGET_QUALITY);
  if (!ready.length) return null;
  const bestQ = Math.max(...ready.map((fit) => fit.q));
  const chroma = ready.find((fit) => fit.sample === "444" && fit.q >= bestQ - CHROMA_GAP);
  if (chroma) return chroma;
  return ready.find((fit) => fit.sample === "420") ?? ready[0];
}

function betterFit(current, next) {
  if (!next) return current;
  if (!current) return next;
  if (next.q !== current.q) return next.q > current.q ? next : current;
  if (next.edge !== current.edge) return next.edge > current.edge ? next : current;
  if (next.sample === "444" && current.sample !== "444") return next;
  return current;
}

function commitJpeg(candidate, dest) {
  const partial = path.join(COVERS, `.cover-${process.pid}.jpg`);
  try {
    const size = encodeJpeg(candidate.ppm, partial, candidate.q, candidate.sample);
    if (!(size < MAX_BYTES)) throw new Error(`压缩结果仍有 ${formatKB(size)}，没有低于 300KB。`);
    fs.renameSync(partial, dest);
    return size;
  } finally {
    fs.rmSync(partial, { force: true });
  }
}

function compress(imagePath, dest) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "garden-cover-"));
  const scratch = path.join(work, "scratch.jpg");
  try {
    const preview = path.join(work, "preview.ppm");
    renderPpm(imagePath, MAX_LONG_EDGE, preview);
    const previewSize = readPpmSize(preview);
    const longEdge = Math.max(previewSize.width, previewSize.height);
    if (previewSize.width < 2 || previewSize.height < 2) throw new Error("图片尺寸太小，无法做成封面。");

    const ppmByEdge = new Map([[longEdge, preview]]);
    let fallback = null;

    const searchEdges = (edges, minQuality) => {
      for (const edge of edges) {
        let ppm = ppmByEdge.get(edge);
        if (!ppm) {
          ppm = path.join(work, `edge-${edge}.ppm`);
          renderPpm(imagePath, edge, ppm);
          ppmByEdge.set(edge, ppm);
        }
        const image = readPpmSize(ppm);
        const fits = fitsAt(ppm, scratch, edge, image, minQuality);
        const chosen = pickTarget(fits);
        if (chosen) return chosen;
        for (const fit of fits) fallback = betterFit(fallback, fit);
      }
      return null;
    };

    const edges = planEdges(longEdge);
    let winner = searchEdges(edges, MIN_QUALITY) ?? fallback;
    if (!winner) {
      const emergencyEdge = Math.min(longEdge, LAST_RESORT_EDGE);
      winner = searchEdges([emergencyEdge], LAST_RESORT_QUALITY) ?? fallback;
    }
    if (!winner) throw new Error("无法把这张图压到 300KB 以下。");

    const bytes = commitJpeg(winner, dest);
    return { ...winner, bytes };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

function markdownFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...markdownFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(full);
  }
  return files;
}

function otherPostsUsing(fileName, postPath) {
  const hits = [];
  for (const file of markdownFiles(POSTS)) {
    if (file === postPath) continue;
    const parsed = splitFrontMatter(fs.readFileSync(file, "utf8"));
    if (!parsed) continue;
    const found = parsed.inner.match(/^cover:[ \t]*(.*)$/m);
    if (found && unquote(found[1]) === fileName) hits.push(file);
  }
  return hits;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && (args[0] === "-h" || args[0] === "--help")) {
    console.log(usage());
    return;
  }
  const given = args.map(blank);
  if (given.length > 2 || given.some((item) => item === null && given.length > 0 && args.length > 2)) {
    console.error(usage());
    process.exit(2);
  }
  if (args.length > 2) {
    console.error(usage());
    process.exit(2);
  }

  const picked = await promptMissing(given[0] ?? null, given[1] ?? null);
  assertTools();
  const image = resolveExisting(picked.image, "图片");
  const post = resolvePost(picked.post);
  const postsRoot = fs.realpathSync(POSTS);
  const postsRel = path.relative(postsRoot, post);
  if (postsRel.startsWith("..") || path.isAbsolute(postsRel)) {
    throw new Error("博文需要位于 content/posts/ 下。");
  }
  const ext = path.extname(post);
  if (ext.toLowerCase() !== ".md") throw new Error("博文需要是 .md 文件。");

  const fileName = `${path.basename(post, ext)}.jpg`;
  const original = fs.readFileSync(post, "utf8");
  const updated = setCover(original, fileName);

  fs.mkdirSync(COVERS, { recursive: true });
  const dest = path.join(COVERS, fileName);
  const result = compress(image, dest);
  if (updated.markdown !== original) fs.writeFileSync(post, updated.markdown);

  const sampling = result.sample === "444" ? "4:4:4" : "4:2:0";
  const coverLine = updated.previous === fileName
    ? `已是 ${fileName}`
    : updated.previous
      ? `${updated.previous} → ${fileName}`
      : `设为 ${fileName}`;
  process.stdout.write("\n");
  row("文件", pathText(dest));
  row("尺寸", `${result.width}×${result.height}`);
  row("质量", String(result.q));
  row("采样", sampling);
  row("大小", formatKB(result.bytes));
  row("博文", pathText(post));
  row("cover", coverLine);

  const shared = otherPostsUsing(fileName, post);
  if (shared.length) {
    console.error("这张封面也被其他博文使用，本次会一并换成新图：");
    for (const file of shared) console.error(`  ${pathText(file)}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
