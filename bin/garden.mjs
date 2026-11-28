#!/usr/bin/env node
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { startDev } from "../scripts/dev-server.mjs";
import { installSiteGuide } from "../scripts/site-guide.mjs";
import { printSyncReport, syncShippedFile } from "../scripts/shipped-files.mjs";
import { priorHashesFor } from "../scripts/shipped-history.mjs";
import { installManagedSkills } from "../scripts/managed-skills.mjs";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { editorsInstall, offerEditorsOnce } from "../scripts/editors-kit.mjs";
import { gardenPackageRoot, gardenSiteRoot } from "../scripts/garden-paths.mjs";
import { ensureVinextRuntime, samePath } from "../scripts/vinext-runtime.mjs";
import { langOf, siteCliLang } from "../ui/core/cli-locale.mjs";

const siteRoot = gardenSiteRoot();
const args = process.argv.slice(2);
const command = args[0] ?? "help";
const rest = args.slice(1);

function siteEnv(extra = {}) {
  const moduleRoots = [
    path.join(siteRoot, "node_modules"),
    path.join(gardenPackageRoot, "node_modules"),
  ].filter((dir) => fs.existsSync(dir));
  const inherited = (process.env.NODE_PATH ?? "").split(path.delimiter).filter(Boolean);
  const nodePath = [...new Set([...moduleRoots, ...inherited])].join(path.delimiter);
  return {
    ...process.env,
    ...extra,
    GARDEN_SITE: siteRoot,
    ...(nodePath ? { NODE_PATH: nodePath } : {}),
    WRANGLER_LOG_PATH:
      process.env.WRANGLER_LOG_PATH ?? path.join(siteRoot, ".wrangler", "wrangler.log"),
  };
}

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

function runNode(script, scriptArgs = [], { cwd = siteRoot, env } = {}) {
  const result = spawnSync(process.execPath, [path.join(gardenPackageRoot, script), ...scriptArgs], {
    cwd,
    env: env ?? siteEnv(),
    stdio: "inherit",
  });
  // A non-zero exit or a signal (status null) stops the command with a failure.
  if (result.status !== 0) process.exit(result.status || 1);
}

function resolveVinext() {
  const require = createRequire(path.join(gardenPackageRoot, "package.json"));
  try {
    const vinextRoot = path.dirname(require.resolve("vinext/package.json"));
    const manifest = JSON.parse(fs.readFileSync(path.join(vinextRoot, "package.json"), "utf8"));
    const bin = typeof manifest.bin === "string" ? manifest.bin : manifest.bin.vinext;
    return path.join(vinextRoot, bin);
  } catch {
    for (const candidate of [
      path.join(siteRoot, "node_modules", "vinext", "dist", "cli.js"),
      path.join(gardenPackageRoot, "node_modules", "vinext", "dist", "cli.js"),
    ]) {
      if (fs.existsSync(candidate)) return candidate;
    }
    fail("找不到 vinext。请在站点目录运行 npm install。");
  }
}

function ensurePublic() {
  const dest = path.join(siteRoot, "public");
  fs.mkdirSync(dest, { recursive: true });
  for (const name of ["favicon.svg", "apple-touch-icon.png", "og.png"]) {
    const from = path.join(gardenPackageRoot, "public", name);
    const to = path.join(dest, name);
    if (fs.existsSync(from) && !fs.existsSync(to)) fs.copyFileSync(from, to);
  }
  const imagesFrom = path.join(gardenPackageRoot, "public", "images");
  const imagesTo = path.join(dest, "images");
  if (fs.existsSync(imagesFrom) && !fs.existsSync(imagesTo)) {
    fs.cpSync(imagesFrom, imagesTo, { recursive: true });
  }
}

