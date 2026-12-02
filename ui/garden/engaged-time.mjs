/** Cap for one page visit, in seconds. Hidden tabs do not count. */
export const ENGAGED_SECONDS_CAP = 1800;

/**
 * Fold elapsed milliseconds into whole engaged seconds.
 * Remainder under 1s is kept for the next tick. Hidden time does not
 * advance the remainder. The total never exceeds the cap.
 */
export function engagedSeconds({ visible, elapsedMs, remainderMs, total, cap = ENGAGED_SECONDS_CAP }) {
  const limit = Math.max(0, Number(cap) || 0);
  const current = Math.min(limit, Math.max(0, Number(total) || 0));
  const remainder = Math.max(0, Number(remainderMs) || 0);
  const elapsed = Math.max(0, Number(elapsedMs) || 0);
  if (!visible) return { added: 0, remainderMs: remainder, total: current };
  if (current >= limit) return { added: 0, remainderMs: 0, total: limit };
  const sum = remainder + elapsed;
  let added = Math.floor(sum / 1000);
  let nextRemainder = sum % 1000;
  if (current + added >= limit) {
    added = limit - current;
    nextRemainder = 0;
  }
  return { added, remainderMs: nextRemainder, total: current + added };
}
