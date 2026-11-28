import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { syncShippedFile } from "../scripts/shipped-files.mjs";

test("a missing shipped file is created, an untouched file is replaced, and an edit is kept", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "garden-shipped-"));
  const target = path.join(dir, "Makefile");
  try {
    const created = syncShippedFile({ target, bytes: Buffer.from("v1") });
    assert.equal(fs.readFileSync(target, "utf8"), "v1");
    assert.equal(created.wrote, true);
    fs.writeFileSync(target, "v1");
    const replaced = syncShippedFile({ target, bytes: Buffer.from("v2"), previousHash: created.hash });
    assert.equal(fs.readFileSync(target, "utf8"), "v2");
    assert.equal(replaced.wrote, true);
    fs.writeFileSync(target, "mine");
    const kept = syncShippedFile({ target, bytes: Buffer.from("v3"), previousHash: replaced.hash });
    assert.equal(kept.conflict, true);
    assert.equal(fs.readFileSync(target, "utf8"), "mine");
    const quiet = syncShippedFile({ target, bytes: Buffer.from("v3"), previousHash: kept.hash });
    assert.equal(quiet.conflict, false);
    assert.equal(fs.readFileSync(target, "utf8"), "mine");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
