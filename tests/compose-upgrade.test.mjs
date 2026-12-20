import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import * as acorn from "acorn";
import { parseCompose, renderCompose } from "../ui/compose/index.mjs";
import { parsePlayCompose } from "../ui/compose/dil.mjs";
import { compileUiBlock } from "../ui/core/compile.mjs";
import { analyzeExpr, evaluate } from "../ui/core/expr.mjs";
import { duration, formatValue, isValidFormat } from "../ui/core/format.mjs";
import { lookupFrom } from "../ui/core/state.mjs";
import { renderStatic } from "../ui/core/static.mjs";
import { renderArticleContent } from "../ui/garden/article-content.mjs";
import { buildSrcdoc } from "../ui/host.mjs";
import { installManagedSkills } from "../scripts/managed-skills.mjs";

const engineRoot = path.resolve(import.meta.dirname, "..");

test("static table defaults to clean variant, supports grid variant, and rejects unknown variant", () => {
  const clean = parseCompose("<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>");
  assert.equal(clean.ok, true);
  assert.match(renderCompose(clean.doc), /data-variant="clean"/u);

  const grid = parseCompose('<table variant="grid"><tbody><tr><td>1</td></tr></tbody></table>');
  assert.equal(grid.ok, true);
  assert.match(renderCompose(grid.doc), /data-variant="grid"/u);

  const bad = parseCompose('<table variant="striped"><tbody><tr><td>1</td></tr></tbody></table>');
  assert.equal(bad.ok, false);
  assert.equal(bad.error.code, "compose-invalid");
});

