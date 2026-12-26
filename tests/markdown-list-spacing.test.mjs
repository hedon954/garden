import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import { markdownPlugins } from "../app/lib/markdown-plugins.ts";
import { remarkA2 } from "../app/lib/remark-a2.mjs";
import { probeBrowser, removeFixtureDir } from "./browser-fixture.mjs";

const root = path.resolve(import.meta.dirname, "..");
const chrome = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"].find(p => p && fs.existsSync(p));

test("complete article theme keeps prose/list boundaries symmetric for tight, loose and nested lists", { skip: !chrome }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garden-list-spacing-"));
  try {
    const css = await postcss([tailwind()]).process(["globals.css", "styles/tokens.css", "styles/a2.css", "styles/shell.css"].map(file => `@import ${JSON.stringify(path.join(root, "app", file))};`).join("\n"), { from: path.join(root, "app/globals.css") });
    const samples = {
      tight: "引导段落。\n\n1. 第一项\n2. 第二项\n\n后续段落。",
      unordered: "引导段落。\n\n- 第一项\n- 第二项\n\n后续段落。",
      loose: "引导段落。\n\n1. 第一项\n\n2. 第二项\n\n后续段落。",
      nested: "引导段落。\n\n1. 第一项\n   - 子项甲\n   - 子项乙\n2. 第二项\n\n后续段落。",
      nestedLoose: "引导段落。\n\n1. 第一项\n\n   - 子项甲\n\n   - 子项乙\n\n2. 第二项\n\n后续段落。",
    };
    const articles = Object.entries(samples).map(([id, source]) => `<article id="${id}" class="markdown-body prose" style="width:740px;margin:50px">${renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [...markdownPlugins, remarkA2] }, source))}</article>`).join("");
    const measure = `function lines(e){const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),out=[];let n;while(n=w.nextNode()){if(!n.textContent.trim())continue;const r=document.createRange();r.selectNodeContents(n);out.push(...r.getClientRects());}return out.filter(r=>r.height>0);}const result={};for(const a of document.querySelectorAll('article')){const [p,list,after]=a.children,items=list.children;result[a.id]={top:items[0].getBoundingClientRect().top-p.getBoundingClientRect().bottom,bottom:after.getBoundingClientRect().top-items[items.length-1].getBoundingClientRect().bottom,lineTop:lines(items[0])[0].top-lines(p).at(-1).bottom,lineBottom:lines(after)[0].top-lines(items[items.length-1]).at(-1).bottom,paragraphs:[...list.querySelectorAll('li > p')].map(p=>[getComputedStyle(p).marginTop,getComputedStyle(p).marginBottom])};}window.__gardenProbeResult=result;`;
    const file = path.join(dir, "fixture.html");
    fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css.css}</style>${articles}<script>${measure}</script>`);
    const metrics = await probeBrowser({ chrome, url: "file://" + file, width: 1000, height: 1800 });
    for (const [name, value] of Object.entries(metrics)) {
      assert.ok(value.top >= 12 && value.top <= 40, `${name} paragraph→first item gap (${value.top})`);
      assert.ok(Math.abs(value.top - value.bottom) < 0.5, `${name} symmetric list boundaries (top=${value.top}, bottom=${value.bottom})`);
      assert.ok(Math.abs(value.lineTop - value.lineBottom) < 0.5, `${name} symmetric text line gaps`);
      for (const margins of value.paragraphs) assert.deepEqual(margins, ["0px", "0px"], name + " loose item paragraphs");
    }
    assert.ok(metrics.loose.paragraphs.length > 0);
    assert.ok(metrics.nestedLoose.paragraphs.length > 0);
  } finally {
    await removeFixtureDir(dir);
  }
});
