import GithubSlugger from "github-slugger";
import { toString } from "mdast-util-to-string";

const SKIP_CONTAINERS = new Set([
  "code",
  "inlineCode",
  "html",
  "math",
  "inlineMath",
  "link",
  "linkReference",
  "definition",
  "heading",
]);

function normalizeText(value) {
  return String(value ?? "").replace(/\s+/gu, " ").trim().toLowerCase();
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Collect all heading IDs in document order using the same GithubSlugger rule as rehype-slug. */
export function collectHeadingIndex(tree) {
  const slugger = new GithubSlugger();
  const byExactId = new Map();
  const byText = new Map();
  const bySlug = new Map();

  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "code" || node.type === "html" || node.type === "math") return;
    if (node.type === "heading") {
      const raw = toString(node).trim();
      if (raw) {
        const id = slugger.slug(raw);
        if (!byExactId.has(id)) byExactId.set(id, id);
        const norm = normalizeText(raw);
        if (norm && !byText.has(norm)) byText.set(norm, id);
        const single = new GithubSlugger().slug(raw);
        if (single && !bySlug.has(single)) bySlug.set(single, id);
      }
      return;
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child);
    }
  };

  walk(tree);
  return { byExactId, byText, bySlug };
}

/**
 * Resolve a same-article `#...` anchor against the document's headings.
 * Returns the target heading `id` (without `#`), or `null` when it does not
 * correspond to any heading in the document.
 */
