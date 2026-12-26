import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { imageSize } from "image-size";
import { cleanSvg, resolveBrand } from "../scripts/brand.mjs";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("default logo: the leaf h, cropped to 6 2 18 27 and drawn in the text colour", () => {
  const brand = resolveBrand(os.tmpdir(), {});
  assert.match(brand.logo, /^<svg [^>]*viewBox="6 2 18 27"/u);
  assert.match(brand.logo, /stroke="currentColor"/u);
  assert.match(brand.logo, /aria-hidden="true"/u);
  assert.doesNotMatch(brand.logo, /\swidth=|\sheight=/u);
  assert.equal(brand.favicon, "/favicon.svg");
  assert.equal(brand.appleTouchIcon, "/apple-touch-icon.png");
});

test("logo and icons come from brand in site.config.yaml", () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), "garden-brand-"));
  try {
    fs.mkdirSync(path.join(site, "brand"));
    fs.writeFileSync(path.join(site, "brand", "logo.svg"), '<?xml version="1.0"?>\n<svg width="64" height="64" viewBox="0 0 64 64" onload="alert(1)"><script>alert(1)</script><circle cx="32" cy="32" r="30" fill="currentColor"/></svg>');
    const custom = resolveBrand(site, { brand: { logo: "brand/logo.svg", favicon: "/icon.png", appleTouchIcon: "touch.png" } }, "/blog");
    assert.equal(custom.logo, '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="30" fill="currentColor"/></svg>');
    assert.equal(custom.favicon, "/blog/icon.png");
    assert.equal(custom.appleTouchIcon, "/blog/touch.png");
    assert.equal(resolveBrand(site, { brand: { logo: false, appleTouchIcon: false } }).logo, "");
    assert.equal(resolveBrand(site, { brand: { appleTouchIcon: false } }).appleTouchIcon, "");
    const warnings = [];
    const missing = resolveBrand(site, { brand: { logo: "../outside.svg" } }, "", (line) => warnings.push(line));
    assert.match(missing.logo, /viewBox="6 2 18 27"/u, "a missing or outside file falls back to the default");
    assert.equal(warnings.length, 1);
  } finally {
    fs.rmSync(site, { recursive: true, force: true });
  }
});

test("cleanSvg drops scripts, handlers and external references", () => {
  const out = cleanSvg('<svg viewBox="0 0 1 1"><a href="javascript:alert(1)"><path onclick="x()" d="M0 0"/></a><use href="#a"/><foreignObject><div>x</div></foreignObject></svg>');
  assert.doesNotMatch(out, /javascript|onclick|foreignObject/u);
  assert.match(out, /<use href="#a"\/>/u);
  assert.equal(cleanSvg("<p>not svg</p>"), "");
});

test("favicon: ships SVG and 180x180 apple-touch-icon PNG", () => {
  const svg = read("public/favicon.svg");
  assert.match(svg, /@media \(prefers-color-scheme: dark\)/u);
  const png = fs.readFileSync(new URL("../public/apple-touch-icon.png", import.meta.url));
  assert.deepEqual([imageSize(png).width, imageSize(png).height, imageSize(png).type], [180, 180, "png"]);
  const pkg = JSON.parse(read("package.json"));
  assert.ok(pkg.files.includes("public/apple-touch-icon.png"));
  assert.match(read("bin/garden.mjs"), /\["favicon\.svg", "apple-touch-icon\.png", "og\.png"\]/u);
});

test("the archive jumps to a #year link again after its list replaces the static fallback", () => {
  const archive = read("app/components/BlogArchive.tsx");
  assert.match(archive, /useEffect\(\(\) => \{[\s\S]*?window\.location\.hash[\s\S]*?scrollIntoView\(\{ block: "start" \}\)[\s\S]*?\}, \[\]\);/u);
});
