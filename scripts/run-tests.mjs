#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] ?? "all";
const defaultConcurrency = process.env.CI ? "2" : "4";
const concurrency = process.env.GARDEN_TEST_CONCURRENCY || defaultConcurrency;

const allTests = fs
  .readdirSync(path.join(root, "tests"))
  .filter((name) => name.endsWith(".test.mjs"))
  .sort();

const isBrowserTest = (name) => name.includes("browser");
let selected;
if (mode === "unit") selected = allTests.filter((name) => !isBrowserTest(name));
else if (mode === "browser") selected = allTests.filter((name) => isBrowserTest(name));
else if (mode === "all") selected = allTests;
else {
  process.stderr.write(`Unknown test suite mode: ${mode} (expected all | unit | browser)\n`);
  process.exit(2);
}

const args = [
  "--experimental-strip-types",
  "--test",
  `--test-concurrency=${concurrency}`,
  ...selected.map((name) => path.join("tests", name)),
];
const result = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
process.exit(result.status ?? 1);