export function resolveHeadingId(rawHash, index) {
  if (typeof rawHash !== "string" || !rawHash.startsWith("#")) return null;
  const afterFirst = rawHash.slice(1);
  if (!afterFirst) return null;
  const decoded = safeDecode(afterFirst);

  // Exact ID wins first so numbered duplicates (`#summary-1`) never collapse.
  if (index.byExactId.has(decoded)) return index.byExactId.get(decoded);
  if (index.byExactId.has(afterFirst)) return index.byExactId.get(afterFirst);

  // Accept Typora/editor raw heading links (`#4. Claude Code 的工具体系`, `##4. 调度过程 schedule()`).
  const cleaned = decoded.replace(/^#+/u, "").trim();
  if (!cleaned) return null;
  if (index.byExactId.has(cleaned)) return index.byExactId.get(cleaned);

  const norm = normalizeText(cleaned);
  if (norm && index.byText.has(norm)) return index.byText.get(norm);

  const slug = new GithubSlugger().slug(cleaned);
  if (slug && index.byExactId.has(slug)) return index.byExactId.get(slug);
  if (slug && index.bySlug.has(slug)) return index.bySlug.get(slug);

  return null;
}

/** Check whether `[` at `valueIndex` inside an mdast text node was escaped as `\[` in raw Markdown. */
function isEscapedOpenBracket(textNode, valueIndex, source) {
  if (!source) return false;
  const start = textNode.position?.start?.offset;
  const end = textNode.position?.end?.offset;
  if (typeof start !== "number" || typeof end !== "number") return false;
  const raw = source.slice(start, end);
  if (raw === textNode.value) return false;
  // Walk raw Markdown alongside decoded value to locate the exact source char for `valueIndex`.
  let r = 0;
  let v = 0;
  while (r < raw.length && v < valueIndex) {
    if (raw[r] === "\\" && r + 1 < raw.length && raw[r + 1] === textNode.value[v]) {
      r += 2;
      v += 1;
    } else {
      r += 1;
      v += 1;
    }
  }
  return raw[r] === "\\" && raw[r + 1] === "[";
}

/** Scan balanced `(...)` starting right at `(` on a single line; returns index of closing `)` or -1. */
function findBalancedParenEnd(text, openIndex) {
  if (text[openIndex] !== "(") return -1;
  let depth = 1;
  for (let i = openIndex + 1; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "\n" || ch === "\r") return -1;
    if (ch === "\\" && i + 1 < text.length) {
      i += 1;
      continue;
    }
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Scan for a matching `](#...)` starting from `(startChildIdx, openBracketPos + 1)`.
 * Returns null if no balanced same-line heading anchor is found.
 */
function findAnchorLinkMatch(children, startChildIdx, openPos) {
  let bracketDepth = 1;
  for (let ci = startChildIdx; ci < children.length; ci += 1) {
    const node = children[ci];
    if (node.type === "break") return null;
    if (node.type === "link" || node.type === "linkReference") return null;
    if (node.type !== "text") continue;
    const text = node.value;
    const from = ci === startChildIdx ? openPos + 1 : 0;
    for (let i = from; i < text.length; i += 1) {
      const ch = text[i];
      if (ch === "\n" || ch === "\r") return null;
      if (ch === "[") {
        bracketDepth += 1;
      } else if (ch === "]") {
        bracketDepth -= 1;
        if (bracketDepth === 0) {
          if (text[i + 1] === "(" && text[i + 2] === "#") {
            const closeParen = findBalancedParenEnd(text, i + 1);
            if (closeParen > i + 2) {
              return {
                endChildIdx: ci,
                closeBracketPos: i,
                closeParenPos: closeParen,
                rawDest: text.slice(i + 2, closeParen),
              };
            }
          }
          return null;
        }
      }
    }
  }
  return null;
}

function rewriteInlineChildren(children, index, source, prefix = "") {
  const out = [];
  let ci = 0;
  let offset = 0;

  const pushText = (value) => {
    if (!value) return;
    const prev = out[out.length - 1];
    if (prev && prev.type === "text") prev.value += value;
    else out.push({ type: "text", value });
  };

  while (ci < children.length) {
    const node = children[ci];
    if (node.type !== "text") {
      out.push(node);
      ci += 1;
      offset = 0;
      continue;
    }

    const text = node.value;
    const openPos = text.indexOf("[", offset);
    if (openPos < 0) {
      pushText(text.slice(offset));
      ci += 1;
      offset = 0;
      continue;
    }

    // Never turn image syntax `![alt](...)` or escaped `\[text](...)` into a link.
    const isImage = openPos > 0 && text[openPos - 1] === "!";
    const isEscaped = isEscapedOpenBracket(node, openPos, source);
    const match = !isImage && !isEscaped ? findAnchorLinkMatch(children, ci, openPos) : null;
    const resolved = match ? resolveHeadingId(match.rawDest, index) : null;

    if (!match || !resolved) {
      pushText(text.slice(offset, openPos + 1));
      offset = openPos + 1;
      if (offset >= text.length) {
        ci += 1;
        offset = 0;
      }
      continue;
    }

    // Emit text before `[`.
    pushText(text.slice(offset, openPos));

    // Build link children between `[` and `]`.
    const linkChildren = [];
    if (match.endChildIdx === ci) {
      const label = text.slice(openPos + 1, match.closeBracketPos);
      if (label) linkChildren.push({ type: "text", value: label });
    } else {
      const head = text.slice(openPos + 1);
      if (head) linkChildren.push({ type: "text", value: head });
      for (let mid = ci + 1; mid < match.endChildIdx; mid += 1) {
        linkChildren.push(children[mid]);
      }
      const tail = children[match.endChildIdx].value.slice(0, match.closeBracketPos);
      if (tail) linkChildren.push({ type: "text", value: tail });
    }

    out.push({
      type: "link",
      url: `#${prefix}${resolved}`,
      title: null,
      children: linkChildren.length ? linkChildren : [{ type: "text", value: match.rawDest }],
    });

    ci = match.endChildIdx;
    offset = match.closeParenPos + 1;
    if (offset >= children[ci].value.length) {
      ci += 1;
      offset = 0;
    }
  }

  return out;
}

/**
 * Remark plugin that makes same-article heading jump links work seamlessly even
 * when authored in Typora/editor form with spaces, punctuation, uppercase,
 * balanced parentheses, or accidental `##` prefixes:
 *   `[4. Claude Code 的工具体系](#4. Claude Code 的工具体系)` -> `#4-claude-code-的工具体系`
 *   `[4. 调度过程 schedule()](##4. 调度过程 schedule())`   -> `#4-调度过程-schedule`
 */
export function remarkHeadingLinks({ prefix = "" } = {}) {
  return (tree, file) => {
    const index = collectHeadingIndex(tree);
    if (!index.byExactId.size) return;
    const source = typeof file?.value === "string" ? file.value : String(file?.value ?? "");

    const visitNode = (node) => {
      if (!node || typeof node !== "object") return;
      if (node.type === "link") {
        if (typeof node.url === "string" && node.url.startsWith("#")) {
          const resolved = resolveHeadingId(node.url, index);
          if (resolved) node.url = `#${prefix}${resolved}`;
        }
        return;
      }
      if (SKIP_CONTAINERS.has(node.type)) return;
      if (!Array.isArray(node.children)) return;

      node.children = rewriteInlineChildren(node.children, index, source, prefix);
      for (const child of node.children) visitNode(child);
    };

    visitNode(tree);
  };
}
