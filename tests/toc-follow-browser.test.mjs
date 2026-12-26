import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { assertLayoutViewport } from "./browser-viewport.mjs";
import { mapConcurrent, probeBrowser, removeFixtureDir, waitForBrowserCondition } from "./browser-fixture.mjs";
import { buildStaticFixtureSite, serveExportedSite } from "./shared-browser-site.mjs";
import { writeTocFollowFixture } from "./toc-follow-fixture.mjs";

const root = path.resolve(import.meta.dirname, "..");
const chrome = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/chromium"].find(p => p && fs.existsSync(p));
const saveEvidence = process.env.GARDEN_SAVE_EVIDENCE === "1";

const common = `${waitForBrowserCondition}
const pause=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
function check(value,message){if(!value)throw Error(message)}
let panel;
function expanded(){return [...panel.querySelectorAll('.toc-section-toggle[aria-expanded="true"]')].map(b=>decodeURIComponent(b.closest('li').querySelector(':scope>.toc-item-row>a').hash.slice(1))).sort()}
function visible(){return [...panel.querySelectorAll('.toc-list a')].filter(a=>a.getClientRects().length).map(a=>decodeURIComponent(a.hash.slice(1)))}
async function open(){if(innerWidth<=900&&panel.dataset.mobileOpen!=='true'){document.querySelector('.toc-mobile-trigger').click();await waitFor(()=>panel.dataset.mobileOpen==='true','open drawer');await waitFor(()=>{const t=getComputedStyle(panel).transform;return t==='none'||Math.abs(new DOMMatrixReadOnly(t).m42)<.5},'drawer transition settled');await pause()}}
async function close(){if(innerWidth<=900&&panel.dataset.mobileOpen==='true'){panel.querySelector('.toc-mobile-close').click();await waitFor(()=>panel.dataset.mobileOpen==='false','close drawer');await pause()}}
async function go(id){await close();dispatchEvent(new WheelEvent('wheel'));const target=document.getElementById(id);scrollTo(0,scrollY+target.getBoundingClientRect().top-document.querySelector('.sh-header').getBoundingClientRect().bottom-20);await waitFor(()=>panel.dataset.tocActive===id,'reading '+id);await pause()}
`;

