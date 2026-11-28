import { randomUUID } from "node:crypto";
import { lstat, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { formatAuthorDate } from "./site-date.mjs";
import { cheatSheet } from "../ui/garden/catalog.mjs";
import { siteCliLang } from "../ui/core/cli-locale.mjs";

const root = path.resolve(process.env.GARDEN_SITE || process.cwd());
const option = (name) => (process.env[`GARDEN_NEW_${name}`] ?? "").trim();

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

function fallbackTitle(lang) {
  return lang === "en" ? "New Post" : "新文章";
}

function fallbackSlug(title, date) {
  const fromTitle = title.toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-|-$/gu, "");
  return fromTitle || `post-${date.slice(0, 10)}-${randomUUID().slice(0, 8)}`;
}

/** Ask only for fields the command left empty. Enter accepts the default shown in parentheses. */
async function fields(lang, date) {
  const en = lang === "en";
  let title = option("TITLE");
  let slug = option("SLUG");
  let directory = option("DIR");
  if (!process.stdin.isTTY) return { title, slug, directory };
  if (!title) {
    const fallback = fallbackTitle(lang);
    title = (await ask(en ? `Title (${fallback}): ` : `文章标题（${fallback}）：`)) || fallback;
  }
  if (!slug) {
    const fallback = fallbackSlug(title, date);
    slug = (await ask(en ? `Slug (${fallback}): ` : `文件名（${fallback}）：`)) || fallback;
  }
  if (!directory) {
    directory = await ask(en ? "Directory (content/posts/): " : "目录（content/posts/）：");
  }
  return { title, slug, directory };
}

async function main() {
  const lang = siteCliLang(root);
  const date = formatAuthorDate();
  const entered = await fields(lang, date);
  const title = entered.title || fallbackTitle(lang);
  const slug = entered.slug || fallbackSlug(title, date);
  const directory = entered.directory;

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)) {
    throw new Error("SLUG 只能包含小写字母、数字和连字符，不含 .md 后缀。");
  }
  const segments = directory ? directory.split("/") : [];
  if (segments.some((segment) => !/^[\p{L}\p{N}_-]+$/u.test(segment))) {
    throw new Error("DIR 应为 content/posts 下的相对目录，各级只使用文字、数字、下划线或连字符，例如 go/runtime。");
  }

  let parent = root;
  for (const segment of ["content", "posts", ...segments]) {
    parent = path.join(parent, segment);
    try {
      await mkdir(parent);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    if (!(await lstat(parent)).isDirectory()) {
      throw new Error(`目录不可用（不支持符号链接）：${parent}`);
    }
  }

  const destination = path.join(parent, `${slug}.md`);
  // JSON strings are valid YAML scalars, including quotes, colons and newlines.
  const markdown = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `date: ${date}`,
    `description: ${JSON.stringify(lang === "en" ? "Write a one-sentence summary." : "请填写一句话摘要。")}`,
    "tags: []",
    "draft: true",
    'cover: ""',
    "---",
    "",
    lang === "en" ? "## Context" : "## 起因",
    "",
    lang === "en" ? "Start writing here." : "从这里开始写正文。",
    "",
    cheatSheet(lang),
    "",
  ].join("\n");
  try {
    await writeFile(destination, markdown, { flag: "wx" });
  } catch (error) {
    if (error.code === "EEXIST") {
      throw new Error(`文章已存在，未覆盖：${path.relative(root, destination)}。请换一个 SLUG。`);
    }
    throw error;
  }

  if (lang === "en") {
    console.log(`Created draft: ${path.relative(root, destination)}`);
    console.log(`Post URL: /blog/${[...segments, slug].join("/")}/`);
    console.log("Preview: make dev");
    console.log("Before publishing, fill in description, tags, and body, set draft to false, then run make update.");
  } else {
    console.log(`已创建草稿：${path.relative(root, destination)}`);
    console.log(`文章路径：/blog/${[...segments, slug].join("/")}/`);
    console.log("预览：make dev");
    console.log("发布前请完善摘要、标签与正文，并将 draft 改为 false，再运行 make update。");
  }
}

main().catch((error) => {
  console.error(`创建失败：${error.message}`);
  process.exitCode = 1;
});
