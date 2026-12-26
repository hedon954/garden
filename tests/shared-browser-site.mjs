import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { writeFeatureTitleFixture } from "./feature-title-fixture.mjs";
import { writePunctuationFixture } from "./punctuation-fixture.mjs";
import { writeReadingNavigationFixture } from "./reading-navigation-fixture.mjs";
import { writeRenderingFixture } from "./rendering-fixture.mjs";
import { writeTocFollowFixture } from "./toc-follow-fixture.mjs";

const root = path.resolve(import.meta.dirname, "..");

const MIME = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".txt": "text/plain",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

function setPostDate(filePath, date) {
  const text = fs.readFileSync(filePath, "utf8");
  fs.writeFileSync(filePath, text.replace(/^date:\s*[^\n]+/mu, `date: ${date}`));
}

export function writeSharedBrowserFixture(site) {
  writeTocFollowFixture(site);
  writePunctuationFixture(site);
  writeReadingNavigationFixture(site);
  writeRenderingFixture(site);
  writeFeatureTitleFixture(site);

  // Keep title-fixture newest so #ft on "/" always renders it while the other four
  // fixtures appear directly in the homepage recent-updates list for client Link tests.
  setPostDate(path.join(site, "content/posts/title-fixture.md"), "2026-01-10");
  setPostDate(path.join(site, "content/posts/rendering-fixture.md"), "2026-01-09");
  setPostDate(path.join(site, "content/posts/long-reading-fixture.md"), "2026-01-08");
  setPostDate(path.join(site, "content/posts/toc-fixture.md"), "2026-01-07");
  setPostDate(path.join(site, "content/posts/punctuation-fixture.md"), "2026-01-06");

  const config = fs.readFileSync(path.join(root, "templates/site/site.config.en.yaml"), "utf8");
  fs.writeFileSync(path.join(site, "site.config.yaml"), config.replace(/^name:.*$/m, "name: Garden"));
  fs.writeFileSync(path.join(site, ".env.local"), "WEBMENTION_IO_DOMAIN=\n");
}

export async function buildStaticFixtureSite(site, logPath) {
  const log = logPath ? fs.openSync(logPath, "w") : null;
  try {
    const status = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [path.join(root, "bin/garden.mjs"), "build"], {
        cwd: root,
        env: {
          ...process.env,
          GARDEN_SITE: site,
          STATIC_EXPORT: "1",
          GARDEN_OFFLINE: "1",
          GARDEN_SKIP_EDITORS: "1",
          CI: "1",
          GITHUB_ACTIONS: "true",
          GISCUS_DISABLED: "1",
        },
        stdio: log !== null ? ["ignore", log, log] : "inherit",
      });
      child.once("exit", resolve);
      child.once("error", reject);
    });
    if (status !== 0) {
      const hint = logPath ? ` (see ${logPath})` : "";
      throw new Error(`Shared browser fixture build exited with ${status}${hint}`);
    }
  } finally {
    if (log !== null) fs.closeSync(log);
  }
}

export async function buildSharedBrowserSite() {
  fs.mkdirSync(path.join(root, ".garden"), { recursive: true });
  const dir = fs.mkdtempSync(path.join(root, ".garden/shared-browser-site-"));
  const logPath = path.join(dir, "build.log");
  writeSharedBrowserFixture(dir);
  try {
    await buildStaticFixtureSite(dir, logPath);
  } catch (error) {
    if (fs.existsSync(logPath)) {
      const tail = fs.readFileSync(logPath, "utf8").slice(-4000);
      process.stderr.write(`${tail}\n`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
    throw error;
  }
  return dir;
}

export async function serveExportedSite(exported) {
  const server = http.createServer((req, res) => {
    let file = path.resolve(exported, "." + decodeURIComponent(new URL(req.url, "http://localhost").pathname));
    if (!file.startsWith(exported + path.sep) && file !== exported) {
      res.writeHead(403).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.setHeader("Content-Type", MIME[path.extname(file)] ?? "application/octet-stream");
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, base: `http://127.0.0.1:${server.address().port}/` };
}
