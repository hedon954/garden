import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { contentHash, syncShippedFile } from "../scripts/shipped-files.mjs";

test("an old shipped copy is replaced, and a real edit conflicts every time", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garden-shipped-"));
  const target = path.join(dir, "Makefile");
  const v1 = Buffer.from("v1");
  try {
    const created = syncShippedFile({ target, bytes: v1 });
    assert.equal(fs.readFileSync(target, "utf8"), "v1");
    assert.equal(created.wrote, true);
    assert.equal(created.overwritten, false);
    const same = syncShippedFile({ target, bytes: v1 });
    assert.equal(same.conflict, false);
    const replaced = syncShippedFile({
      target,
      bytes: Buffer.from("v2"),
      priorHashes: new Set([contentHash(v1)]),
    });
    assert.equal(replaced.overwritten, true);
    assert.equal(fs.readFileSync(target, "utf8"), "v2");
    fs.writeFileSync(target, "mine");
    const kept = syncShippedFile({
      target,
      bytes: Buffer.from("v2"),
      priorHashes: new Set([contentHash(v1)]),
    });
    assert.equal(kept.conflict, true);
    assert.equal(fs.readFileSync(target, "utf8"), "mine");
    const again = syncShippedFile({ target, bytes: Buffer.from("v3"), priorHashes: new Set([contentHash(v1)]) });
    assert.equal(again.conflict, true);
    assert.equal(fs.readFileSync(target, "utf8"), "mine");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
