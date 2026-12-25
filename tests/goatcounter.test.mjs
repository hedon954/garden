import assert from "node:assert/strict";
import test from "node:test";
import {
  goatcounterCountText,
  goatcounterCountUrl,
  goatcounterCounterJsonUrl,
  goatcounterEndpoint,
  goatcounterPath,
} from "../ui/garden/goatcounter.mjs";

test("goatcounterEndpoint keeps an http(s) origin and drops invalid values", () => {
  assert.equal(goatcounterEndpoint("https://hedon.goatcounter.com/"), "https://hedon.goatcounter.com");
  assert.equal(goatcounterEndpoint(" https://stats.example.com/count "), "https://stats.example.com");
  assert.equal(goatcounterEndpoint(""), "");
  assert.equal(goatcounterEndpoint("javascript:alert(1)"), "");
  assert.equal(goatcounterEndpoint("not a url"), "");
});

test("counter JSON URL keeps the path leading slash required by GoatCounter", () => {
  assert.equal(goatcounterCountUrl("https://hedon.goatcounter.com"), "https://hedon.goatcounter.com/count");
  assert.equal(
    goatcounterCounterJsonUrl("https://hedon.goatcounter.com", "/blog/ai-agent/memory"),
    "https://hedon.goatcounter.com/counter//blog/ai-agent/memory.json",
  );
  assert.equal(goatcounterCounterJsonUrl("https://hedon.goatcounter.com", "/"), "https://hedon.goatcounter.com/counter//.json");
});

test("canonical article URLs collapse column pages onto the blog path", () => {
  assert.equal(
    goatcounterPath("https://hedon.top/blog/ai-agent/memory", "/columns/memory/ai-agent/memory"),
    "/blog/ai-agent/memory",
  );
  assert.equal(goatcounterPath("", "/blog/hello"), "/blog/hello");
  assert.equal(goatcounterCountText({ count: "1,234", count_unique: "1,234" }), "1,234");
  assert.equal(goatcounterCountText({ count: 12 }), "");
});
