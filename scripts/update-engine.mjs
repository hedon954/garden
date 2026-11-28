#!/usr/bin/env node
// Bump hd-garden from registry.npmjs.org, wait out CDN lag, and keep the
// lockfile CI-safe. After make skill / make check, `--publish` commits and
// pushes only when the working tree contains engine files and nothing else.
// Usage:
//   garden engine              # latest
//   garden engine 0.15.2
//   garden engine --publish
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ALLOWED_REGISTRY, foreignResolved } from "./check-lockfile-registry.mjs";

const PACKAGE = "hd-garden";
const WAIT_MS = 5_000;
const WAIT_ATTEMPTS = 24;
const ENGINE_FILES = new Set(["package.json", "package-lock.json"]);
const ENGINE_SCRIPTS = new Set([
  "scripts/check-lockfile-registry.mjs",
  "scripts/compress-cover.mjs",
  "scripts/update-engine.mjs",
]);

export function isEnginePath(file) {
  return ENGINE_FILES.has(file) || file.startsWith(".agents/skills/") || ENGINE_SCRIPTS.has(file);
}

function siteLang(root = process.cwd()) {
  try {
    const raw = fs.readFileSync(path.join(root, "site.config.yaml"), "utf8");
    return /^locale:\s*en/imu.test(raw) ? "en" : "zh";
  } catch {
    return "zh";
  }
}

/** Which working-tree paths may be committed as an engine upgrade. */
export function enginePublishPlan(paths) {
  const extra = paths.filter((file) => !isEnginePath(file));
  const engine = paths.filter(isEnginePath);
  if (!paths.length) return { action: "empty", extra, engine };
  if (extra.length) return { action: "skip", extra, engine };
  return { action: "publish", extra, engine };
}

/** `latest`, or a published x.y.z (optional leading ~ or ^). */
export function parseEngineSpec(raw) {
  const spec = (raw ?? "").trim() || "latest";
  if (spec === "latest") return { kind: "latest" };
  const version = spec.replace(/^[~^]/, "");
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
    const error = new Error("bad-spec");
    error.spec = raw;
    throw error;
  }
  return { kind: "version", version };
}

function messages(lang) {
  const en = lang === "en";
  return {
    badSpec: (raw) => en
      ? `Unrecognized version "${raw}". Pass latest or a published x.y.z, for example 0.15.2.`
      : `无法识别版本「${raw}」。请传 latest 或已发布的 x.y.z，例如 0.15.2。`,
    notRepo: en ? "This directory is not a git repository. Skipped commit and push." : "当前目录不是 git 仓库，已跳过提交/推送。",
    nothing: en ? "No engine changes to publish" : "没有需要发布的引擎改动",
    skipped: en ? "The working tree has changes outside the engine. Skipped commit and push:" : "工作区还有引擎以外的改动，已跳过提交/推送：",
    still: en ? "Engine files are still in the working tree. After the other diffs are handled, run:" : "引擎相关文件仍留在工作区，处理完其它 diff 后再运行：",
    retry: "  npx garden engine --publish",
    current: (version) => en ? `Current ${PACKAGE}: ${version}` : `当前 ${PACKAGE}: ${version}`,
    waiting: (label, attempt) => en
      ? `npm does not have ${PACKAGE}@${label} yet. Retrying in ${WAIT_MS / 1000}s (${attempt}/${WAIT_ATTEMPTS})`
      : `npm 尚未提供 ${PACKAGE}@${label}，${WAIT_MS / 1000}s 后重试（${attempt}/${WAIT_ATTEMPTS}）`,
    gaveUp: en
      ? `After ${WAIT_ATTEMPTS} tries, ${ALLOWED_REGISTRY} still does not have that version.`
      : `等待 ${WAIT_ATTEMPTS} 次后，${ALLOWED_REGISTRY} 仍没有该版本。`,
    target: (version) => en ? `Target ${PACKAGE}: ${version}  ← ${ALLOWED_REGISTRY}` : `目标 ${PACKAGE}: ${version}  ← ${ALLOWED_REGISTRY}`,
    mismatch: (installed, version) => en
      ? `node_modules/${PACKAGE} is still ${installed} after install; expected ${version}`
      : `安装后 node_modules/${PACKAGE} 仍是 ${installed}，期望 ${version}`,
    updated: (installed) => en
      ? `${PACKAGE} is now ${installed}. The Makefile will sync skills and run a full check next.`
      : `${PACKAGE} 已更新为 ${installed}。接下来由 Makefile 同步 skill 并全量校验。`,
    pushed: (version) => en ? `Pushed hd-garden ${version}` : `已推送 hd-garden ${version}`,
    commit: (version) => en ? `chore: upgrade hd-garden to ${version}` : `chore: 将 hd-garden 升级到 ${version}`,
    lockOk: (file) => en ? `${file}: every resolved URL is on ${ALLOWED_REGISTRY}` : `${file}: 全部 resolved 都在 ${ALLOWED_REGISTRY}`,
    lockBad: (file, count) => en
      ? `${file}: ${count} packages resolve outside ${ALLOWED_REGISTRY}:`
      : `${file}: ${count} 个包的 resolved 不在 ${ALLOWED_REGISTRY}：`,
    lockMore: (count) => en ? `  … ${count} more` : `  …… 另外 ${count} 个`,
    lockHint: en
      ? "Put a mirror in your own .npmrc. Do not write it into the lockfile."
      : "镜像请写在自己的 .npmrc 里，不要进锁文件。",
    missing: en ? "not installed" : "未安装",
    npmFail: (status, pathname) => en ? `npm read failed: ${status} ${pathname}` : `读取 npm 失败：${status} ${pathname}`,
  };
}

