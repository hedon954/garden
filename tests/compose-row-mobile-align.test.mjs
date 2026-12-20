import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { parseCompose, renderCompose } from "../ui/compose/index.mjs";
import { removeFixtureDir } from "./browser-fixture.mjs";

const root = path.resolve(import.meta.dirname, "..");
const chrome = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/chromium"].find((file) => file && fs.existsSync(file));

const fixtures = {
  stages: '<row align="center" gap={2} size="sm"><text size="sm">立项前</text><arrow dir="right"/><text size="sm">定规矩</text><arrow dir="right"/><text size="sm">产品探索阶段</text><arrow dir="right"/><text size="sm">工程开发阶段</text><arrow dir="right"/><text size="sm">发布与改版阶段</text></row>',
  explicitStart: '<row align="center" gap={2}><text align="start">显式左对齐</text><arrow dir="right"/><text>默认标签</text></row>',
  unmarked: '<row gap={2}><text>未声明对齐</text><arrow dir="right"/><text>下一阶段</text></row>',
  nestedProse: '<row align="center" gap={2}><card><text>卡片内段落应保持左对齐，用来确认不会把 Markdown 段落一起居中。</text></card></row>',
  nowrap: '<row align="center" wrap="nowrap" gap={2}><text>横排标签</text><arrow dir="right"/><text>仍横排</text></row>',
  stack: '<stack align="center" gap={2}><text>堆叠标签</text><arrow dir="down"/><text>第二行</text></stack>',
};

function render(source) {
  const parsed = parseCompose(source);
  assert.equal(parsed.ok, true, parsed.error?.message);
  return renderCompose(parsed.doc);
}

const measure = `const mid=r=>(r.left+r.right)/2;
const glyph=el=>{const range=document.createRange();range.selectNodeContents(el);return range.getBoundingClientRect()};
const result={};
for(const article of document.querySelectorAll('article[data-case]')){
  const name=article.dataset.case;
  const row=article.querySelector('.g-compose-row, .g-compose-stack');
  const texts=[...article.querySelectorAll('.g-compose-text, .g-compose-h')];
  const arrow=article.querySelector('.g-compose-arrow');
  const rowBox=row.getBoundingClientRect();
  result[name]={
    direction:getComputedStyle(row).flexDirection,
    wrap:row.getAttribute('data-wrap'),
    align:row.getAttribute('data-align'),
    texts:texts.map(el=>{
      const box=el.getBoundingClientRect();
      const g=glyph(el);
      return {text:el.textContent,css:getComputedStyle(el).textAlign,attr:el.getAttribute('data-align'),
        boxMid:mid(box),glyphMid:mid(g),glyphLeft:g.left,rowMid:mid(rowBox),rowLeft:rowBox.left,
        arrowMid:arrow?mid(arrow.getBoundingClientRect()):null};
    })
  };
}
document.getElementById('metrics').textContent=JSON.stringify(result);`;