const behavior = `${common}
addEventListener('load',async()=>{try{
 await waitFor(()=>document.querySelector('.toc-mobile-trigger'),'hydrated header portal');await document.fonts.ready;panel=document.querySelector('.toc');await pause();
 check(panel.querySelectorAll('.toc-mode-controls button').length===1,'only one TOC action');check(panel.querySelector('.toc-mode-controls').textContent.trim()===''&&panel.querySelector('[data-toc-mode-toggle]').getAttribute('aria-label')==='Expand all','no extra mode labels');check(!panel.querySelector('.toc-mode-status,[role="status"]'),'no manual status label');check(panel.dataset.tocMode==='follow','default mode');check(expanded().length===0,'article introduction must show roots only');check(visible().join(',')==='chapter-a,chapter-b,chapter-c,summary','initial root outline');
 const action=panel.querySelector('[data-toc-mode-toggle]'),title=panel.querySelector('.toc-header>p');await open();const a=action.getBoundingClientRect(),t=title.getBoundingClientRect();check(action.closest('.toc-header')&&action.querySelector('svg'),'icon must be in title row');check(Math.abs((a.top+a.bottom-t.top-t.bottom)/2)<1,'title and icon must share vertical center');check(a.left>=t.right&&a.width>=(innerWidth<=900?44:24),'icon must be right aligned with usable hit area');await close();
 const steps=[];for(const [id,ancestry]of[['chapter-a',['chapter-a']],['detail-a1',['chapter-a','detail-a1']],['deep-a1',['chapter-a','detail-a1']],['detail-b1',['chapter-b','detail-b1']],['deeper-b1',['chapter-b','detail-b1']],['detail-a1',['chapter-a','detail-a1']]]){await go(id);check(JSON.stringify(expanded())===JSON.stringify(ancestry),'incorrect active path '+id+': '+expanded());await open();check(visible().includes(id),'active hidden '+id);steps.push({id,expanded:expanded()});await close()}
 if(innerWidth>900){await go('detail-a1');panel.querySelector('a[href="#deep-a1"]').focus();await go('chapter-b');check(document.activeElement?.hash==='#chapter-a','collapsed branch lost keyboard focus')}
 await open();panel.querySelector('[data-toc-mode-toggle]').click();await pause();check(panel.dataset.tocMode==='all','all mode');check(panel.querySelector('[data-toc-mode-toggle]').getAttribute('aria-label')==='Resume following','all action must offer resume');const all=expanded();check(visible().length===12,'expand all omits headings');if(innerWidth<=900){const rowHeights=[...panel.querySelectorAll('.toc-list a')].filter(l=>l.getClientRects().length).map(l=>l.getBoundingClientRect().height);check(rowHeights.every(h=>h>=40-.1),'mobile TOC rows below 40px touch floor: '+JSON.stringify(rowHeights))}await go('chapter-c');check(JSON.stringify(expanded())===JSON.stringify(all),'scroll changed manual expand-all');
 await open();panel.querySelector('a[href="#chapter-a"]').closest('li').querySelector(':scope>.toc-item-row>button').click();await pause();check(panel.dataset.tocMode==='manual','individual toggle must select manual browsing');check(panel.querySelector('.toc-mode-controls').textContent.trim()===''&&panel.querySelector('[data-toc-mode-toggle]').getAttribute('aria-label')==='Resume following','manual state must not add visible labels');const fromAll=expanded();check(!fromAll.includes('chapter-a')&&all.filter(id=>id!=='chapter-a').every(id=>fromAll.includes(id)),'leaving expand-all lost untouched branches');await go('chapter-b');check(JSON.stringify(expanded())===JSON.stringify(fromAll),'scroll changed pinned expand-all branches');
 await open();panel.querySelector('[data-toc-mode-toggle]').click();await pause();check(panel.dataset.tocMode==='follow','resume following before scoped manual check');await close();dispatchEvent(new WheelEvent('wheel'));scrollTo(0,0);await waitFor(()=>!panel.dataset.tocActive,'return to introduction for scoped manual check');await open();panel.querySelector('a[href="#chapter-a"]').closest('li').querySelector(':scope>.toc-item-row>button').click();await pause();check(expanded().join(',')==='chapter-a','manual expand of one chapter');await go('detail-b1');check(expanded().includes('chapter-a'),'pinned chapter collapsed while reading elsewhere');check(expanded().includes('chapter-b')&&expanded().includes('detail-b1'),'untouched branch stopped following');check(!expanded().includes('detail-a1'),'untouched nested section stayed open');await go('chapter-b');const manual=expanded();
 await open();panel.querySelector('[data-toc-mode-toggle]').click();await pause();check(panel.dataset.tocMode==='follow','resume following');check(panel.querySelector('[data-toc-mode-toggle]').getAttribute('aria-label')==='Expand all','resumed action must offer expand');check(expanded().join(',')==='chapter-b','resume did not rebuild current branch');
 panel.querySelector('a[href="#detail-b1"]').click();await waitFor(()=>location.hash==='#detail-b1','TOC link destination');await waitFor(()=>panel.dataset.tocActive==='detail-b1','TOC active destination');await pause();check(visible().includes('detail-b1'),'clicked node hidden');check(document.activeElement?.id==='detail-b1','chapter selection did not focus heading');check(document.getElementById('detail-b1').getBoundingClientRect().top>=document.querySelector('.sh-header').getBoundingClientRect().bottom-1,'sticky header covers selected heading');
 await open();if(innerWidth<=900){const button=document.querySelector('.toc-mobile-trigger'),b=button.getBoundingClientRect();check(b.width>=44&&b.height>=44,'persistent entry below 44px');dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await waitFor(()=>panel.dataset.mobileOpen==='false','Escape close');await pause();check(document.activeElement===button,'Escape focus did not return')}
 await close();dispatchEvent(new WheelEvent('wheel'));scrollTo(0,document.documentElement.scrollHeight);await waitFor(()=>panel.dataset.tocActive==='summary','last heading at page end');check(expanded().length===0,'end retains old chapter');scrollTo(0,0);await waitFor(()=>!panel.dataset.tocActive,'return to introduction');check(expanded().length===0,'top retains old chapter');
 await open();panel.querySelector('[data-toc-mode-toggle]').click();await close();const origin=performance.timeOrigin;document.querySelector('a[href="/"]').click();await waitFor(()=>location.pathname==='/'&&document.querySelector('#ft')&&document.querySelector('a[href*="/blog/toc-fixture"]'),'home Link');document.querySelector('a[href*="/blog/toc-fixture"]').click();await waitFor(()=>document.querySelector('.toc-mobile-trigger')&&document.querySelector('.toc')!==panel,'normal Link reentry');panel=document.querySelector('.toc');await pause();check(panel.dataset.tocMode==='follow','manual mode leaked to new reading session');check(origin===performance.timeOrigin,'client reentry reloaded document');
 window.__gardenProbeResult={steps,all,manual,viewport:[innerWidth,document.documentElement.clientWidth,document.documentElement.scrollWidth],singleEntry:document.querySelectorAll('.toc-mobile-trigger').length,reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches};
}catch(error){window.__gardenProbeResult={probeError:error.stack}}},{once:true});`;

