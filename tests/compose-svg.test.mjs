import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCompose, renderCompose, composeText } from "../ui/compose/index.mjs";
import { dilToUiSource, looksLikeDilPlay } from "../ui/compose/dil.mjs";
import { renderSvgContent, SvgContentError } from "../ui/garden/svg-content.mjs";
import { compileUiBlock, renderStatic } from "../ui/core/index.mjs";

test("static compose parses, renders, scopes local ids, and extracts text from <svg> islands", () => {
  const source = `
<figure frame="none">
  <svg viewBox="0 0 240 120" role="img" aria-label="Layered flow">
    <title>Defense layers</title>
    <defs>
      <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 Z" fill="#c8653c"/>
      </marker>
      <linearGradient id="plate" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#eceae4"/>
        <stop offset="100%" stop-color="#f7f5f0"/>
      </linearGradient>
    </defs>
    <polygon points="20,40 160,20 200,50 60,70" fill="url(#plate)" stroke="#c7c3b8"/>
    <line x1="110" y1="8" x2="110" y2="108" stroke="#c8653c" stroke-dasharray="4 3" marker-end="url(#arrow)"/>
    <text x="12" y="100" font-size="12">fast <tspan font-weight="600">rollback</tspan></text>
  </svg>
</figure>
`;
  assert.equal(looksLikeDilPlay(source), false);

  const parsed = parseCompose(source);
  assert.equal(parsed.ok, true);

  const htmlA = renderCompose(parsed.doc, { scope: "block-a" });
  const htmlB = renderCompose(parsed.doc, { scope: "block-b" });
  assert.match(htmlA, /class="g-compose-svg"/);
  assert.match(htmlA, /id="block-a-s1-arrow"/);
  assert.match(htmlA, /marker-end="url\(#block-a-s1-arrow\)"/);
  assert.match(htmlA, /id="block-a-s1-plate"/);
  assert.match(htmlA, /fill="url\(#block-a-s1-plate\)"/);
  assert.match(htmlB, /id="block-b-s1-arrow"/);
  assert.doesNotMatch(htmlB, /block-a-s1-arrow/);

  const text = composeText(parsed.doc);
  assert.match(text, /Defense layers/);
  assert.match(text, /fast rollback/);
});

test("multiple <svg> islands in one compose block get distinct id scopes", () => {
  const source = `
<row gap={2}>
  <card><svg viewBox="0 0 40 40"><defs><clipPath id="c"><rect x="0" y="0" width="20" height="20"/></clipPath></defs><circle cx="20" cy="20" r="10" clip-path="url(#c)"/></svg></card>
  <card><svg viewBox="0 0 40 40"><defs><clipPath id="c"><rect x="0" y="0" width="20" height="20"/></clipPath></defs><circle cx="20" cy="20" r="10" clip-path="url(#c)"/></svg></card>
</row>
`;
  const parsed = parseCompose(source);
  assert.equal(parsed.ok, true);
  const html = renderCompose(parsed.doc, { scope: "multi" });
  assert.match(html, /id="multi-s1-c"/);
  assert.match(html, /clip-path="url\(#multi-s1-c\)"/);
  assert.match(html, /id="multi-s2-c"/);
  assert.match(html, /clip-path="url\(#multi-s2-c\)"/);
});

test("<svg> enforces positive viewBox and rejects unsafe tags, attributes, and external URLs", () => {
  const invalidCases = [
    `<svg><rect x="0" y="0" width="10" height="10"/></svg>`,
    `<svg viewBox="0 0 0 100"><rect x="0" y="0" width="10" height="10"/></svg>`,
    `<svg viewBox="0 0 100 100"><script>alert(1)</script></svg>`,
    `<svg viewBox="0 0 100 100"><foreignObject width="10" height="10"><div>x</div></foreignObject></svg>`,
    `<svg viewBox="0 0 100 100"><image href="https://example.com/a.png"/></svg>`,
    `<svg viewBox="0 0 100 100"><style>rect{fill:red}</style></svg>`,
    `<svg viewBox="0 0 100 100"><rect x="0" y="0" width="10" height="10" onclick="alert(1)"/></svg>`,
    `<svg viewBox="0 0 100 100"><rect x="0" y="0" width="10" height="10" fill="url(https://evil.test/x#a)"/></svg>`,
    `<svg viewBox="0 0 100 100"><use href="https://evil.test/x.svg#a"/></svg>`,
    `<svg viewBox="0 0 100 100"><svg viewBox="0 0 10 10"/></svg>`,
  ];
  for (const svg of invalidCases) {
    assert.throws(() => renderSvgContent(svg), SvgContentError, `should reject: ${svg}`);
    const parsed = parseCompose(svg);
    assert.equal(parsed.ok, false, `parseCompose should reject: ${svg}`);
    assert.equal(parsed.error?.code, "compose-svg");
  }
});