test("columnized centered rows center direct labels but honor explicit start and nested prose", { skip: !chrome, timeout: 60_000 }, async () => {
  const evidence = path.join(root, ".garden/compose-row-mobile-align-evidence");
  fs.mkdirSync(evidence, { recursive: true });
  const dir = fs.mkdtempSync(path.join(root, ".garden/compose-row-mobile-align-"));
  try {
    const css = [path.join(root, "app/styles/tokens.css"), path.join(root, "ui/compose/compose.css")].map((file) => fs.readFileSync(file, "utf8")).join("\n");
    const body = Object.entries(fixtures).map(([name, source]) => `<article data-case="${name}" class="markdown-body" style="max-width:740px;margin:16px auto;padding:0 16px">${render(source)}</article>`).join("");
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style>${body}<pre id="metrics"></pre><script>${measure}</script>`;
    const file = path.join(dir, "fixture.html");
    fs.writeFileSync(file, html);
    for (const width of [375, 1200]) {
      const output = spawnSync(chrome, [
        "--headless=new", "--disable-gpu", "--no-first-run", "--disable-background-networking",
        `--window-size=${width},2400`, `--user-data-dir=${path.join(dir, "profile-" + width)}`,
        `--screenshot=${path.join(evidence, "align-" + width + ".png")}`, "--dump-dom", "file://" + file,
      ], { encoding: "utf8", timeout: 20000, maxBuffer: 8 * 1024 * 1024 });
      assert.equal(output.status, 0, output.stderr);
      const match = output.stdout.match(/<pre id="metrics">([^<]+)<\/pre>/);
      assert.ok(match, "browser executed measurement");
      const result = JSON.parse(match[1].replace(/&quot;/g, '"'));
      fs.writeFileSync(path.join(evidence, `align-${width}.json`), JSON.stringify(result, null, 2));
      if (width <= 800) {
        assert.equal(result.stages.direction, "column");
        for (const text of result.stages.texts) {
          assert.equal(text.css, "center", JSON.stringify(text));
          assert.ok(Math.abs(text.glyphMid - text.arrowMid) < 2, "stage label should share the arrow center: " + JSON.stringify(text));
        }
        assert.equal(result.explicitStart.texts[0].css, "start", JSON.stringify(result.explicitStart.texts[0]));
        assert.equal(result.explicitStart.texts[0].attr, "start");
        assert.ok(result.explicitStart.texts[0].glyphMid < result.explicitStart.texts[0].rowMid - 8, "explicit start stays left of center: " + JSON.stringify(result.explicitStart.texts[0]));
        assert.equal(result.explicitStart.texts[1].css, "center");
        assert.equal(result.unmarked.direction, "column");
        for (const text of result.unmarked.texts) {
          assert.ok(text.css === "start" || text.css === "left", JSON.stringify(text));
          assert.ok(text.glyphMid < text.rowMid - 8, "unmarked labels stay start-aligned: " + JSON.stringify(text));
        }
        assert.ok(result.nestedProse.texts[0].css === "start" || result.nestedProse.texts[0].css === "left", JSON.stringify(result.nestedProse.texts[0]));
        assert.ok(result.nestedProse.texts[0].glyphLeft - result.nestedProse.texts[0].rowLeft < 24, "nested card prose still starts on the left: " + JSON.stringify(result.nestedProse.texts[0]));
        assert.equal(result.nowrap.direction, "row");
        for (const text of result.nowrap.texts) {
          assert.ok(text.css === "start" || text.css === "left", "nowrap rows keep horizontal text alignment: " + JSON.stringify(text));
        }
      } else {
        assert.equal(result.stages.direction, "row");
        for (const text of result.stages.texts) {
          assert.ok(text.css === "start" || text.css === "left", "desktop wrapping row does not inherit a new text-align: " + JSON.stringify(text));
        }
      }
      for (const text of result.stack.texts) {
        assert.equal(text.css, "center", "stack align=center still centers labels: " + JSON.stringify(text));
      }
    }
  } finally {
    await removeFixtureDir(dir);
  }
});

test("narrow viewport and narrow @container cover fan, grids, tables, steps, lanes, disclosure isolation, and play rows", { skip: !chrome, timeout: 60_000 }, async () => {
  const dir = fs.mkdtempSync(path.join(root, ".garden/compose-narrow-grid-"));
  try {
    const css = [
      path.join(root, "app/styles/tokens.css"),
      path.join(root, "ui/compose/compose.css"),
      path.join(root, "ui/react/ui.css"),
    ].map((file) => fs.readFileSync(file, "utf8")).join("\n")
      + "\n.markdown-body details { margin: 34px 0; padding: 16px 18px; background: #eee; }";
    const cases = {
      fanAndFour: '<figure><stack gap={2} align="center"><card align="center"><title size="sm">Agent</title></card><fan n="4"/><grid cols={4} gap={2}><card align="center"><text>详情</text></card><card align="center"><text>行情</text></card><card align="center"><text>成色</text></card><card align="center"><text>风险</text></card></grid></stack></figure>',
      keyValue: '<figure><grid cols={4} gap={2}><grid-item span={1}><text size="sm" tone="muted">购买目标</text></grid-item><grid-item span={3}><text size="sm">**二手 iPhone**</text></grid-item><grid-item span={1}><text size="sm" tone="muted">预算</text></grid-item><grid-item span={3}><text size="sm">**3000 元左右**</text></grid-item></grid></figure>',
      svgGrid: '<figure><grid cols={4} gap={3}><grid-item span={1}><svg viewBox="0 0 180 120" width="180"><rect x="10" y="10" width="160" height="100" rx="8" fill="none" stroke="currentColor"/></svg></grid-item><grid-item span={3}><group gap={1}><text>**Agentic Search**</text><text>多步探索并缩小信息范围。</text></group></grid-item></grid></figure>',
      nowrapArrow: '<figure><row align="center" wrap="nowrap" gap={2}><text>A</text><arrow dir="right"/><text>B</text></row></figure>',
      tableClean: '<figure><card><table variant="clean"><thead><tr><th>测量维度</th><th>测量方式</th><th align="end">常见范围</th></tr></thead><tbody><tr><td>**表径**</td><td>横跨表壳直径，不含表冠</td><td align="end">36–44 mm</td></tr></tbody></table></card></figure>',
      stepsRow: '<figure><steps direction="row"><step id="s1"><title>步骤一</title><text>扫描围栏</text><note>展开说明文本</note></step><step id="s2"><title>步骤二</title><text>原子写回</text></step></steps></figure>',
      lanes: '<figure><lanes><actor>浏览器</actor><actor>客户端应用</actor><actor>授权服务器</actor><message from="1" to="2" tone="forward">点击登录</message><message from="2" to="3" tone="forward">跳转授权</message></lanes></figure>',
    };
    const playFixture = `<section data-case="playBetween"><figure class="garden-ui"><div class="garden-ui-body"><div class="garden-ui-stack" data-direction="row" data-justify="between" style="gap:12px"><p class="garden-ui-note">Daybreak · 03 / HARDENED · Both routes blocked</p><button type="button" class="garden-ui-button">Replay</button></div></div></figure></section>`;
    const body = Object.entries(cases).map(([name, source]) => `<section data-case="${name}">${render(source)}</section>`).join("") + playFixture;
    const probe = `const mid=r=>(r.left+r.right)/2;const out={};
      for(const sec of document.querySelectorAll('section[data-case]')){
        const fig=sec.querySelector('.g-compose, .garden-ui');const fr=fig.getBoundingClientRect();
        const fan=sec.querySelector('.g-compose-fan');
        const visibleFanArrows=fan?[...fan.querySelectorAll('.g-compose-arrow')].filter(a=>getComputedStyle(a).display!=='none'):[];
        const grid=sec.querySelector('.g-compose-grid');
        const svg=sec.querySelector('.g-compose-svg');
        const arrow=sec.querySelector('.g-compose-row .g-compose-arrow, .g-compose-steps .g-compose-arrow');
        const tblWrap=sec.querySelector('.g-compose-table-wrap');
        const tblCells=[...sec.querySelectorAll('.g-compose-table th, .g-compose-table td')].map(c=>Math.round(c.getBoundingClientRect().width));
        const endCell=sec.querySelector('.g-compose-table td[data-align="end"]');
        const disc=sec.querySelector('.g-compose-disclosure');
        const lanesHead=sec.querySelector('.g-compose-lanes-head');
        const laneRoute=sec.querySelector('.g-compose-lane-route');
        const playStack=sec.querySelector('.garden-ui-stack[data-justify="between"]');
        const playBtn=sec.querySelector('.garden-ui-button');
        out[sec.dataset.case]={
          overflow:fig.scrollWidth>fig.clientWidth+2,
          fanCount:visibleFanArrows.length,
          fanDeltaX:visibleFanArrows[0]?Math.abs(mid(visibleFanArrows[0].getBoundingClientRect())-mid(fr)):null,
          gridCols:grid?getComputedStyle(grid).gridTemplateColumns.split(' ').length:0,
          svgDeltaX:svg?Math.abs(mid(svg.getBoundingClientRect())-mid(fr)):null,
          rowArrowTransform:arrow?getComputedStyle(arrow).transform:null,
          arrowDeltaX:arrow?Math.abs(mid(arrow.getBoundingClientRect())-mid(fr)):null,
          tblWrapOverflowX:tblWrap?getComputedStyle(tblWrap).overflowX:null,
          minCellWidth:tblCells.length?Math.min(...tblCells):null,
          endCellLines:endCell?(()=>{const r=document.createRange();r.selectNodeContents(endCell.firstElementChild||endCell);return r.getClientRects().length;})():null,
          discMarginTop:disc?getComputedStyle(disc).marginTop:null,
          discPaddingTop:disc?getComputedStyle(disc).paddingTop:null,
          lanesHeadDir:lanesHead?getComputedStyle(lanesHead).flexDirection:null,
          lanesHeadWrap:lanesHead?getComputedStyle(lanesHead).flexWrap:null,
          laneRouteAlign:laneRoute?getComputedStyle(laneRoute).textAlign:null,
          playStackWrap:playStack?getComputedStyle(playStack).flexWrap:null,
          playBtnHeight:playBtn?Math.round(playBtn.getBoundingClientRect().height):null,
          playBtnWhiteSpace:playBtn?getComputedStyle(playBtn).whiteSpace:null,
        };
      }
      document.getElementById('out').textContent=JSON.stringify(out);`;
    const makeHtml = (wrapStyle) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><main class="markdown-body" style="${wrapStyle}">${body}</main><pre id="out"></pre><script>${probe}</script>`;

    for (const [label, width, wrapStyle] of [
      ["mobile-375", 375, "padding:12px"],
      ["container-375-at-1200", 1200, "width:375px;margin:0 auto;padding:12px"],
    ]) {
      const file = path.join(dir, `${label}.html`);
      fs.writeFileSync(file, makeHtml(wrapStyle));
      const output = spawnSync(chrome, [
        "--headless=new", "--disable-gpu", "--no-first-run", "--disable-background-networking",
        `--window-size=${width},2600`, `--user-data-dir=${path.join(dir, "prof-" + label)}`,
        "--dump-dom", "file://" + file,
      ], { encoding: "utf8", timeout: 20000, maxBuffer: 8 * 1024 * 1024 });
      assert.equal(output.status, 0, output.stderr);
      const match = output.stdout.match(/<pre id="out">([^<]+)<\/pre>/);
      assert.ok(match, label);
      const res = JSON.parse(match[1].replace(/&quot;/g, '"'));

      assert.equal(res.fanAndFour.overflow, false, label);
      assert.equal(res.fanAndFour.fanCount, 1, label);
      assert.ok(res.fanAndFour.fanDeltaX < 2, `${label}: fan off-center ${res.fanAndFour.fanDeltaX}`);
      assert.equal(res.fanAndFour.gridCols, 2, `${label}: 4 peer cards should stay 2x2`);

      assert.equal(res.keyValue.overflow, false, label);
      assert.equal(res.keyValue.gridCols, 2, `${label}: key-value grid should stay 2 columns`);

      assert.equal(res.svgGrid.overflow, false, label);
      assert.equal(res.svgGrid.gridCols, 1, label);
      assert.ok(res.svgGrid.svgDeltaX < 2, `${label}: stacked SVG should be centered (${res.svgGrid.svgDeltaX})`);

      assert.notEqual(res.nowrapArrow.rowArrowTransform, "none", `${label}: nowrap row arrow must stay rotated horizontally`);

      assert.equal(res.tableClean.overflow, false, `${label}: tableClean outer figure should not overflow`);
      assert.equal(res.tableClean.tblWrapOverflowX, "auto", `${label}: table should scroll horizontally in wrapper`);
      assert.ok(res.tableClean.minCellWidth >= 60, `${label}: table cells must not crush below 60px (got ${res.tableClean.minCellWidth})`);
      assert.equal(res.tableClean.endCellLines, 1, `${label}: right-aligned range cell must stay single-line (got ${res.tableClean.endCellLines})`);

      assert.equal(res.stepsRow.rowArrowTransform, "none", `${label}: columnized steps dir=row arrow must point down`);
      assert.ok(res.stepsRow.arrowDeltaX < 2, `${label}: steps arrow must be centered (${res.stepsRow.arrowDeltaX})`);
      assert.equal(res.stepsRow.discMarginTop, "0px", `${label}: .markdown-body details margin must not leak into compose disclosures`);
      assert.equal(res.stepsRow.discPaddingTop, "0px", `${label}: .markdown-body details padding must not leak into compose disclosures`);

      assert.equal(res.lanes.lanesHeadDir, "row", `${label}: narrow lanes actor pills should wrap in a row`);
      assert.equal(res.lanes.lanesHeadWrap, "wrap", label);
      assert.equal(res.lanes.laneRouteAlign, "start", `${label}: narrow lanes route should align with message label`);

      assert.equal(res.playBetween.overflow, false, `${label}: play block must not overflow`);
      assert.equal(res.playBetween.playStackWrap, "wrap", `${label}: narrow play justify=between should wrap cleanly`);
      assert.equal(res.playBetween.playBtnWhiteSpace, "nowrap", `${label}: play button must not split words`);
      assert.ok(res.playBetween.playBtnHeight <= 42, `${label}: Replay button must stay single-line pill (got ${res.playBetween.playBtnHeight})`);
    }
  } finally {
    await removeFixtureDir(dir);
  }
});
