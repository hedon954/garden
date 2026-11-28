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

export function conflictLine({ name, prompt, lang = "zh" }) {
  const title = lang === "en"
    ? `${name} was updated in Garden and conflicts with your local ${name}. Send this prompt to an AI and ask it to merge them:`
    : `${name} 文件 garden 已更新，跟本地的 ${name} 文件存在冲突，请将下面的提示词发给 AI，让 AI 帮助你进行合并：`;
  return `${color("1;33", title)}\n${color("36", prompt)}\n`;
}