function printGiscusGuide(lang = siteCliLang(siteRoot)) {
  if (lang === "en") {
    process.stdout.write(`Comments are disabled by default. Configure Giscus before publishing, or GitHub Actions builds will fail:
  1. Prepare a public GitHub repository and enable Discussions. A public source repo works directly; a private source repo needs a separate public repo.
  2. Open https://giscus.app, install the Giscus App for that repository, and pick a category.
  3. Set GISCUS_REPO, GISCUS_REPO_ID, GISCUS_CATEGORY, and GISCUS_CATEGORY_ID in .env.local.
  4. Add the same four variables under Settings -> Secrets and variables -> Actions -> Variables in your source repository.
Placeholder values do not count as configured. To publish without comments, set the Actions Variable GISCUS_DISABLED to 1.
`);
    return;
  }
  process.stdout.write(`评论默认关闭。发布前要接上自己的 Giscus，留空会让 GitHub Actions 构建失败：
  1. 准备一个公开 GitHub 仓库，并开启 Discussions。公开源码仓库可以直接用；私有源码要另建一个公开仓库。
  2. 打开 https://giscus.app/zh-CN ，安装 Giscus App，只授权这个仓库，并选一个分类。
  3. 把仓库、仓库 ID、分类、分类 ID 写入 .env.local 的 GISCUS_REPO、GISCUS_REPO_ID、GISCUS_CATEGORY、GISCUS_CATEGORY_ID。
  4. 在源码仓库 Settings → Secrets and variables → Actions → Variables 写入同样四项。
示例值不会被当成已配置。确定不开放评论时，把 Actions Variable GISCUS_DISABLED 设为 1。
`);
}

function ensureEnv() {
  // CI injects the real values. Copying .env.example there would fill any
  // unset key with a sample, which used to turn comments on for owner/repository.
  if (process.env.GITHUB_ACTIONS === "true") return;
  const lang = siteCliLang(siteRoot);
  const example = path.join(gardenPackageRoot, lang === "en" ? ".env.en.example" : ".env.example");
  const local = path.join(siteRoot, ".env.local");
  if (!fs.existsSync(local) && fs.existsSync(example)) {
    fs.copyFileSync(example, local);
    printGiscusGuide(lang);
  }
}

function vinextRoot() {
  return ensureVinextRuntime({
    siteRoot,
    gardenPackageRoot,
    lang: siteCliLang(siteRoot),
  });
}

function publishDist(fromRoot) {
  const from = path.join(fromRoot, "dist");
  const to = path.join(siteRoot, "dist");
  if (!fs.existsSync(from) || samePath(from, to)) return;
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
}

function shippedSiteFiles(destinationRoot, lang) {
  const template = (name) => path.join(gardenPackageRoot, "templates", "site", name);
  return [
    { name: "Makefile", from: template(lang === "en" ? "Makefile.en" : "Makefile") },
    { name: "AGENTS.md", from: template(lang === "en" ? "AGENTS.en.md" : "AGENTS.md") },
    { name: "scripts/check-lockfile-registry.mjs", from: path.join(gardenPackageRoot, "scripts", "check-lockfile-registry.mjs") },
    { name: "scripts/update-engine.mjs", from: path.join(gardenPackageRoot, "scripts", "update-engine.mjs") },
    { name: "scripts/compress-cover.mjs", from: path.join(gardenPackageRoot, "scripts", "compress-cover.mjs") },
  ];
}

/** Missing files are copied. An unmodified older copy is replaced. Any other difference stays. */
function syncShippedSiteFiles(destinationRoot, lang, report) {
  for (const file of shippedSiteFiles(destinationRoot, lang)) {
    if (!fs.existsSync(file.from)) continue;
    const target = path.join(destinationRoot, file.name);
    const bytes = fs.readFileSync(file.from);
    let result = syncShippedFile({ target, bytes });
    if (result.conflict) {
      result = syncShippedFile({
        target,
        bytes,
        priorHashes: priorHashesFor(gardenPackageRoot, path.relative(gardenPackageRoot, file.from)),
      });
    }
    const item = { name: file.name, localPath: target, gardenPath: file.from };
    if (result.overwritten) report.overwritten.push(item);
    else if (result.wrote) report.added.push(item);
    if (result.conflict) report.conflicts.push(item);
  }
}

