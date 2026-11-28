import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { syncShippedFile } from "../scripts/shipped-files.mjs";

test("a missing shipped file is created, and a different file conflicts every time", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garden-shipped-"));
  const target = path.join(dir, "Makefile");
  try {
    const created = syncShippedFile({ target, bytes: Buffer.from("v1") });
    assert.equal(fs.readFileSync(target, "utf8"), "v1");
    assert.equal(created.wrote, true);
    const same = syncShippedFile({ target, bytes: Buffer.from("v1") });
    assert.equal(same.conflict, false);
    fs.writeFileSync(target, "mine");
    const kept = syncShippedFile({ target, bytes: Buffer.from("v2") });
    assert.equal(kept.conflict, true);
    assert.equal(fs.readFileSync(target, "utf8"), "mine");
    const again = syncShippedFile({ target, bytes: Buffer.from("v2") });
    assert.equal(again.conflict, true);
    assert.equal(fs.readFileSync(target, "utf8"), "mine");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
