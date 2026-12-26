import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { noResultsText } from "../ui/garden/search-preview.mjs";
import { resolveDark, themeSwitchProps } from "../ui/garden/theme.mjs";

const header = fs.readFileSync(new URL("../app/components/SiteHeader.tsx", import.meta.url), "utf8");

test("the mobile menu ends with a dark mode switch that shares the desktop toggle", () => {
  assert.match(header, /<button className="sh-menu-theme" \{\.\.\.themeSwitchProps\(dark, toggleTheme\)\}>\s*<span>\{t\.darkMode\}<\/span>/);
  assert.match(header, /className="sh-icon sh-theme" type="button" onClick=\{toggleTheme\}/);
  assert.equal(header.match(/const toggleTheme = /g)?.length, 1, "one implementation");
  assert.match(header, /system\.addEventListener\("change", apply\)/);
  assert.match(header, /const useDark = resolveDark\(stored, system\.matches\);/);
  assert.ok(header.indexOf('className="sh-menu-theme"') > header.indexOf("{nav.map((item) => ("));
});

test("a search with no results shows one line naming the query, escaped", () => {
  assert.equal(noResultsText("阅读"), "没有找到和「阅读」相关的文章");
  assert.equal(noResultsText("  阅读  "), "没有找到和「阅读」相关的文章");
  const html = renderToStaticMarkup(createElement("p", { className: "empty-state" }, noResultsText('<img src=x onerror="alert(1)">')));
  assert.equal(html, '<p class="empty-state">没有找到和「&lt;img src=x onerror=&quot;alert(1)&quot;&gt;」相关的文章</p>');
  assert.match(header, /\{query && engine && resultTotal === 0 \? null : \(/);
  assert.match(header, /\{engine \? t\.noResults\(query\.trim\(\)\) :/);
  assert.doesNotMatch(header, /dangerouslySetInnerHTML=\{\{ __html: [^}]*query/);
});

test("the menu theme row is a keyboard-operable switch that stays in sync", () => {
  const toggle = () => {};
  const render = (dark) => renderToStaticMarkup(createElement("button", { className: "sh-menu-theme", ...themeSwitchProps(dark, toggle) }, createElement("span", null, "深色模式"), createElement("span", { className: "sh-switch", "aria-hidden": "true" })));
  assert.equal(render(false), '<button class="sh-menu-theme" type="button" role="switch" aria-checked="false"><span>深色模式</span><span class="sh-switch" aria-hidden="true"></span></button>');
  assert.match(render(true), /role="switch" aria-checked="true"/);
  assert.equal(themeSwitchProps(true, toggle).onClick, toggle);
  const row = header.slice(header.indexOf('className="sh-menu-theme"'), header.indexOf("</button>", header.indexOf('className="sh-menu-theme"')));
  assert.doesNotMatch(row, /onKey(Down|Up|Press)|tabIndex|disabled/);
  assert.match(header, /aria-label=\{dark \? t\.toLight : t\.toDark\}/);
  assert.equal(header.match(/onClick=\{toggleTheme\}/g)?.length, 1, "desktop button");
  assert.equal(header.match(/themeSwitchProps\(dark, toggleTheme\)/g)?.length, 1, "menu row");
  assert.equal(resolveDark("dark", false), true);
  assert.equal(resolveDark("light", true), false);
  assert.equal(resolveDark(null, true), true);
  assert.equal(resolveDark(null, false), false);
});