async function ensureSiteKit(destinationRoot = siteRoot) {
  const lang = siteCliLang(destinationRoot);
  if (!samePath(destinationRoot, gardenPackageRoot)) {
    const report = { added: [], overwritten: [], conflicts: [] };
    syncShippedSiteFiles(destinationRoot, lang, report);
    const skills = installSkill(destinationRoot, { lang });
    report.added.push(...skills.added);
    report.overwritten.push(...skills.overwritten);
    report.conflicts.push(...skills.conflicts);
    printSyncReport(report, lang);
    if (process.env.GARDEN_SKIP_HOOKS !== "1") installHook(destinationRoot, { quiet: true, lang });
  }
  await offerEditorsOnce(destinationRoot, lang);
}

const HOOK_MARKER = "# garden: ui check";
const HOOK_SCRIPT = `#!/bin/sh
${HOOK_MARKER}
if [ ! -d node_modules/hd-garden ]; then
  echo "garden 还没安装（先运行 npm install），这次跳过 ui 检查。" >&2
  exit 0
fi
exec npx --no-install garden ui check --staged --quiet
`;
const HOOK_SCRIPT_EN = `#!/bin/sh
${HOOK_MARKER}
if [ ! -d node_modules/hd-garden ]; then
  echo "garden is not installed yet (run npm install first); skipping ui check." >&2
  exit 0
fi
exec npx --no-install garden ui check --staged --quiet
`;

/** Installs the pre-commit hook unless the repository already has one. */
function installHook(destinationRoot = siteRoot, { quiet = false, force = false, lang = siteCliLang(destinationRoot) } = {}) {
  const result = spawnSync("git", ["rev-parse", "--git-path", "hooks/pre-commit"], { cwd: destinationRoot, encoding: "utf8" });
  if (result.status !== 0) {
    if (!quiet) process.stdout.write(lang === "en" ? "Not a git repository; skipping pre-commit hook installation.\n" : "这里不是 git 仓库，没有安装提交前检查。\n");
    return;
  }
  const hookPath = path.resolve(destinationRoot, result.stdout.trim());
  if (fs.existsSync(hookPath)) {
    const current = fs.readFileSync(hookPath, "utf8");
    if (current.includes(HOOK_MARKER) && !force) {
      if (!quiet) process.stdout.write(lang === "en" ? "Pre-commit hook is already installed.\n" : "提交前检查已经装好了。\n");
      return;
    }
    if (!current.includes(HOOK_MARKER)) {
      process.stdout.write(
        lang === "en"
          ? `Existing pre-commit hook kept. Add this line to ${path.relative(destinationRoot, hookPath)}:\n  npx --no-install garden ui check --staged --quiet\n`
          : `已有 pre-commit 钩子，没有覆盖。请把这一行加进 ${path.relative(destinationRoot, hookPath)}：\n  npx --no-install garden ui check --staged --quiet\n`,
      );
      return;
    }
  }
  fs.mkdirSync(path.dirname(hookPath), { recursive: true });
  fs.writeFileSync(hookPath, lang === "en" ? HOOK_SCRIPT_EN : HOOK_SCRIPT, { mode: 0o755 });
  fs.chmodSync(hookPath, 0o755);
  process.stdout.write(
    lang === "en"
      ? "Installed pre-commit hook: staged posts will be checked for valid ui blocks before commit.\n"
      : "已安装提交前检查：提交时会检查暂存稿件里的 ui 块。\n",
  );
}

async function prepare() {
  ensureEnv();
  ensurePublic();
  fs.mkdirSync(path.join(siteRoot, "content", "posts"), { recursive: true });
  await ensureSiteKit();
}

