import assert from "node:assert/strict";
import test from "node:test";
import { readingMinutes, readingProgress } from "../ui/garden/reading-progress.mjs";

test("readingProgress is 0 while the content is still below the lower third", () => {
  assert.equal(
    readingProgress({ contentTop: 700, contentHeight: 2000, viewportHeight: 900, scrollY: 0 }),
    0,
  );
});

test("readingProgress is 100 once the last line reaches the lower-third line", () => {
  assert.equal(
    readingProgress({ contentTop: 200, contentHeight: 1000, viewportHeight: 900, scrollY: 600 }),
    100,
  );
});

test("readingProgress stays under 100 while the last line is only in the lower third", () => {
  assert.equal(
    readingProgress({ contentTop: -200, contentHeight: 1000, viewportHeight: 900, scrollY: 0 }),
    80,
  );
});

test("readingProgress is 50 halfway through the content", () => {
  assert.equal(
    readingProgress({ contentTop: 0, contentHeight: 2000, viewportHeight: 900, scrollY: 400 }),
    50,
  );
});

test("readingProgress is 100 when a short article already sits above the lower third", () => {
  assert.equal(
    readingProgress({ contentTop: 100, contentHeight: 200, viewportHeight: 900, scrollY: 0 }),
    100,
  );
});

test("readingProgress clamps past either end", () => {
  assert.equal(
    readingProgress({ contentTop: 2000, contentHeight: 1000, viewportHeight: 800, scrollY: 0 }),
    0,
  );
  assert.equal(
    readingProgress({ contentTop: 200, contentHeight: 1000, viewportHeight: 800, scrollY: 4000 }),
    100,
  );
});

test("readingMinutes is at least one and steps at 400 words", () => {
  assert.equal(readingMinutes(0), 1);
  assert.equal(readingMinutes(400), 1);
  assert.equal(readingMinutes(401), 2);
});
