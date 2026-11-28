import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const hash = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");

/**
 * One Garden-shipped file.
 * Missing files are created. An untouched copy of the last Garden version is
 * replaced. A file the user edited is left in place when Garden also changed.
 */
export function syncShippedFile({ target, bytes, previousHash }) {
  const latest = hash(bytes);
  let current;
  try {
    const stat = fs.lstatSync(target);
    if (stat.isSymbolicLink() || !stat.isFile()) return { hash: previousHash ?? latest, conflict: false, wrote: false, skipped: true };
    current = fs.readFileSync(target);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (!current) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
    return { hash: latest, conflict: false, wrote: true };
  }
  if (current.equals(bytes) || (previousHash && hash(current) === previousHash)) {
    if (!current.equals(bytes)) fs.writeFileSync(target, bytes);
    return { hash: latest, conflict: false, wrote: !current.equals(bytes) };
  }
  // Garden has not changed since the last comparison. Keep the user's file and stay quiet.
  if (previousHash && latest === previousHash) return { hash: previousHash, conflict: false, wrote: false };
  return { hash: latest, conflict: true, wrote: false };
}

export function mergePrompt({ name, localPath, gardenPath, lang = "zh" }) {
  if (lang === "en") {
    return `Merge ${name}. The local file is ${localPath}; the user edited it, so do not replace the whole file. Garden's new version is ${gardenPath}. Keep the user's edits and bring in Garden's updates.`;
  }
  return `请合并 ${name}。本地文件是 ${localPath}，用户改过，不要整文件覆盖。Garden 的新版本在 ${gardenPath}。保留用户改过的部分，并纳入 Garden 的更新。`;
}

export function conflictLine({ name, prompt, lang = "zh" }) {
  if (lang === "en") {
    return `${name} was updated in Garden and conflicts with your local ${name}. Send this prompt to an AI and ask it to merge them:\n${prompt}\n`;
  }
  return `${name} 文件 garden 已更新，跟本地的 ${name} 文件存在冲突，请将下面的提示词发给 AI，让 AI 帮助你进行合并：${prompt}\n`;
}