async function sync({ refreshLinks = false } = {}) {
  if (!fs.existsSync(path.join(siteRoot, "site.config.yaml"))) {
    fail(`当前目录不是 Garden 站点（缺少 site.config.yaml）：${siteRoot}`);
  }
  await prepare();
  // Same path as `garden links` / formal build: collect Markdown URLs (incl. drafts),
  // refresh link-assets.json + public assets, then regenerate. Failures keep usable cache.
  if (refreshLinks && process.env.GARDEN_OFFLINE !== "1") {
    const links = spawnSync(process.execPath, [path.join(gardenPackageRoot, "scripts/link-assets.mjs"), "--dev"], { cwd: siteRoot, env: siteEnv(), stdio: "inherit" });
    if (links.status !== 0) console.warn("链接资源：刷新失败，沿用可用缓存");
  }
  runNode("scripts/build-content.mjs");
}

function upsertEnv(text, key, value) {
  const pattern = new RegExp(`^${key}=.*$`, "m");
  if (pattern.test(text)) return text.replace(pattern, `${key}=${value}`);
  return `${text.endsWith("\n") || text.length === 0 ? text : `${text}\n`}${key}=${value}\n`;
}

function currentGitHubToken() {
  const result = spawnSync("gh", ["auth", "token"], { encoding: "utf8" });
  if (result.status !== 0) return "";
  return result.stdout.trim();
}

/** Local dev signs in as the gh user. Production keeps the OAuth app on the worker. */
function ensureDevGitHubLogin() {
  const local = path.join(siteRoot, ".env.local");
  let text = fs.existsSync(local) ? fs.readFileSync(local, "utf8") : "";
  text = upsertEnv(text, "GARDEN_DEV", "1");
  const token = currentGitHubToken();
  if (token) text = upsertEnv(text, "GITHUB_DEV_TOKEN", token);
  if (!/^GITHUB_SESSION_SECRET=\S+/m.test(text)) {
    text = upsertEnv(text, "GITHUB_SESSION_SECRET", randomBytes(32).toString("base64url"));
  }
  const next = text.endsWith("\n") ? text : `${text}\n`;
  if (!fs.existsSync(local) || fs.readFileSync(local, "utf8") !== next) fs.writeFileSync(local, next);
}

async function runVinext(vinextArgs, { copyDist = false } = {}) {
  const cwd = vinextRoot();
  if (vinextArgs[0] === "dev") {
    const { finished } = await startDev({ cwd, executable: resolveVinext(), args: vinextArgs.slice(1), env: siteEnv(), prepare: () => sync({ refreshLinks: true }) });
    const result = await finished;
    if (result.status !== 0) process.exit(result.status || 1);
    return;
  }
  await sync();
  const result = spawnSync(process.execPath, [resolveVinext(), ...vinextArgs], {
    cwd,
    env: siteEnv(),
    stdio: "inherit",
  });
  if (copyDist) publishDist(cwd);
  // A non-zero exit or a signal (status null) stops the command with a failure.
  if (result.status !== 0) process.exit(result.status || 1);
}

const EN_TEMPLATE_VARIANTS = new Set(["site.config.en.yaml", "Makefile.en", "README.en.md"]);

function copyTemplate(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "AGENTS.md" || entry.name === "AGENTS.en.md" || EN_TEMPLATE_VARIANTS.has(entry.name)) continue;
    const source = path.join(from, entry.name);
    const destination = path.join(to, entry.name);
    if (entry.isDirectory()) copyTemplate(source, destination);
    else if (!fs.existsSync(destination)) fs.copyFileSync(source, destination);
  }
}

