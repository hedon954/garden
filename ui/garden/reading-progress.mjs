/** Words per minute used for the contents estimate. */
export const WORDS_PER_MINUTE = 400;

/** The reading line is the top of the window's lower third. */
export const READING_LINE = 2 / 3;

/**
 * How much of `.e-content` has passed the lower-third line.
 * 0 while the block is still below that line; 100 once its bottom edge reaches
 * the line, which is when the last line has left the lower third.
 */
export function readingProgress({
  contentTop,
  contentHeight,
  viewportHeight,
  scrollY,
}) {
  const height = Math.max(0, Number(contentHeight) || 0);
  if (height <= 0) return 0;
  const view = Math.max(0, Number(viewportHeight) || 0);
  const line = Number(scrollY) + view * READING_LINE;
  const seen = line - Number(contentTop);
  const ratio = seen / height;
  if (!Number.isFinite(ratio)) return 0;
  return Math.round(Math.min(100, Math.max(0, ratio * 100)));
}

/** Whole minutes, at least 1, from an already computed word count. */
export function readingMinutes(wordCount) {
  const words = Math.max(0, Number(wordCount) || 0);
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
