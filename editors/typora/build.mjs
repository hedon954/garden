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
  outdir: out,
  entryNames: "main",
  bundle: true,
  splitting: true,
  minify: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  alias: { "@garden/site-config":path.join(root,"ui","preview","site-config.ts") },
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_BASE_PATH":'""' },
  legalComments: "none",
  logLevel: "warning",
});

const css = [
  editorPreviewCss(root),
  ".garden-ui-typora { position: relative; margin: 0.25em 0; text-align: left; white-space: normal; }",
  ".garden-typora-bar { display: flex; justify-content: flex-end; margin: 0 0 4px; line-height: 1; }",
  ".garden-ui-typora-body { cursor: pointer; }",
  ".garden-ui-typora-body .g-compose, .garden-ui-typora-body .garden-ui { margin-top: 0; margin-bottom: 0; }",
  ".garden-ui-typora-body .ux-fs > .ux-fsbar { display: none; }",
  ".garden-ui-typora-body .ux-fs > .ux-fsbar + .g-play, .garden-ui-typora-body .ux-fs:not(.g-sandbox) > .ux-fsbar + * { padding-top: 0; padding-right: 0; }",
  ".garden-typora-source-btn { appearance: none; border: 1px solid var(--panel-border-color, rgba(127, 127, 127, 0.28)); background: transparent; color: inherit; font: 500 11.5px/1.2 -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 2px 9px; border-radius: 999px; cursor: pointer; opacity: 0.5; transition: opacity 140ms ease, border-color 140ms ease; }",
  ".garden-ui-typora:hover .garden-typora-source-btn, .md-focus .garden-typora-source-btn, .garden-typora-source-btn:focus-visible { opacity: 1; }",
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
  "pre.md-fences[lang=\"mermaid\" i] .md-diagram-panel-preview { text-align: center; }",
  "pre.md-fences[lang=\"mermaid\" i] .md-diagram-panel-preview svg { width: auto; max-width: 100%; height: auto; }",
];
fs.writeFileSync(path.join(out, "style.css"), css.join("\n"));
fs.copyFileSync(path.join(here, "manifest.json"), path.join(out, "manifest.json"));

process.stdout.write(`Typora 插件已构建：${path.relative(root, out)}（main.js、manifest.json、style.css）\n`);