function parseInitArgs(argv) {
  let locale = process.env.GARDEN_LOCALE ?? "";
  const positional = [];
  const hasLocaleFlag = argv.includes("--locale");
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--locale") {
      locale = argv[i + 1] ?? "";
      i += 1;
      continue;
    }
    if (arg.startsWith("--locale=")) {
      locale = arg.slice("--locale=".length);
      continue;
    }
    if (/^locale\s*[:=]/iu.test(arg)) {
      locale = arg.replace(/^locale\s*[:=]\s*/iu, "");
      continue;
    }
    positional.push(arg);
  }
  void hasLocaleFlag;
  return {
    destination: path.resolve(positional[0] ?? "."),
    lang: langOf(locale),
  };
}

function writeEngineDependency(destination) {
  const engine = JSON.parse(fs.readFileSync(path.join(gardenPackageRoot, "package.json"), "utf8"));
  const sitePkgPath = path.join(destination, "package.json");
  const sitePkg = JSON.parse(fs.readFileSync(sitePkgPath, "utf8"));
  const dependencies = { ...(sitePkg.dependencies ?? {}) };
  if (engine.name !== "garden") delete dependencies.garden;
  dependencies[engine.name] = `^${engine.version}`;
  sitePkg.dependencies = dependencies;
  fs.writeFileSync(sitePkgPath, `${JSON.stringify(sitePkg, null, 2)}\n`);
}

async function initSite() {
  const { destination, lang } = parseInitArgs(rest);
  const template = path.join(gardenPackageRoot, "templates", "site");
  if (!fs.existsSync(template)) fail("Garden 包里缺少 templates/site。");
  if (fs.existsSync(path.join(destination, "site.config.yaml"))) {
    fail(lang === "en" ? `Directory is already a Garden site: ${destination}` : `目录已是 Garden 站点：${destination}`);
  }
  copyTemplate(template, destination);
  if (lang === "en") {
    for (const [srcName, destName] of [
      ["site.config.en.yaml", "site.config.yaml"],
      ["Makefile.en", "Makefile"],
      ["README.en.md", "README.md"],
    ]) {
      const srcFile = path.join(template, srcName);
      if (fs.existsSync(srcFile)) {
        fs.copyFileSync(srcFile, path.join(destination, destName));
      }
    }
    const enWorkflow = path.join(gardenPackageRoot, "templates", "workflows", "pages.en.yml");
    if (fs.existsSync(enWorkflow)) {
      const workflowDest = path.join(destination, ".github", "workflows", "pages.yml");
      fs.mkdirSync(path.dirname(workflowDest), { recursive: true });
      fs.copyFileSync(enWorkflow, workflowDest);
    }
  }
  installSiteGuide({ engineRoot: gardenPackageRoot, siteRoot: destination, lang });
  syncShippedSiteFiles(destination, lang, { added: [], overwritten: [], conflicts: [] });
  writeEngineDependency(destination);
  process.stdout.write(lang === "en" ? `Created site: ${destination}\n` : `已创建站点：${destination}\n`);
  installSkill(destination, { lang });
  await offerEditorsOnce(destination, lang);
  if (lang === "en") {
    process.stdout.write("Next steps:\n");
    process.stdout.write(`  cd ${destination}\n`);
    process.stdout.write("  npm install\n");
    process.stdout.write("  Configure comments in four steps below, then start writing\n");
    process.stdout.write("  make new TITLE=\"Hello, World\" SLUG=hello\n");
    process.stdout.write("  make dev\n");
    printGiscusGuide("en");
    return;
  }
  process.stdout.write("下一步：\n");
  process.stdout.write(`  cd ${destination}\n`);
  process.stdout.write("  npm install\n");
  process.stdout.write("  按下面四步接上评论，再写文章\n");
  process.stdout.write("  make new TITLE=\"你好，世界\" SLUG=hello\n");
  process.stdout.write("  make dev\n");
  printGiscusGuide("zh");
}

function editorInstallFlags(argv) {
  const known = new Set(["--vscode", "--typora", "--yes"]);
  for (const arg of argv) {
    if (!known.has(arg)) {
      const lang = siteCliLang(siteRoot);
      fail(lang === "en" ? `Unknown option: ${arg}` : `未知参数：${arg}`);
    }
  }
  return {
    vscode: argv.includes("--vscode"),
    typora: argv.includes("--typora"),
    yes: argv.includes("--yes"),
  };
}