test("play compose lowers <svg> islands through the same validator", () => {
  const playBody = `
{@body const [n, setN] = DIL.useState(3)}

<stack>
  <slider value={n} onChange={setN} min={1} max={5} label="Layers" />
  <svg viewBox="0 0 100 40"><line x1="10" y1="20" x2="90" y2="20" stroke="currentColor"/></svg>
</stack>
`;
  assert.equal(looksLikeDilPlay(playBody), true);
  const lowered = dilToUiSource({ id: "play-svg", props: { caption: "Layers" }, body: playBody });
  assert.equal(lowered.ok, true);
  const { check } = compileUiBlock(lowered.source);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));

  const unsafePlay = `
{@body const [n, setN] = DIL.useState(3)}

<stack>
  <slider value={n} onChange={setN} min={1} max={5} label="Layers" />
  <svg viewBox="0 0 100 40"><script>alert(1)</script></svg>
</stack>
`;
  const unsafeLowered = dilToUiSource({ id: "play-svg-bad", props: { caption: "Bad" }, body: unsafePlay });
  assert.equal(unsafeLowered.ok, true);
  const { check: unsafeCheck } = compileUiBlock(unsafeLowered.source);
  assert.equal(unsafeCheck.ok, false);
  assert.equal(unsafeCheck.diagnostics.some((d) => d.code === "compose-svg"), true);
});

test("<svg> supports mask/symbol/textPath and normalizes harmless SVG 1.1 xlink:href & boilerplate", () => {
  const svg = `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 100" class="diagram">
    <defs>
      <symbol id="dot" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="currentColor"/></symbol>
      <mask id="m"><rect x="0" y="0" width="200" height="100" fill="white"/></mask>
      <path id="arc" d="M 20 80 Q 100 10 180 80"/>
    </defs>
    <use xlink:href="#dot" x="10" y="10" width="10" height="10"/>
    <rect x="0" y="0" width="200" height="100" mask="url(#m)" class="box"/>
    <text><textPath href="#arc" startOffset="50%" text-anchor="middle">curved label</textPath></text>
  </svg>`;
  const out = renderSvgContent(svg, { scope: "s1" });
  assert.match(out, /id="s1-dot"/);
  assert.match(out, /href="#s1-dot"/);
  assert.match(out, /mask="url\(#s1-m\)"/);
  assert.match(out, /href="#s1-arc"/);
  assert.doesNotMatch(out, /class=/);
  assert.doesNotMatch(out, /xlink:href/);

  assert.throws(
    () => renderSvgContent(`<svg viewBox="0 0 20 20"><use xlink:href="https://evil.test/x.svg#a"/></svg>`),
    SvgContentError,
  );
});

test("play compose supports reactive <svg> attribute and text interpolation with full sanitization", () => {
  const playBody = `
{@body const [left, setLeft] = DIL.useState(2)}
{@body const arr = [2, 1, 5, 1, 3, 2, 4, 1]}
{@body const winSum = arr[left] + arr[left + 1] + arr[left + 2]}
{@body const winX = 30 + left * 74}

<slider bind="left" label="左边界 L" min={0} max={5} step={1} />
<svg viewBox="0 0 650 120" role="img" aria-label="交互滑动窗口">
  <rect x={winX} y="24" width="222" height="60" rx="10" fill="color-mix(in srgb, #c85a32 12%, var(--paper))" stroke="#c85a32" />
  <path d="M {winX} 96 L {winX + 222} 96" stroke="#c85a32" />
  <text x={winX + 111} y="16" text-anchor="middle">sum = {winSum}</text>
</svg>
`;
  const lowered = dilToUiSource({ id: "reactive-svg", props: { caption: "Sliding window" }, body: playBody });
  assert.equal(lowered.ok, true);
  const { check, payload } = compileUiBlock(lowered.source);
  assert.equal(check.ok, true, JSON.stringify(check.diagnostics));
  assert.ok(payload);
  const html = renderStatic(payload, "html");
  assert.match(html, /x="178"/);
  assert.match(html, /M 178 96 L 400 96/);
  assert.match(html, /sum = 9/);
});
