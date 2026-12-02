import assert from "node:assert/strict";
import test from "node:test";
import { ENGAGED_SECONDS_CAP, engagedSeconds } from "../ui/garden/engaged-time.mjs";

test("engagedSeconds adds a whole second and keeps the remainder while visible", () => {
  assert.deepEqual(
    engagedSeconds({ visible: true, elapsedMs: 1500, remainderMs: 0, total: 0 }),
    { added: 1, remainderMs: 500, total: 1 },
  );
});

test("engagedSeconds does not advance while the page is hidden", () => {
  assert.deepEqual(
    engagedSeconds({ visible: false, elapsedMs: 1500, remainderMs: 400, total: 9 }),
    { added: 0, remainderMs: 400, total: 9 },
  );
});

test("engagedSeconds stops at the visit cap", () => {
  assert.equal(ENGAGED_SECONDS_CAP, 1800);
  assert.deepEqual(
    engagedSeconds({ visible: true, elapsedMs: 5000, remainderMs: 0, total: 1798, cap: 1800 }),
    { added: 2, remainderMs: 0, total: 1800 },
  );
  assert.deepEqual(
    engagedSeconds({ visible: true, elapsedMs: 1500, remainderMs: 0, total: 1800, cap: 1800 }),
    { added: 0, remainderMs: 0, total: 1800 },
  );
});