async function editorsCommand(argv) {
  const lang = siteCliLang(siteRoot);
  const sub = argv[0];
  if (sub !== "install") {
    fail(
      lang === "en"
        ? "Usage: garden editors install [--vscode] [--typora] [--yes]"
        : "用法：garden editors install [--vscode] [--typora] [--yes]",
    );
  }
  const status = await editorsInstall(siteRoot, lang, editorInstallFlags(argv.slice(1)));
  if (status) process.exit(status);
}

function installSkill(destinationRoot = siteRoot, { lang = siteCliLang(destinationRoot) } = {}) {
  return installManagedSkills({ engineRoot: gardenPackageRoot, siteRoot: destinationRoot, lang });
}

function help() {
  process.stdout.write(`Garden 命令：
  garden dev [--worker]   同步内容并本地预览（默认 Node RSC；--worker 使用 Cloudflare workerd）
  garden build            同步内容并构建静态站点
  garden start            启动已构建的服务
  garden sync             只从 Markdown 生成索引
  garden new              创建文章草稿
  garden embed            打印可粘贴的规范化视频链接或网页地址
  garden links            重新拉取外链图标与卡片元数据（dev / build 时也会自动做）
  garden images           读取新的远程图片尺寸，写入 .garden/image-sizes.json（build 时会自动做）
  garden files            读取 Compose <file> 里远程文件的大小，写入 file-sizes.json（build 时会自动做）
  garden init [目录]      创建只含稿和配置的新站点
  garden check <文章.md>  检查一篇博文的硬性结构
  garden verify [文章.md|--diff|--rendered] 全量/单篇/改动文档严格预检（包含草稿；make check 使用）
  garden ui <子命令>      Intelligent UI：scan、check、apply、prompt、schema、catalog
  garden hooks            安装提交前检查（检查暂存稿件里的 ui 块）
  garden editors install  安装 Intelligent UI 插件到 VS Code / Cursor 与 Typora（--vscode、--typora、--yes）
  garden agents           仅在缺失时安装站点 AGENTS.md，保留已有指南
  garden engine [版本]    从官方 npm 升级 hd-garden；--publish 只在工作区全是引擎文件时提交并推送
  garden skill            把引擎自带的 skill 装进当前站点
  garden pages:validate   检查 dist/client
  garden pages:prepare    写入公开产物仓库
  garden webmentions      发送 Webmentions
`);
}

