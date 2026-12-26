import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { assertLayoutViewport } from "./browser-viewport.mjs";
import { mapConcurrent, probeBrowser, removeFixtureDir } from "./browser-fixture.mjs";
import { writePunctuationFixture } from "./punctuation-fixture.mjs";
import { buildStaticFixtureSite, serveExportedSite } from "./shared-browser-site.mjs";

const root = path.resolve(import.meta.dirname, "..");
const chrome = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/chromium"].find(file => file && fs.existsSync(file));
const saveEvidence = process.env.GARDEN_SAVE_EVIDENCE === "1";

test("inline math keeps punctuation, bounds long formulas locally and never expands the mobile page", { skip: !chrome, timeout: 240_000 }, async () => {
  const shared = process.env.GARDEN_BROWSER_SITE;
  const owned = !shared;
  const evidence = saveEvidence ? path.join(root, ".garden/inline-math-punctuation-evidence") : null;
  if (evidence) fs.mkdirSync(evidence, { recursive: true });
  const dir = owned ? fs.mkdtempSync(path.join(root, ".garden/inline-math-punctuation-")) : path.resolve(shared);
  let server;
  try {
    if (owned) {
      writePunctuationFixture(dir);
      await buildStaticFixtureSite(dir, path.join(dir, "build.log"));
    }
    const served = await serveExportedSite(path.join(dir, "dist/client"));
    server = served.server;
    const base = `${served.base}blog/punctuation-fixture/`;
    const measure = `function measure() {
      const host=document.querySelector('.markdown-body');
      if(!host||document.readyState!=='complete'||document.fonts.status!=='loaded')return;
      const isolated=[],clusters=[...host.querySelectorAll('.g-keep-punct')];
      const glued=[];
      for(const cluster of clusters){
        const math=cluster.querySelector('.katex-html > .base:last-child');
        if(!math) continue;
        glued.push(cluster);
        const text=cluster.lastChild;
        const range=document.createRange();range.selectNodeContents(text);
        const a=range.getBoundingClientRect();
        const b=math.getBoundingClientRect();
        if(a.top>b.bottom+2||a.bottom<b.top-2)isolated.push({text:text.textContent,top:a.top,mathBottom:b.bottom});
      }
      const scrolling=[];
      for(const box of host.querySelectorAll('.g-keep-punct,.g-inline-math')){
        if(box.scrollWidth<=box.clientWidth+1)continue;
        const left=box.scrollLeft;
        box.focus({preventScroll:true});
        const focusable=document.activeElement===box;
        box.scrollLeft=box.scrollWidth;
        const viewport=box.getBoundingClientRect();
        const range=document.createRange();range.selectNodeContents(box.lastChild);
        const end=range.getClientRects();const last=end[end.length-1];
        scrolling.push({width:viewport.width,scrollWidth:box.scrollWidth,clientWidth:box.clientWidth,focusable,
          moved:box.scrollLeft>0,endVisible:last&&last.right<=viewport.right+1&&last.right>=viewport.left-1});
        box.scrollLeft=left;
      }
      return {width:innerWidth,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,
        isolated,scrolling,glueCount:glued.length,mathmlCount:host.querySelectorAll('.katex-mathml math').length};
    }`;
    const driver = `${measure};addEventListener('load',async()=>{await document.fonts.ready;window.__gardenProbeResult=measure()},{once:true});`;
    await mapConcurrent([
      ...[300, 375, 1200].map((width) => async () => {
        const result = await probeBrowser({
          chrome, url: base, width, height: 900, mobile: width < 1200, initScript: driver, timeoutMs: 45_000,
        });
        if (evidence) fs.writeFileSync(path.join(evidence, `${width}.json`), JSON.stringify(result, null, 2));
        assertLayoutViewport([result.width, result.clientWidth, result.scrollWidth], width);
        assert.deepEqual(result.isolated, []);
        assert.ok(result.glueCount >= 13);
        assert.ok(result.mathmlCount > result.glueCount, "bare formulas must retain MathML too");
        assert.ok(result.scrolling.length >= 2, "long formulas, both with and without punctuation, must scroll locally");
        for (const box of result.scrolling) { assert.ok(box.focusable && box.moved && box.endVisible, JSON.stringify(box)); }
      }),
      async () => {
        const sweep = await probeBrowser({
          chrome, url: base, width: 1200, height: 900,
          initScript: `${measure};addEventListener('load',async()=>{await document.fonts.ready;const host=document.querySelector('.markdown-body'),failures=[];for(let width=180;width<=430;width++){host.style.width=width+'px';const result=measure();if(result.isolated.length||result.scrollWidth>result.clientWidth)failures.push({width,...result})}window.__gardenProbeResult={failures}},{once:true});`,
        });
        if (evidence) fs.writeFileSync(path.join(evidence, "sweep.json"), JSON.stringify(sweep, null, 2));
        assert.deepEqual(sweep.failures, [], "fine-width punctuation/overflow regression");
      },
      async () => {
        // Negative control: removing only the viewport reproduces the old failure
        // on this exact fixture and mobile layout; do not hide the long paragraph.
        const unbounded = await probeBrowser({
          chrome, url: base, width: 300, height: 900, mobile: true,
          initScript: `${measure};addEventListener('load',async()=>{await document.fonts.ready;const style=document.createElement('style');style.textContent='.markdown-body :is(.g-keep-punct,.g-inline-math){display:inline;max-width:none;overflow:visible;padding:0}';document.head.append(style);window.__gardenProbeResult=measure()},{once:true});`,
        });
        if (evidence) fs.writeFileSync(path.join(evidence, "unbounded-control.json"), JSON.stringify(unbounded, null, 2));
        assert.ok(unbounded.scrollWidth > unbounded.clientWidth, "control must expose the long formula, not silently hide it");
      },
      async () => {
        const nojs = await probeBrowser({
          chrome, url: base, width: 300, height: 900, mobile: true, scriptingEnabled: false,
          probeExpression: `(()=>{${measure};return measure()})()`,
        });
        if (evidence) fs.writeFileSync(path.join(evidence, "300-nojs.json"), JSON.stringify(nojs, null, 2));
        assert.ok(nojs.scrollWidth <= nojs.clientWidth); assert.deepEqual(nojs.isolated, []);
      },
    ], 4, (task) => task());
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (owned) await removeFixtureDir(dir);
  }
});
