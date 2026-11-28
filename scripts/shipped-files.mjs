import fs from "node:fs";
import path from "node:path";

/**
 * One Garden-shipped file, compared with the built-in bytes.
 * Missing files are created. A different file stays, and conflicts every time.
 */
export function syncShippedFile({ target, bytes }) {
  let current;
  try {
    const stat = fs.lstatSync(target);
    if (stat.isSymbolicLink() || !stat.isFile()) return { conflict: false, wrote: false, skipped: true };
    current = fs.readFileSync(target);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (!current) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
    return { conflict: false, wrote: true };
  }
  if (current.equals(bytes)) return { conflict: false, wrote: false };
  return { conflict: true, wrote: false };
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
      ? `Merge all of the files below in one pass. The user edited them, so do not replace any whole file. Keep the user's edits and bring in Garden's updates.\n${files}`
      : `请一次性合并下面这些文件。用户改过，不要整文件覆盖。保留用户改过的部分，并纳入 Garden 的更新。\n${files}`;
    const lead = en
      ? "Send this one prompt to an AI and ask it to merge every conflict:"
      : "请将下面的提示词发给 AI，让 AI 帮助你进行合并：";
    lines.push(`${color("1;33", lead)}\n${color("36", prompt)}`);
  }
  process.stdout.write(`${lines.join("\n\n")}\n`);
}
