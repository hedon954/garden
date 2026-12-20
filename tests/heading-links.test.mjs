import assert from "node:assert/strict";
import test from "node:test";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import { markdownSyntaxPlugins } from "../ui/garden/markdown-syntax.mjs";
import { remarkHeadingLinks } from "../ui/garden/remark-heading-links.mjs";
import { renderFilePreview } from "../scripts/file-preview.mjs";

function renderMarkdown(markdown) {
  const processor = unified().use(remarkParse);
  for (const plugin of markdownSyntaxPlugins) {
    if (Array.isArray(plugin)) processor.use(...plugin);
    else processor.use(plugin);
  }
  processor.use(remarkHeadingLinks).use(remarkRehype).use(rehypeSlug).use(rehypeStringify);
  return String(processor.processSync(markdown));
}

function extractAnchors(html) {
  return [...html.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/gu)].map((match) => ({
    href: match[1],
    decodedHash: match[1].startsWith("#") ? decodeURIComponent(match[1].slice(1)) : null,
    inner: match[2],
  }));
}

function extractHeadingIds(html) {
  return [...html.matchAll(/<h[1-6] id="([^"]+)">/gu)].map((match) => match[1]);
}

test("Typora-style heading links with spaces, punctuation, and balanced parens resolve to rehype-slug IDs", () => {
  const md = [
    "### 1.3 Tools：强大的工具体系",
    "",
    "请见 🫱 [4. Claude Code 的工具体系](#4. Claude Code 的工具体系)",
    "",
    "先看 [官网](https://example.com) 或未闭合 a[0，再回到 [4. 调度过程 schedule()](##4. 调度过程 schedule()) 和 [`Tools` 体系](#1.3 Tools：强大的工具体系)。",
    "",
    "## 4. Claude Code 的工具体系",
    "",
    "### 4. 调度过程 schedule()",
  ].join("\n");

  const html = renderMarkdown(md);
  const headingIds = new Set(extractHeadingIds(html));
  assert.deepEqual(
    [...headingIds],
    ["13-tools强大的工具体系", "4-claude-code-的工具体系", "4-调度过程-schedule"],
  );

  const anchors = extractAnchors(html);
  assert.deepEqual(
    anchors.map((a) => [a.decodedHash ?? a.href, a.inner]),
    [
      ["4-claude-code-的工具体系", "4. Claude Code 的工具体系"],
      ["https://example.com", "官网"],
      ["4-调度过程-schedule", "4. 调度过程 schedule()"],
      ["13-tools强大的工具体系", "<code>Tools</code> 体系"],
    ],
  );
  for (const a of anchors) {
    if (a.decodedHash) assert.ok(headingIds.has(a.decodedHash), `target heading id missing: ${a.decodedHash}`);
  }
});

test("already-parsed heading links normalize angle-bracket, percent-encoded, and dashed raw heading hashes", () => {
  const md = [
    "## 4. Claude Code 的工具体系",
    "",
    "## 总结",
    "",
    "## 总结",
    "",
    "- [角括号](<#4. Claude Code 的工具体系>)",
    "- [编码](#4.%20Claude%20Code%20%E7%9A%84%E5%B7%A5%E5%85%B7%E4%BD%93%E7%B3%BB)",
    "- [中划线](#4.-Claude-Code-的工具体系)",
    "- [第二处总结](#总结-1)",
    "- [非标题锚点](#custom-footnote-id)",
  ].join("\n");

  const html = renderMarkdown(md);
  const anchors = extractAnchors(html);
  assert.deepEqual(
    anchors.map((a) => [a.decodedHash, a.inner]),
    [
      ["4-claude-code-的工具体系", "角括号"],
      ["4-claude-code-的工具体系", "编码"],
      ["4-claude-code-的工具体系", "中划线"],
      ["总结-1", "第二处总结"],
      ["custom-footnote-id", "非标题锚点"],
    ],
  );
});

test("code blocks, inline code, images, escaped brackets, and non-matching bracket text stay untouched", () => {
  const md = [
    "## 4. Claude Code 的工具体系",
    "",
    "行内代码：`[4. Claude Code 的工具体系](#4. Claude Code 的工具体系)`",
    "",
    "转义括号：\\[4. Claude Code 的工具体系](#4. Claude Code 的工具体系)",
    "",
    "非标题：[不存在](#no such heading)",
    "",
    "图片语法：![alt](#4. Claude Code 的工具体系)",
    "",
    "```md",
    "[4. Claude Code 的工具体系](#4. Claude Code 的工具体系)",
    "```",
  ].join("\n");

  const html = renderMarkdown(md);
  assert.equal(extractAnchors(html).length, 0);
  assert.match(html, /<code>\[4\. Claude Code 的工具体系\]\(#4\. Claude Code 的工具体系\)<\/code>/u);
  assert.match(html, /<pre><code class="language-md">\[4\. Claude Code 的工具体系\]\(#4\. Claude Code 的工具体系\)/u);
});

test("attached Markdown file previews prefix resolved heading links with idPrefix", () => {
  const html = renderFilePreview("## 4. Claude Code 的工具体系\n\n请见 [工具体系](#4. Claude Code 的工具体系)", { idPrefix: "gf-" });
  assert.match(html, /<h2 id="gf-4-claude-code-的工具体系">/u);
  const anchors = extractAnchors(html);
  assert.deepEqual(anchors.map((a) => [a.decodedHash, a.inner]), [["gf-4-claude-code-的工具体系", "工具体系"]]);
});
