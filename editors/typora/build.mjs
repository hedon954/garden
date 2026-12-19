import {editorPreviewCss} from "../../scripts/editor-preview-css.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const out = path.join(here, "dist");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

await build({
  entryPoints: [path.join(here, "src", "main.ts")],
  outfile: path.join(out, "main.js"),
  bundle: true,
  minify: true,
  platform: "browser",
  format: "esm",
  target: "es2020",
  jsx: "automatic",
  alias: { "@garden/site-config":path.join(root,"ui","preview","site-config.ts"), mermaid: path.join(root, "ui", "preview", "mermaid-shim.ts") },
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_BASE_PATH":'""' },
  legalComments: "none",
  logLevel: "warning",
});

const css = [
  editorPreviewCss(root),
  ".garden-ui-typora { position: relative; margin: 0.25em 0; text-align: left; white-space: normal; }",
  ".garden-ui-typora-body { cursor: pointer; }",
  ".garden-typora-source-btn { position: absolute; top: 6px; right: 6px; z-index: 6; appearance: none; border: 1px solid var(--panel-border-color, rgba(127, 127, 127, 0.28)); background: var(--bg-color, color-mix(in srgb, currentColor 6%, transparent)); color: inherit; font: 500 12px/1.2 -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 3px 9px; border-radius: 999px; cursor: pointer; opacity: 0.55; transition: opacity 140ms ease, border-color 140ms ease; backdrop-filter: blur(6px); }",
  ".garden-ui-typora:hover > .garden-typora-source-btn, .md-focus .garden-typora-source-btn, .garden-typora-source-btn:focus-visible { opacity: 1; }",
  ".garden-typora-source-btn .garden-typora-btn-close { display: none; }",
  ".md-focus .garden-typora-source-btn .garden-typora-btn-open { display: none; }",
  ".md-focus .garden-typora-source-btn .garden-typora-btn-close { display: inline; }",
  ".md-fences[lang^=\"garden\" i] .md-diagram-panel-preview, .md-fences.garden-typora-fence .md-diagram-panel-preview { white-space: normal; text-align: left; padding-top: 0; }",
  "pre.md-fences[lang^=\"garden\" i].md-fences-advanced:not(.md-focus), pre.md-fences.garden-typora-fence:not(.md-focus) { padding: 0; border: 0; background: transparent; margin-bottom: 15px !important; }",
  "pre.md-fences[lang^=\"garden\" i].md-fences-advanced:not(.md-focus) > .CodeMirror, pre.md-fences.garden-typora-fence:not(.md-focus) > .CodeMirror { display: none !important; }",
  "pre.md-fences[lang^=\"garden\" i].md-fences-advanced:not(.md-focus) > .code-tooltip, pre.md-fences.garden-typora-fence:not(.md-focus) > .code-tooltip { display: none !important; }",
  "pre.md-fences[lang^=\"garden\" i].md-fences-advanced.md-focus, pre.md-fences.garden-typora-fence.md-focus { margin-bottom: 15px !important; }",
  "pre.md-fences[lang^=\"garden\" i].md-fences-advanced.md-focus > .code-tooltip, pre.md-fences.garden-typora-fence.md-focus > .code-tooltip { position: static !important; float: none !important; display: block; width: fit-content; margin: 4px 0 6px auto; bottom: auto !important; right: auto !important; box-shadow: none; }",
  "pre.md-fences[lang^=\"garden\" i].md-fences-advanced.md-focus > .md-diagram-panel, pre.md-fences.garden-typora-fence.md-focus > .md-diagram-panel { position: static !important; margin-top: 6px; padding: 8px 12px; border: 1px solid var(--panel-border-color, rgba(127, 127, 127, 0.25)); border-radius: 6px; box-sizing: border-box; }",
  ".garden-suggest { display: flex; align-items: center; gap: 8px; }",
  ".garden-suggest-thumb { width: 72px; height: 48px; object-fit: cover; border-radius: 4px; background: #f6f3ec; flex: none; }",
  ".garden-suggest-label { font-size: 13px; line-height: 1.3; }",
  ".garden-suggest-hint { opacity: 0.65; font-size: 12px; }",
  ".garden-suggest-copy { display: flex; flex-direction: column; min-width: 12em; gap: 1px; }",
  "#ty-auto-suggest.garden-picker-open, .auto-suggest-container.garden-picker-open { overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; box-sizing: border-box; }",
  ".garden-picker-open .garden-suggest-thumb { width: 72px; height: 48px; min-width: 72px; flex: none; }",
  ".garden-picker-open .garden-suggest-label, .garden-picker-open .garden-suggest-hint { overflow-wrap: anywhere; }",
];
fs.writeFileSync(path.join(out, "style.css"), css.join("\n"));
fs.copyFileSync(path.join(here, "manifest.json"), path.join(out, "manifest.json"));

process.stdout.write(`Typora 插件已构建：${path.relative(root, out)}（main.js、manifest.json、style.css）\n`);
