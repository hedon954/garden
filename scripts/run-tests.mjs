#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSharedBrowserSite } from "../tests/shared-browser-site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] ?? "all";

const BUILD_TESTS = new Set([
  "client-bundle.test.mjs",
  "dark-fallback.test.mjs",
  "handbook-route-lang.test.mjs",
  "header-nojs.test.mjs",
  "html-nesting.test.mjs",
  "rendered-html.test.mjs",
  "search-full.test.mjs",
]);

const EXTRA_BROWSER_TESTS = new Set([
  "compose-editorial-layout.test.mjs",
  "compose-row-mobile-align.test.mjs",
  "compose-typography.test.mjs",
  "markdown-list-spacing.test.mjs",
]);

const E2E_TESTS = new Set([
  "garden-init.test.mjs",
  "overlay-dev.test.mjs",
]);

const allTests = fs
  .readdirSync(path.join(root, "tests"))
  .filter((name) => name.endsWith(".test.mjs"))
  .sort();

const isBrowserTest = (name) => name.endsWith("-browser.test.mjs") || EXTRA_BROWSER_TESTS.has(name);
const isBuildTest = (name) => BUILD_TESTS.has(name);
const isE2eTest = (name) => E2E_TESTS.has(name);
const isUnitTest = (name) => !isBrowserTest(name) && !isBuildTest(name) && !isE2eTest(name);

let selected;
if (mode === "unit") selected = allTests.filter(isUnitTest);
else if (mode === "build") selected = allTests.filter(isBuildTest);
else if (mode === "browser") selected = allTests.filter(isBrowserTest);
else if (mode === "e2e") selected = allTests.filter(isE2eTest);
else if (mode === "all") selected = allTests;
else {
  process.stderr.write(`Unknown test suite mode: ${mode} (expected all | unit | build | browser | e2e)\n`);
  process.exit(2);
}

const defaultConcurrency = mode === "unit" ? "4" : process.env.CI ? "2" : "4";
const concurrency = process.env.GARDEN_TEST_CONCURRENCY || defaultConcurrency;

const chrome = [
  process.env.CHROME_BIN,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
].find((file) => file && fs.existsSync(file));

const needsSharedBrowserSite =
  (mode === "browser" || mode === "all") && Boolean(chrome) && !process.env.GARDEN_BROWSER_SITE;

let sharedSite = null;
const env = { ...process.env };
try {
  if (needsSharedBrowserSite) {
    sharedSite = await buildSharedBrowserSite();
    env.GARDEN_BROWSER_SITE = sharedSite;
  }
  const args = [
    "--experimental-strip-types",
    "--test",
    `--test-concurrency=${concurrency}`,
    ...selected.map((name) => path.join("tests", name)),
  ];
  const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: "inherit" });
  process.exitCode = result.status ?? 1;
} finally {
  if (sharedSite) {
    fs.rmSync(sharedSite, { recursive: true, force: true });
  }
}
