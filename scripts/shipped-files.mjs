import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export function contentHash(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * One Garden-shipped file.
 * Missing files are created. A file that still matches an older shipped
 * revision is replaced with the current bytes. Anything else stays, and conflicts.
 */
export function syncShippedFile({ target, bytes, priorHashes = new Set() }) {
  let current;
  try {
    const stat = fs.lstatSync(target);
    if (stat.isSymbolicLink() || !stat.isFile()) return { conflict: false, wrote: false, overwritten: false, skipped: true };
    current = fs.readFileSync(target);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (!current) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
    return { conflict: false, wrote: true, overwritten: false };
  }
  if (current.equals(bytes)) return { conflict: false, wrote: false, overwritten: false };
  if (priorHashes.has(contentHash(current))) {
    fs.writeFileSync(target, bytes);
    return { conflict: false, wrote: true, overwritten: true };
  }
  return { conflict: true, wrote: false, overwritten: false };
}

const color = (code, text) => process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${code}m${text}\x1b[0m` : text;

export function mergePrompt({ name, localPath, gardenPath, lang = "zh" }) {
  if (lang === "en") {
    return [
      `Merge ${name}.`,
      `Local file: ${localPath}`,
      "The user edited it. Do not replace the whole file.",
      `Garden's new version: ${gardenPath}`,
      "Keep the user's edits and bring in Garden's updates.",
    ].join("\n");
  }
  return [
    `请合并 ${name}。`,
    `本地文件：${localPath}`,
    "用户改过，不要整文件覆盖。",
    `Garden 的新版本：${gardenPath}`,
    "保留用户改过的部分，并纳入 Garden 的更新。",
  ].join("\n");
}

function section(title, items, code, empty) {
  const body = items.length ? items.map((item) => `  ${item}`).join("\n") : `  ${empty}`;
  return color(code, `${title}\n${body}`);
}

/** One report for the whole sync: overwritten, added, then conflicts, then a single merge prompt. */
export function printSyncReport(report, lang = "zh") {
  const overwritten = report.overwritten ?? [];
  const added = report.added ?? [];
  const conflicts = report.conflicts ?? [];
  if (!overwritten.length && !added.length && !conflicts.length) return;
  const en = lang === "en";
  const lines = [
    section(en ? "Overwritten" : "覆盖清单", overwritten.map((item) => item.name), "32", en ? "(none)" : "（无）"),
    section(en ? "Added" : "新增清单", added.map((item) => item.name), "34", en ? "(none)" : "（无）"),
    section(en ? "Conflicts" : "冲突清单", conflicts.map((item) => item.name), "1;33", en ? "(none)" : "（无）"),
  ];
  if (conflicts.length) {
    const files = conflicts.map((item, index) => en
      ? `${index + 1}. ${item.name}\n   Local file: ${item.localPath}\n   Garden's new version: ${item.gardenPath}`
      : `${index + 1}. ${item.name}\n   本地文件：${item.localPath}\n   Garden 的新版本：${item.gardenPath}`).join("\n");
    const prompt = en
      ? [
          "Background: Garden sync compares site files that ship with the framework (Makefile, AGENTS.md, scripts/check-lockfile-registry.mjs, scripts/compress-cover.mjs, scripts/update-engine.mjs, and files under .agents/skills/) with the copies in this repository.",
          "A file is listed here only when the local copy differs from Garden's built-in file. The local file was left unchanged.",
          "Merge every file below in one pass.",
          "If Garden's new version already contains the user's customizations, take Garden's version so later syncs can update the file directly.",
          "Otherwise keep the user's real edits and bring in Garden's updates. Do not drop either side by replacing the whole file blindly.",
          files,
        ].join("\n")
      : [
          "背景：garden sync 会把站点里随框架提供的文件（Makefile、AGENTS.md、scripts/check-lockfile-registry.mjs、scripts/compress-cover.mjs、scripts/update-engine.mjs，以及 .agents/skills/ 下的技能）和本仓库里的同名文件对比。",
          "下面这些文件是因为本地内容和 Garden 自带内容不一样才列出来的，同步时没有改本地文件。",
          "请一次性合并全部文件。",
          "如果 Garden 的新版本已经包含了用户自己加的内容，就直接采用 Garden 的版本，方便以后同步时直接更新。",
          "否则保留用户真正改过的部分，并纳入 Garden 的更新。不要无脑整文件覆盖。",
          files,
        ].join("\n");
    const lead = en
      ? "Send this one prompt to an AI and ask it to merge every conflict:"
      : "请将下面的提示词发给 AI，让 AI 帮助你进行合并：";
    lines.push(`${color("1;33", lead)}\n${color("36", prompt)}`);
  }
  process.stdout.write(`${lines.join("\n\n")}\n`);
}