async function main() {
  switch (command) {
    case "help":
    case "--help":
    case "-h":
      help();
      break;
    case "sync":
      await sync();
      break;
    case "dev":
      // Preview drafts by default, without overriding an explicit opt-out.
      // Scoped to this CLI process: sync, Vinext and its watcher inherit it;
      // later build/check commands do not.
      process.env.CONTENT_INCLUDE_DRAFTS ??= "1";
      if (rest.includes("--worker")) process.env.GARDEN_DEV_WORKER = "1";
      else process.env.GARDEN_DEV_WORKER ??= "0";
      ensureDevGitHubLogin();
      await runVinext(["dev", ...rest.filter((arg) => arg !== "--worker")]);
      break;
    case "build":
      // Favicons are refetched on every build; failures fall back to link-assets.json.
      if (process.env.GARDEN_OFFLINE !== "1") runNode("scripts/link-assets.mjs");
      // Remote image sizes: only new images are probed; the rest come from image-sizes.json.
      if (process.env.GARDEN_OFFLINE !== "1") runNode("scripts/image-sizes.mjs");
      // Sizes of remote files in Compose file components; failures fall back to file-sizes.json.
      if (process.env.GARDEN_OFFLINE !== "1") runNode("scripts/file-sizes.mjs");
      await runVinext(["build", ...rest], { copyDist: true });
      // /favicon.ico from the site's own icon (brand.favicon).
      runNode("scripts/favicon-ico.mjs");
      // Pages for old addresses listed under redirects in site.config.yaml (static export only).
      if (process.env.STATIC_EXPORT === "1") {
        // What the export wrote for empty dynamic routes (ui/garden/static-params.mjs).
        runNode("scripts/static-placeholders.mjs");
        runNode("scripts/redirects.mjs");
        // <html lang="en"> on the English handbook pages.
        runNode("scripts/html-lang.mjs");
        // 404.html also under basePath when the host serves that folder alone.
        runNode("scripts/static-404.mjs");
        runNode("scripts/rendered-site.mjs");
      }
      break;
    case "links":
      runNode("scripts/link-assets.mjs");
      break;
    case "images":
      runNode("scripts/image-sizes.mjs");
      break;
    case "files":
      runNode("scripts/file-sizes.mjs");
      break;
    case "start":
      await runVinext(["start", ...rest]);
      break;
    case "new":
      runNode("scripts/new-post.mjs", rest);
      break;
    case "embed":
      runNode("scripts/fetch-embed.mjs", rest);
      break;
    case "verify":
      if (rest[0] === "--rendered") {
        if (rest.length !== 1) fail("Usage: garden verify --rendered");
        runNode("scripts/rendered-site.mjs");
      } else {
        runNode("scripts/check-site.mjs", rest);
      }
      break;
    case "check":
      runNode("scripts/check-post.mjs", rest);
      break;
    case "ui":
      runNode("scripts/ui-cli.mjs", rest, { cwd: process.cwd() });
      break;
    case "hooks":
      installHook(siteRoot, { force: rest.includes("--force") });
      break;
    case "editors":
      await editorsCommand(rest);
      break;
    case "init":
      await initSite();
      break;
    case "agents": {
      if (samePath(siteRoot, gardenPackageRoot)) fail("This command is for a Garden site, not the engine repository.");
      if (!fs.existsSync(path.join(siteRoot, "site.config.yaml"))) fail("Not a Garden site: missing site.config.yaml");
      const lang = siteCliLang(siteRoot);
      const created = installSiteGuide({ engineRoot: gardenPackageRoot, siteRoot, lang });
      process.stdout.write(lang === "en" ? (created ? "Created AGENTS.md\n" : "Kept existing AGENTS.md\n") : (created ? "已创建 AGENTS.md\n" : "保留已有 AGENTS.md\n"));
      break;
    }
    case "engine": {
      if (samePath(siteRoot, gardenPackageRoot)) {
        fail(siteCliLang(siteRoot) === "en"
          ? "garden engine upgrades a site dependency. Do not run it in the engine repository."
          : "garden engine 只在站点仓库里升级依赖，不在引擎仓库里运行。");
      }
      if (rest.includes("--publish") && rest.some((arg) => arg !== "--publish")) {
        fail(siteCliLang(siteRoot) === "en"
          ? "Usage: garden engine [latest|x.y.z] or garden engine --publish"
          : "用法：garden engine [latest|x.y.z] 或 garden engine --publish");
      }
      runNode("scripts/update-engine.mjs", rest);
      break;
    }
    case "skill":
    case "skills": {
      const skills = installSkill();
      printSyncReport({ added: skills.added, overwritten: skills.overwritten, conflicts: skills.conflicts }, siteCliLang(siteRoot));
      break;
    }
    case "pages:validate":
      runNode("scripts/prepare-pages-output.mjs", [
        rest[0] ?? path.join(siteRoot, "dist", "client"),
      ]);
      break;
    case "pages:prepare":
      runNode("scripts/prepare-pages-output.mjs", rest);
      break;
    case "webmentions":
      runNode("scripts/send-webmentions.mjs", rest);
      break;
    default:
      fail(`未知命令：${command}`);
  }
}

await main();