test("contents follows one ancestry path, respects all/manual browsing and stays reachable throughout reading", { skip: !chrome, timeout: 240_000 }, async () => {
  const shared = process.env.GARDEN_BROWSER_SITE || process.env.GARDEN_TOC_SITE;
  const owned = !shared;
  const evidence = saveEvidence ? path.join(root, ".garden/toc-follow-evidence") : null;
  if (evidence) fs.mkdirSync(evidence, { recursive: true });
  const dir = owned ? fs.mkdtempSync(path.join(root, ".garden/toc-follow-")) : path.resolve(shared);
  let server;
  try {
    if (owned) {
      writeTocFollowFixture(dir);
      await buildStaticFixtureSite(dir, path.join(dir, "build.log"));
    }
    const served = await serveExportedSite(path.join(dir, "dist/client"));
    server = served.server;
    const url = `${served.base}blog/toc-fixture/`;
    await mapConcurrent([
      ...[300, 375, 1200].map((width) => async () => {
        const result = await probeBrowser({
          chrome, url, width, height: 900, mobile: width < 1200, reducedMotion: width === 300,
          initScript: behavior, includeDiagnostics: true, timeoutMs: 45_000,
        });
        if (evidence) fs.writeFileSync(path.join(evidence, `behavior-${width}.json`), JSON.stringify(result, null, 2));
        assertLayoutViewport(result.viewport, width);
        assert.equal(result.singleEntry, 1);
        assert.deepEqual(result.browserDiagnostics.logs.filter(x => x.level === "error"), []);
        if (width === 300) assert.ok(result.reducedMotion);
      }),
      async () => {
        const direct = await probeBrowser({
          chrome, url: url + "#deeper-b1", width: 375, height: 900, mobile: true,
          initScript: `${common};addEventListener('load',async()=>{try{await waitFor(()=>document.querySelector('.toc-mobile-trigger'),'portal');panel=document.querySelector('.toc');await waitFor(()=>panel.dataset.tocActive==='deeper-b1','direct hash');await open();window.__gardenProbeResult={expanded:expanded(),visible:visible()}}catch(error){window.__gardenProbeResult={probeError:error.stack}}},{once:true});`,
        });
        assert.deepEqual(direct.expanded, ["chapter-b", "detail-b1"]);
        assert.ok(direct.visible.includes("deeper-b1"));
        if (evidence) fs.writeFileSync(path.join(evidence, "direct-hash.json"), JSON.stringify(direct, null, 2));
      },
      async () => {
        const nojs = await probeBrowser({
          chrome, url, width: 300, height: 900, mobile: true, scriptingEnabled: false,
          probeExpression: `(()=>{if(document.readyState!=='complete')return;const state=window.__nojsToc??={phase:0};const panel=document.querySelector('.toc');if(!state.phase){document.querySelector('.toc-header-nojs').click();state.phase=1;return}if(state.phase===1){if(getComputedStyle(panel).visibility!=='visible')return;const links=[...panel.querySelectorAll('.toc-list a')];if(links.some(a=>!a.getClientRects().length))return{probeError:'no-JS hides a nested heading'};const deep=panel.querySelector('a[href="#deeper-b1"]');deep.focus();if(document.activeElement!==deep)return{probeError:'no-JS nested link not keyboard focusable'};deep.click();state.phase=2;return}if(location.hash!=='#deeper-b1'||getComputedStyle(panel).visibility!=='hidden')return;return{allAccessible:true,modeControlsHidden:getComputedStyle(panel.querySelector('.toc-mode-controls')).display==='none',viewport:[innerWidth,document.documentElement.clientWidth,document.documentElement.scrollWidth]}})()`,
        });
        assert.ok(nojs.allAccessible && nojs.modeControlsHidden);
        assert.deepEqual(nojs.viewport, [300, 300, 300]);
        if (evidence) fs.writeFileSync(path.join(evidence, "nojs.json"), JSON.stringify(nojs, null, 2));
      },
    ], 4, (task) => task());
  } finally {
    if (server) await new Promise(r => server.close(r));
    if (owned) await removeFixtureDir(dir);
  }
});
