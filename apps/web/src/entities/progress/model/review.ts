import type { ReviewItem } from "./types";

export const DAY_MS = 24 * 60 * 60 * 1000;

/** A missed question enters the queue, due after the first interval (e.g. 1 day). Re-missing resets it. */
export function scheduleMiss(review: Record<string, ReviewItem>, qid: string, now: number, days: number[]): Record<string, ReviewItem> {
  if (!days.length) return review;
  const prev = review[qid];
  return { ...review, [qid]: { stage: 0, due: now + days[0] * DAY_MS, added: prev?.added ?? now } };
}

/**
 * Answer during review. Correct -> next interval (1 -> 3 -> 7 days), after the last one the item leaves the queue.
 * Wrong -> back to the first interval.
 */
export function answerReview(review: Record<string, ReviewItem>, qid: string, correct: boolean, now: number, days: number[]): Record<string, ReviewItem> {
  const item = review[qid];
  if (!item) return review;
  if (!correct) return scheduleMiss(review, qid, now, days);
  const next = item.stage + 1;
  if (next >= days.length) {
    const rest = { ...review };
    delete rest[qid];
    return rest;
  }
  return { ...review, [qid]: { ...item, stage: next, due: now + (days[next] - days[item.stage]) * DAY_MS } };
}

export function dueReviews(review: Record<string, ReviewItem>, now: number): string[] {
  return Object.entries(review)
    .filter(([, r]) => r.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id);
}
