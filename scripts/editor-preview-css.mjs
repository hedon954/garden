import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

function scopeCss(css, prefix, { rootPrefix = prefix } = {}) {
  const ast = postcss.parse(css);
  ast.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes$/u.test(rule.parent.name)) return;
    rule.selectors = rule.selectors.map((selector) => {
      if (selector.includes(".garden-ui-preview")) return selector;
      if (/^(:root|html)\b/u.test(selector)) {
        return selector.replace(/^(:root|html)\b/gu, rootPrefix);
      }
      if (selector.includes(":root")) {
        return selector.replace(/:root/gu, rootPrefix);
      }
      return `${prefix} ${selector}`;
    });
  });
  return ast.toString();
}

/**
 * Keep article/native Compose styles strictly inside `.garden-ui-preview` in the EXACT
 * same cascade order and relative specificity as the real blog:
 * tokens → article (`a2.css`, zero-specificity `:where()` scope) → Play (`ui.css`) → Compose (`compose.css`).
 */
export function editorPreviewCss(root) {
  const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
  const tokens = postcss.parse(read("app/styles/tokens.css"));
  tokens.walkRules((rule) => {
    rule.selectors = rule.selectors.map((s) => s.replace(/:root/gu, ".garden-ui-preview"));
  });
  tokens.walkDecls("--fs-body", (decl) => decl.remove());
  const article = scopeCss(read("app/styles/a2.css"), ":where(.garden-ui-preview)");
  const ui = scopeCss(read("ui/react/ui.css"), ".garden-ui-preview");
  const compose = scopeCss(read("ui/compose/compose.css"), ".garden-ui-preview");
  return [
    tokens.toString(),
    article,
    ui,
    compose,
    ".garden-ui-preview { font: inherit; color: var(--ink); }",
    ".garden-ui-preview .markdown-body { font: inherit; }",
  ].join("\n");
}
