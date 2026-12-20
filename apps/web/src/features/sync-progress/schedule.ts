/** When to save: after `QUIET_MS` without changes, but never later than `MAX_WAIT_MS` after the first one. */
export const QUIET_MS = 5_000;
export const MAX_WAIT_MS = 60_000;

export function saveDelay(firstChange: number, now: number): number {
  return Math.max(0, Math.min(QUIET_MS, firstChange + MAX_WAIT_MS - now));
}
