import assert from "node:assert/strict";
import test from "node:test";
import { readingMinutes, readingProgress } from "../ui/garden/reading-progress.mjs";

test("readingProgress is 0 before the content reaches the reading start", () => {
  assert.equal(
    readingProgress({ contentTop: 500, contentHeight: 2000, viewportHeight: 800, scrollY: 0, readingStart: 80 }),
    0,
  );
});

test("readingProgress is 100 once the content bottom reaches the reading start", () => {
  assert.equal(
    readingProgress({ contentTop: 200, contentHeight: 1000, viewportHeight: 800, scrollY: 1120, readingStart: 80 }),
    100,
  );
});

test("readingProgress is 50 halfway through the content travel", () => {
  assert.equal(
    readingProgress({ contentTop: 200, contentHeight: 1000, viewportHeight: 800, scrollY: 620, readingStart: 80 }),
    50,
  );
});

test("readingProgress is 100 when the content fits in the viewport", () => {
  assert.equal(
    readingProgress({ contentTop: 400, contentHeight: 500, viewportHeight: 800, scrollY: 0, readingStart: 80 }),
    100,
  );
});

test("readingProgress clamps past either end", () => {
  assert.equal(
    readingProgress({ contentTop: 200, contentHeight: 1000, viewportHeight: 800, scrollY: -40, readingStart: 80 }),
    0,
  );
  assert.equal(
    readingProgress({ contentTop: 200, contentHeight: 1000, viewportHeight: 800, scrollY: 4000, readingStart: 80 }),
    100,
  );
});

test("readingMinutes is at least one and steps at 400 words", () => {
  assert.equal(readingMinutes(0), 1);
  assert.equal(readingMinutes(400), 1);
  assert.equal(readingMinutes(401), 2);
});
