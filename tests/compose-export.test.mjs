import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_EXPORT_NAME, exportName } from "../ui/garden/compose-export.mjs";

test("exportName uses the title and falls back when it is empty", () => {
  assert.equal(exportName("滑动窗口"), "滑动窗口.png");
  assert.equal(exportName("  a / b:*c  "), "a bc.png");
  assert.equal(exportName(""), DEFAULT_EXPORT_NAME);
  assert.equal(exportName("   "), DEFAULT_EXPORT_NAME);
  assert.equal(exportName(null), DEFAULT_EXPORT_NAME);
});
