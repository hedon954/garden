import assert from "node:assert/strict";
import test from "node:test";
import { dilToUiSource, looksLikeDilPlay, looksLikePlayCompose, parsePlayCompose } from "../ui/compose/dil.mjs";
import { compileUiBlock } from "../ui/core/compile.mjs";
import { renderStatic } from "../ui/core/static.mjs";

test("detects DIL without stealing static scenes", () => {
  assert.equal(looksLikeDilPlay("{@body const [n, setN] = DIL.useState(1)}\n<slider value={n} onChange={setN} />"), true);
  assert.equal(looksLikeDilPlay("<box><text>Static</text></box>"), false);
});

test("lowers slider + body + expr", () => {
  const body = `caption: pot
---
{@body const [diameter, setDiameter] = DIL.useState(12)}
{@body const water = Math.round(diameter * diameter * 0.35 + 20)}
<slider min={8} max={24} value={diameter} onChange={setDiameter} label="盆口直径" unit="cm" />
<stat label="这一次" value={water} unit="ml" />
`;
  const block = parsePlayCompose({ id: "pot-water" }, body);
  assert.equal(block.mode, "play");
  assert.equal(block.dil, true);
  assert.match(block.uiSource, /<State diameter=\{12\}/);
  assert.match(block.uiSource, /bind="diameter"/);
  const { check } = compileUiBlock(block.uiSource);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
});

test("lowers if/each and pie slices", () => {
  const ifEach = parsePlayCompose(
    { id: "flow" },
    `caption: x\n---\n{@body const items = [1,2,3]}\n{#each items as item, i}\n第 {i + 1} 项：{item}\n{/each}\n{#if items.length > 2}\nok\n{:else}\nempty\n{/if}`,
  );
  const { check: c1 } = compileUiBlock(ifEach.uiSource);
  assert.equal(c1.ok, true, JSON.stringify(c1.diagnostics));

  const pie = dilToUiSource({
    id: "pie",
    props: { caption: "t" },
    body: `<pie title="t" slices={[{label:"a", value:1}, {label:"b", value:2}]} />`,
  });
  assert.match(pie.source, /<Slice label=\{"a"\} value=\{1\}/);
  const { check: c2 } = compileUiBlock(pie.source);
  assert.equal(c2.ok, true, JSON.stringify(c2.diagnostics));
});

test("lowers button onClick setName(expr)", () => {
  const block = parsePlayCompose(
    { id: "btn" },
    `caption: x\n---\n{@body const [n, setN] = DIL.useState(3)}\n<button onClick={setN(1)}>清为 1</button>`,
  );
  assert.match(block.uiSource, /set=\{\{\s*n:\s*1\s*\}\}/);
  const { check } = compileUiBlock(block.uiSource);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
});

test("intent YAML may mention {@body} without breaking the tree", () => {
  const body = `caption: pot
intent: |
  验收 slider 与 {@body} 派生值。
---
{@body const [diameter, setDiameter] = DIL.useState(12)}
{@body const water = Math.round(diameter * diameter * 0.35 + 20)}
<slider min={8} max={24} value={diameter} onChange={setDiameter} label="盆口直径" unit="cm" />
<stat label="这一次" value={water} unit="ml" />
`;
  const block = parsePlayCompose({ id: "pot-water" }, body);
  assert.equal(block.error, undefined, JSON.stringify(block.error));
  assert.equal(block.dil, true);
  assert.match(block.uiSource, /bind="diameter"/);
  const { check } = compileUiBlock(block.uiSource);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
});

test("if/each plain text lowers to a painted Caption leaf", () => {
  const block = parsePlayCompose(
    { id: "flow" },
    `caption: x
---
{@body const items = ["香草", "多肉"]}
{@body const seats = 8}
{#each items as name, i}
第 {i + 1} 项：{name}
{/each}
{#if seats >= 5}
批量折扣档：{seats} 席
{:else}
标准档：{seats} 席
{/if}
`,
  );
  assert.match(block.uiSource, /<Each[\s\S]*<Caption>第 \{i \+ 1\} 项：\{name\}<\/Caption>/);
  assert.match(block.uiSource, /<If test=\{seats >= 5\}>[\s\S]*<Caption>批量折扣档：\{seats\} 席<\/Caption>/);
  const { check } = compileUiBlock(block.uiSource);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
});


test("explicit Play headers select display-only scenes without dummy state", () => {
  const body = 'caption: Plain card\n---\n<card title="A title"><caption>Real body</caption></card>';
  assert.equal(looksLikePlayCompose(body), true);
  const block = parsePlayCompose({ id: "plain-card" }, body);
  const { check } = compileUiBlock(block.uiSource);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
  assert.match(block.uiSource, /<Card title="A title">/);
  assert.equal(looksLikePlayCompose('<box><text>No header</text></box>'), false);
});

test("DIL lowering preserves literal code braces, markup and Math text", () => {
  const code = 'for lo <= hi {\n\tif a[mid] < x {\n\t\tlo = mid + 1\n\t}\n}\n<button>Math.round(2)</button>';
  const lowered = dilToUiSource({ id: "literal-code", props: {caption:"Code retains exact content"}, body: `<code lang="go" code={${JSON.stringify(code)}} />` });
  assert.equal(lowered.ok, true);
  assert.ok(lowered.source.includes(`code={${JSON.stringify(code)}}`), lowered.source);
  const { check } = compileUiBlock(lowered.source);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
  const template = '`if (ok) {\n  <slider>Math.min</slider>\n} ${Math.round(2.2)}`';
  const dynamic = dilToUiSource({ id: "template-code", props: {caption:"Templates retain content"}, body: `<code lang="html" code={${template}} />` });
  assert.ok(dynamic.source.includes(template.replace('Math.round(2.2)', 'round(2.2)')), dynamic.source);
  assert.equal(compileUiBlock(dynamic.source).check.ok, true);
});

test("multi-branch {#if}/{:else if}/{:else} renders strictly one branch", () => {
  const make = (x) => {
    const block = parsePlayCompose(
      { id: "branch" },
      `caption: tier\n---\n{@body const x = ${x}}\n{#if x < 10}\nLOW\n{:else if x < 20}\nMID\n{:else}\nHIGH\n{/if}`,
    );
    const { check, payload } = compileUiBlock(block.uiSource);
    assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
    return renderStatic(payload, "html");
  };
  const low = make(5);
  assert.match(low, /LOW/); assert.doesNotMatch(low, /MID|HIGH/);
  const mid = make(15);
  assert.match(mid, /MID/); assert.doesNotMatch(mid, /LOW|HIGH/);
  const high = make(25);
  assert.match(high, /HIGH/); assert.doesNotMatch(high, /LOW|MID/);
});

test("single {@body} block parses multiple useState and derived const declarations with parenthesized expressions", () => {
  const block = parsePlayCompose(
    { id: "multi-body" },
    [
      "caption: multi-stmt",
      "---",
      "{@body",
      "  const [left, setLeft] = DIL.useState(1);",
      "  const doubled = (left + 1) * 2;",
      "  const label = left === 0 ? 'zero' : (left === 1 ? 'one' : 'many');",
      "}",
      `<slider label="L" value={left} onChange={setLeft} min={0} max={3} />`,
      `<stat label="val" value={doubled} hint={label} />`,
    ].join("\n"),
  );
  assert.ok(block.uiSource, "should lower multi-statement {@body}");
  const { check, payload } = compileUiBlock(block.uiSource);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
  const html = renderStatic(payload, "html");
  assert.match(html, /4/);
  assert.match(html, /one/);
});
