import assert from "node:assert/strict";
import test from "node:test";
import { enginePublishPlan, parseEngineSpec } from "../scripts/update-engine.mjs";

test("engine upgrade accepts latest or a published version", () => {
  assert.deepEqual(parseEngineSpec(""), { kind: "latest" });
  assert.deepEqual(parseEngineSpec("  latest "), { kind: "latest" });
  assert.deepEqual(parseEngineSpec("^0.15.2"), { kind: "version", version: "0.15.2" });
  assert.throws(() => parseEngineSpec("file:../garden"), (error) => error.message === "bad-spec");
});

test("engine publish commits only package files and managed skills", () => {
  assert.equal(enginePublishPlan([]).action, "empty");
  assert.deepEqual(
    enginePublishPlan(["package.json", "package-lock.json", ".agents/skills/garden-compose/SKILL.md"]).action,
    "publish",
  );
  assert.equal(enginePublishPlan(["package.json", "scripts/update-engine.mjs", "scripts/compress-cover.mjs"]).action, "publish");
  const mixed = enginePublishPlan(["package.json", "content/posts/note.md", "scripts/local-tool.mjs"]);
  assert.equal(mixed.action, "skip");
  assert.deepEqual(mixed.extra, ["content/posts/note.md", "scripts/local-tool.mjs"]);
  assert.deepEqual(mixed.engine, ["package.json"]);
});