test("static icon accepts color, inline svg with width sets data-inline, and depth limit allows 12 levels but rejects 17", () => {
  const icon = parseCompose('<row><icon name="folder" color="#d97910"/><text>src</text></row>');
  assert.equal(icon.ok, true, icon.error?.message);
  const iconHtml = renderCompose(icon.doc);
  assert.match(iconHtml, /--compose-color:#d97910/u);

  const inlineSvg = parseCompose('<row><svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/></svg><text>ok</text></row>');
  assert.equal(inlineSvg.ok, true, inlineSvg.error?.message);
  assert.match(renderCompose(inlineSvg.doc), /g-compose-svg" data-inline="true"/u);

  const nest = (n) => `${"<stack>".repeat(n)}<text>leaf</text>${"</stack>".repeat(n)}`;
  assert.equal(parseCompose(nest(12)).ok, true);
  assert.equal(parseCompose(nest(17)).ok, false);
});

test("inline bold starting with punctuation renders strong while leading asterisk footnote stays protected", () => {
  const price = renderArticleContent("**¥3680**", { inline: true });
  assert.equal(price, "<strong>¥3680</strong>");

  const bracket = renderArticleContent("**「重点」**", { inline: true });
  assert.equal(bracket, "<strong>「重点」</strong>");

  const footnote = renderArticleContent("* 注：示例数据", { inline: true });
  assert.equal(footnote, "* 注：示例数据");
});

test("indented html island renders real DOM with table CSS properties instead of indented code blocks", () => {
  const source = [
    "        <table style=\"width:100%;border-collapse:collapse;table-layout:fixed\">",
    "          <tbody>",
    "",
    "            <tr><td>A</td><td>1</td></tr>",
    "          </tbody>",
    "        </table>",
  ].join("\n");
  const out = renderArticleContent(source, { html: true });
  assert.match(out, /<table[^>]*border-collapse:collapse/u);
  assert.doesNotMatch(out, /<pre><code>/u);
});

test("dil.mjs fixes $& island leak and {#if} direct <html> island wrapping", () => {
  const dollar = parsePlayCompose(
    { id: "bake-leak" },
    `caption: bake\n---\n{@body const [n, setN] = DIL.useState(10);}\n<html>\n  <div>$&#123;n * 2&#125; raised</div>\n</html>\n<stat value={n * 2} />`,
  );
  assert.equal(dollar.error, undefined);
  assert.equal(dollar.uiSource.includes("GARDENCONTENTISLAND"), false);
  const compiledDollar = compileUiBlock(dollar.uiSource);
  assert.equal(compiledDollar.check.ok, true, JSON.stringify(compiledDollar.check.diagnostics));

  const ifHtml = parsePlayCompose(
    { id: "if-html" },
    `caption: diff\n---\n{@body const [m, setM] = DIL.useState("a");}\n<choice bind="m" options={["a", "b"]} />\n{#if m == "a"}\n  <html>\n    <p style="margin:0">Alpha</p>\n  </html>\n{:else}\n  <html>\n    <p style="margin:0">Beta</p>\n  </html>\n{/if}`,
  );
  assert.equal(ifHtml.error, undefined);
  const compiledIf = compileUiBlock(ifHtml.uiSource);
  assert.equal(compiledIf.check.ok, true, JSON.stringify(compiledIf.check.diagnostics));
});

test("multi-line <sandbox preset='editorial'> lowers cleanly, preserves JS/CSS syntax, injects preset, and emits fallback text", () => {
  const body = `caption: 交互演示
frame: none
---
<sandbox title="Buyer Memory" preset="editorial">
  <template>
    <div class="panel sec">
      <button class="sw" id="sw" role="switch" aria-checked="false"><span class="sw-track"></span><span>同步</span></button>
      <div id="out">$&#123;state&#125;</div>
    </div>
  </template>
  <style>
    .demo { color: var(--teal); }
  </style>
  <script>
    const fmt = (x) => \`\${x} 台\`;
    document.getElementById("out").textContent = fmt(2);
  </script>
  <fallback>对比本人画像与本次购买任务两种记忆归属对今日推荐的影响。</fallback>
</sandbox>`;
  const parsed = parsePlayCompose({ id: "sb-multi" }, body);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.uiSource.includes("GARDENCONTENTISLAND"), false);
  const compiled = compileUiBlock(parsed.uiSource);
  assert.equal(compiled.check.ok, true, JSON.stringify(compiled.check.diagnostics));

  const text = renderStatic(compiled.payload, "text");
  assert.match(text, /Buyer Memory/u);
  assert.match(text, /本人画像与本次购买任务/u);

  const srcdoc = buildSrcdoc({ html: "<div class=\"panel\"></div>", preset: "editorial", theme: "light" });
  assert.match(srcdoc, /--zone-purp:/u);
  assert.match(srcdoc, /\.sw-track/u);

  // Remote scripts inside multi-line sandbox must still be rejected.
  const remote = parsePlayCompose(
    { id: "sb-remote" },
    `caption: bad\n---\n<sandbox title="bad"><template><script src="https://evil.test/x.js"></script></template></sandbox>`,
  );
  assert.equal(compileUiBlock(remote.uiSource).check.ok, false);
});

test("duration formatter and safe pure array/string/number methods work while unsafe callbacks stay blocked", () => {
  assert.equal(duration(1690), "28:10");
  assert.equal(duration(3665), "1:01:05");
  assert.equal(duration(-90), "-1:30");
  assert.equal(isValidFormat("duration"), true);
  assert.equal(formatValue(1540, "duration"), "25:40");

  const run = (src, scope = {}) => {
    const ast = acorn.parseExpressionAt(src, 0, { ecmaVersion: "latest" });
    const analyzed = analyzeExpr(ast);
    assert.deepEqual(analyzed.problems, [], src);
    return evaluate(ast, lookupFrom(scope));
  };
  assert.equal(run("rows.filter(r => r.v > 2).map(r => r.k).join(',')", { rows: [{ k: "a", v: 1 }, { k: "b", v: 3 }, { k: "c", v: 5 }] }), "b,c");
  assert.equal(run("rows.reduce((acc, r) => acc + r.v, 0)", { rows: [{ v: 2 }, { v: 4 }] }), 6);
  assert.equal(run("(3.14159).toFixed(2)"), "3.14");
  assert.equal(run("'hello'.toUpperCase().slice(0, 2)"), "HE");

  for (const bad of ["rows.map(1)", "rows.map(x => { return x; })", "rows.constructor()", "Math.pow(2, 3)"]) {
    const ast = acorn.parseExpressionAt(bad, 0, { ecmaVersion: "latest" });
    assert.notEqual(analyzeExpr(ast).problems.length, 0, bad);
  }
});

test("Play supports dynamic colors, optional labels, Slider ticks, Caption align, and Chart selected+duration", () => {
  const body = `caption: 5K 交互图
---
{@body
  const [run, setRun] = DIL.useState(8);
  const rows = [{ r: 1, s: 1690 }, { r: 2, s: 1645 }, { r: 8, s: 1540 }];
}
<caption align="start" size="sm">成绩持续提升</caption>
<chart data={rows} x={r} selected={run} yFormat="duration">
  <line y={s} label="用时" format="duration" />
</chart>
<card backgroundColor={run == 8 ? "#eef8f2" : "transparent"} color={run == 8 ? "#1f7a5c" : "#666666"}>
  <stat value={rows.find(item => item.r == run).s} format="duration" />
</card>
<slider bind="run" label="Run" min={1} max={8} step={1} ticks={["1", "4", "8"]} />
<choice bind="run" options={[1, 2, 8]} />`;
  const parsed = parsePlayCompose({ id: "play-upgraded" }, body);
  assert.equal(parsed.error, undefined);
  const compiled = compileUiBlock(parsed.uiSource);
  assert.equal(compiled.check.ok, true, JSON.stringify(compiled.check.diagnostics));

  const badColor = parsePlayCompose(
    { id: "bad-dyn-color" },
    `caption: bad\n---\n{@body const [ok, setOk] = DIL.useState(true);}\n<card backgroundColor={ok ? "url(https://evil.test)" : "red"}>x</card>`,
  );
  const badCompiled = compileUiBlock(badColor.uiSource);
  assert.equal(badCompiled.check.ok, false);
  assert.ok(badCompiled.check.diagnostics.some((d) => d.code === "ui-prop"));
});

test("compileUiBlock pre-renders static Content/rich/Scene HTML so browser runtime stays compiler-free", () => {
  const play = parsePlayCompose(
    { id: "prerender-html" },
    `caption: pre-render\n---\n{@body const [n, setN] = DIL.useState(1);}\n<html><p>Hello <strong>world</strong></p></html>\n<slider label="n" bind="n" min={1} max={3}/>`,
  );
  const compiled = compileUiBlock(play.uiSource);
  assert.equal(compiled.check.ok, true);
  const findContent = (node) => {
    if (!node || typeof node !== "object") return null;
    if (node.t === "el" && node.n === "Content") return node;
    for (const child of node.c ?? []) {
      const hit = findContent(child);
      if (hit) return hit;
    }
    return null;
  };
  const contentNode = findContent(compiled.payload?.root);
  assert.ok(contentNode, "compiled payload should keep Content node");
  assert.equal(contentNode.p?.html?.k, "lit");
  assert.match(String(contentNode.p?.html?.v ?? ""), /<strong>world<\/strong>/u);

  const runtimeSrc = fs.readFileSync(path.join(engineRoot, "ui/react/runtime.tsx"), "utf8");
  assert.doesNotMatch(runtimeSrc, /from\s+["']\.\.\/garden\/article-content\.mjs["']/u);
  assert.doesNotMatch(runtimeSrc, /from\s+["']\.\.\/compose\/index\.mjs["']/u);
});

test("installManagedSkills ships gpt-picture-to-garden for both zh and en locales", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "garden-skills-3-"));
  try {
    for (const lang of ["zh", "en"]) {
      const siteRoot = path.join(root, lang);
      const res = installManagedSkills({ engineRoot, siteRoot, lang, log: () => {} });
      assert.deepEqual(res.names, ["garden-compose", "garden-post-review", "gpt-picture-to-garden"]);
      const skillFile = path.join(siteRoot, ".agents/skills/gpt-picture-to-garden/SKILL.md");
      assert.equal(fs.existsSync(skillFile), true);
      const text = fs.readFileSync(skillFile, "utf8");
      assert.match(text, /preset="editorial"/u);
      if (lang === "en") assert.doesNotMatch(text, /[\u3400-\u9fff]/u);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