function currentVersion(lang) {
  const t = messages(lang);
  try {
    return JSON.parse(fs.readFileSync("node_modules/hd-garden/package.json", "utf8")).version;
  } catch {
    try {
      return JSON.parse(fs.readFileSync("package.json", "utf8")).dependencies?.[PACKAGE] ?? t.missing;
    } catch {
      return t.missing;
    }
  }
}

async function npmPackument(pathname, lang) {
  const res = await fetch(new URL(pathname, ALLOWED_REGISTRY), {
    headers: { accept: "application/json", "cache-control": "no-cache", pragma: "no-cache" },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(messages(lang).npmFail(res.status, pathname));
  return res.json();
}

async function waitForVersion(spec, lang) {
  const t = messages(lang);
  const label = spec.kind === "latest" ? "latest" : spec.version;
  const pathname = spec.kind === "latest" ? `${PACKAGE}/latest` : `${PACKAGE}/${spec.version}`;
  for (let attempt = 1; attempt <= WAIT_ATTEMPTS; attempt += 1) {
    const body = await npmPackument(pathname, lang);
    const version = body?.version;
    if (typeof version === "string" && version) return version;
    if (attempt === WAIT_ATTEMPTS) break;
    console.error(t.waiting(label, attempt));
    await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  }
  throw new Error(t.gaveUp);
}

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function gitLines(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (result.stderr) process.stderr.write(result.stderr);
    process.exit(result.status ?? 1);
  }
  return result.stdout.split("\n").map((line) => line.trimEnd()).filter(Boolean);
}

function porcelainPath(line) {
  const raw = line.slice(3);
  const unquoted = raw.startsWith('"') ? JSON.parse(raw) : raw;
  const renamed = unquoted.split(" -> ").pop();
  return renamed ?? unquoted;
}

function workingTreePaths() {
  return gitLines(["status", "--porcelain", "-uall"]).map(porcelainPath);
}

function assertOfficialLockfile(lang) {
  const t = messages(lang);
  const file = "package-lock.json";
  const offenders = foreignResolved(JSON.parse(fs.readFileSync(file, "utf8")));
  if (!offenders.length) {
    console.log(t.lockOk(file));
    return;
  }
  console.error(t.lockBad(file, offenders.length));
  for (const { name, resolved } of offenders.slice(0, 20)) console.error(`  ${name}  ${resolved}`);
  if (offenders.length > 20) console.error(t.lockMore(offenders.length - 20));
  console.error(t.lockHint);
  process.exit(1);
}

function publishIfPure(lang) {
  const t = messages(lang);
  const inside = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (inside.status !== 0 || inside.stdout.trim() !== "true") {
    console.error(t.notRepo);
    process.exit(1);
  }

  const plan = enginePublishPlan(workingTreePaths());
  if (plan.action === "empty") {
    console.log(t.nothing);
    return;
  }
  if (plan.action === "skip") {
    console.log(t.skipped);
    for (const file of plan.extra) console.log(`  ${file}`);
    if (plan.engine.length) {
      console.log(t.still);
      console.log(t.retry);
    }
    return;
  }

  const version = currentVersion(lang);
  run("git", ["add", "--", ...plan.engine]);
  run("git", ["commit", "-m", t.commit(version)]);
  run("git", ["push", "origin", "HEAD"]);
  console.log(t.pushed(version));
}

async function install(specArg, lang) {
  const t = messages(lang);
  const spec = parseEngineSpec(specArg);
  const from = currentVersion(lang);
  console.log(t.current(from));
  const version = await waitForVersion(spec, lang);
  console.log(t.target(version));
  // fetch() above bypasses the HTTP cache. npm's own packument cache can still
  // hold the pre-publish document and report ETARGET for a version that exists.
  run("npm", ["install", `${PACKAGE}@${version}`, "--save", "--prefer-online", `--registry=${ALLOWED_REGISTRY}`]);
  assertOfficialLockfile(lang);
  const installed = currentVersion(lang);
  if (installed !== version) {
    console.error(t.mismatch(installed, version));
    process.exit(1);
  }
  console.log(t.updated(installed));
}

async function main() {
  const lang = siteLang();
  if (process.argv[2] === "--publish") {
    publishIfPure(lang);
    return;
  }
  try {
    await install(process.argv[2], lang);
  } catch (error) {
    if (error instanceof Error && error.message === "bad-spec") {
      console.error(messages(lang).badSpec(error.spec));
      process.exit(2);
    }
    throw error;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
