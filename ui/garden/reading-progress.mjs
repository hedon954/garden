/** Words per minute used for the contents estimate. */
export const WORDS_PER_MINUTE = 400;

/**
 * How far the reader has moved through `.e-content`.
 * 0 while the content top is still below the reading start; 100 once the
 * content bottom has reached that line. Short articles that fit in the
 * viewport are 100.
 */
export function readingProgress({
  contentTop,
  contentHeight,
  viewportHeight,
  scrollY,
  readingStart,
}) {
  const height = Math.max(0, Number(contentHeight) || 0);
  const view = Math.max(0, Number(viewportHeight) || 0);
  if (height <= view) return 100;
  const start = Number(readingStart) || 0;
  const topInView = Number(contentTop) - Number(scrollY);
  const traveled = start - topInView;
  const ratio = traveled / height;
  if (!Number.isFinite(ratio)) return 0;
  return Math.round(Math.min(100, Math.max(0, ratio * 100)));
}

/** Whole minutes, at least 1, from an already computed word count. */
export function readingMinutes(wordCount) {
  const words = Math.max(0, Number(wordCount) || 0);
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
