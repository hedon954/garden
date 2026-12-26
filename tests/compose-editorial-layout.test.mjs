import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { parseCompose, renderCompose } from "../ui/compose/index.mjs";
import { mapConcurrent, probeBrowser, removeFixtureDir } from "./browser-fixture.mjs";

const root = path.resolve(import.meta.dirname, "..");
const chrome = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/chromium", "/usr/bin/google-chrome"].find(p => p && fs.existsSync(p));
const saveEvidence = process.env.GARDEN_SAVE_EVIDENCE === "1";

test("complete article theme preserves icon rail, paragraph alignment and optional scene frame", { skip: !chrome }, async () => {
  const scratch = path.join(root, ".garden");
  fs.mkdirSync(scratch, { recursive: true });
  const dir = fs.mkdtempSync(path.join(scratch, "compose-layout-test-"));
  try {
    const css = await postcss([tailwind()]).process(["globals.css", "styles/tokens.css", "styles/a2.css", "styles/shell.css"].map(file => `@import ${JSON.stringify(path.join(root, "app", file))};`).join("\n"), { from: path.join(root, "app/globals.css") });
    const row = '<row wrap="nowrap" gap={3}><icon name="book-open" size="xl"/><group gap={3}><text>**标题**</text><text>' + "用于测试正文自动换行，保持段落与标题的共同起点。".repeat(12) + "</text><text>独立第二段。</text></group></row>";
    const source = `<stack>${row}<divider/>${row}</stack>`;
    const plain = renderCompose(parseCompose(source).doc);
    const none = renderCompose(parseCompose(`<figure frame="none">${source}</figure>`).doc);
    const sampleDoc = '<figure frame="none"><row wrap="nowrap" align="start" gap="4"><icon name="book-open" size="xl"/><group gap="2"><title align="start">Test heading — not article content</title><text align="start">Explicit test paragraph: the heading and this body share the same right column. Keep the author\'s complete text; do not shrink or summarize it to fit.</text><text align="start">A second independent test paragraph stays in that column.</text></group></row><divider/><row wrap="nowrap" align="start" gap="4"><icon name="users" size="xl"/><group gap="2"><title align="start">Second test heading</title><text align="start">Another test body, aligned with its heading rather than spanning the icon column.</text></group></row></figure>';
    const parsedSample = parseCompose(sampleDoc); assert.equal(parsedSample.ok, true, parsedSample.error?.message);
    const documentation = renderCompose(parsedSample.doc);
    const evidence = saveEvidence ? path.join(scratch, "editorial-browser-evidence") : null;
    if (evidence) fs.mkdirSync(evidence, { recursive: true });
    const measure = `const r=e=>e.getBoundingClientRect();const line=e=>{const rg=document.createRange();rg.selectNodeContents(e);return rg.getClientRects()[0]||r(e)};const mid=b=>(b.top+b.bottom)/2;window.__gardenProbeResult=[...document.querySelectorAll('article')].map(a=>{const f=a.querySelector('figure');return {frame:getComputedStyle(f).borderTopWidth,padding:getComputedStyle(f).paddingTop,background:getComputedStyle(f).backgroundColor,dividers:a.querySelectorAll('hr').length,rows:[...a.querySelectorAll('.g-compose-row')].map(row=>{const p=[...row.querySelectorAll('p')],icon=row.querySelector('svg');return {icon:r(icon).x,iconWidth:r(icon).width,iconY:r(icon).y,iconMid:mid(r(icon)),headingY:r(p[0]).y,headingMid:mid(line(p[0])),heading:r(p[0]).x,paragraphs:p.slice(1).map(e=>r(e).x),align:getComputedStyle(p[0]).textAlign,overflow:row.scrollWidth>row.clientWidth}})}});`;
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${css.css}</style><article class="markdown-body prose" style="max-width:700px;margin:20px">${plain}</article><article class="markdown-body prose" style="max-width:700px;margin:20px">${none}</article><article class="markdown-body prose" style="max-width:700px;margin:20px">${documentation}</article><script>${measure}</script>`;
    const file = path.join(dir, "fixture.html");
    fs.writeFileSync(file, html);
    await mapConcurrent([1200, 500], 2, async (width) => {
      const scenes = await probeBrowser({
        chrome,
        url: "file://" + file,
        width,
        height: 3600,
        screenshot: evidence ? path.join(evidence, `documentation-${width}.png`) : undefined,
      });
      if (evidence) fs.writeFileSync(path.join(evidence, `documentation-${width}.json`), JSON.stringify(scenes, null, 2));
      assert.equal(scenes.length, 3);
      assert.equal(scenes[0].frame, "1px");
      assert.equal(scenes[1].frame, "0px");
      assert.equal(scenes[1].padding, "0px");
      assert.equal(scenes[1].background, "rgba(0, 0, 0, 0)");
      assert.ok(scenes[2].rows.every(row => Math.abs(row.iconY - row.headingY) < 1), "documentation icon and heading start together");
      for (const scene of scenes) {
        assert.equal(scene.dividers, 1);
        assert.equal(scene.rows.length, 2);
        for (const row of scene.rows) {
          assert.ok(row.iconWidth >= 18, `icon width ${row.iconWidth}`);
          assert.ok(row.heading > row.icon + row.iconWidth);
          assert.ok(row.paragraphs.every(x => Math.abs(x - row.heading) < 0.1));
          assert.notEqual(row.align, "center");
          assert.equal(row.overflow, false);
          assert.ok(Math.abs(row.iconMid - row.headingMid) < 1.5, "icon vertically centers with first line: " + JSON.stringify(row));
        }
      }
    });
  } finally {
    await removeFixtureDir(dir);
  }
});
