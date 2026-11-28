// Fingerprints of managed site files from older Garden commits.
// After `npm install` the previous package is gone, so the new package carries
// these hashes. A site file that still matches one is an unmodified old copy.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { contentHash } from "./shipped-files.mjs";

const HISTORY_FILE = "scripts/shipped-history.json";
const ROOT = path.resolve(import.meta.dirname, "..");

export function shippedHistoryPaths(gardenRoot = ROOT) {
  const fixed = [
    "templates/site/Makefile",
    "templates/site/Makefile.en",
    "templates/site/AGENTS.md",
    "templates/site/AGENTS.en.md",
    "scripts/check-lockfile-registry.mjs",
    "scripts/update-engine.mjs",
    "scripts/compress-cover.mjs",
  ];
  const walked = [];
  for (const dir of [".agents/skills", "templates/skills-en"]) {
    walked.push(...walkFiles(path.join(gardenRoot, dir), dir));
  }
  return [...new Set([...fixed, ...walked])].sort();
}

function walkFiles(dir, prefix) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const rel = `${prefix}/${entry.name}`;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, rel));
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

function gitBlob(gardenRoot, rev, repoPath) {
  const shown = spawnSync("git", ["show", `${rev}:${repoPath}`], { cwd: gardenRoot });
  if (shown.status !== 0 || !shown.stdout?.length) return null;
  return shown.stdout;
}

/** Hashes of this path in older commits. Null when this checkout has no git history. */
export function gitContentHashes(gardenRoot, repoPath) {
  const inside = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
    cwd: gardenRoot,
    encoding: "utf8",
  });
  if (inside.status !== 0 || inside.stdout.trim() !== "true") return null;
  const log = spawnSync("git", ["log", "--follow", "--format=%H", "--", repoPath], {
    cwd: gardenRoot,
    encoding: "utf8",
  });
  if (log.status !== 0) return new Set();
  const hashes = new Set();
  for (const rev of log.stdout.split("\n").filter(Boolean)) {
    const bytes = gitBlob(gardenRoot, rev, repoPath);
    if (bytes) hashes.add(contentHash(bytes));
  }
  return hashes;
}

let historyFile;
function readHistoryFile(gardenRoot) {
  if (historyFile) return historyFile;
  try {
    historyFile = JSON.parse(fs.readFileSync(path.join(gardenRoot, HISTORY_FILE), "utf8"));
  } catch {
    historyFile = {};
  }
  return historyFile;
}

const cache = new Map();

/** Old shipped fingerprints for one package path: the committed list, plus git when this checkout has it. */
export function priorHashesFor(gardenRoot, repoPath) {
  const key = `${gardenRoot}\0${repoPath}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const hashes = new Set(readHistoryFile(gardenRoot)[repoPath] ?? []);
  const live = gitContentHashes(gardenRoot, repoPath);
  if (live) for (const hash of live) hashes.add(hash);
  cache.set(key, hashes);
  return hashes;
}

export function writeShippedHistory(gardenRoot = ROOT) {
  const history = {};
  for (const repoPath of shippedHistoryPaths(gardenRoot)) {
    const hashes = gitContentHashes(gardenRoot, repoPath);
    history[repoPath] = [...(hashes ?? [])].sort();
  }
  const file = path.join(gardenRoot, HISTORY_FILE);
  fs.writeFileSync(file, `${JSON.stringify(history, null, 2)}\n`);
  return file;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href && process.argv[2] === "--write") {
  const file = writeShippedHistory();
  process.stdout.write(`已写入 ${file}\n`);
}
