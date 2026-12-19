import { describe, it, expect } from "vitest";
import { scheduleMiss, answerReview, dueReviews, DAY_MS } from "./review";
import { reducers } from "./store";
import { emptyProgress } from "./types";

const days = [1, 3, 7];
const t0 = 0;

describe("spaced review (1, 3, 7 days)", () => {
  it("a missed lesson question is due after 1 day", () => {
    const patch = reducers.answerQuestion(emptyProgress(), "q", false, "lesson", days, t0);
    expect(patch.review!.q).toMatchObject({ stage: 0, due: t0 + DAY_MS });
    expect(dueReviews(patch.review!, t0 + DAY_MS - 1)).toEqual([]);
    expect(dueReviews(patch.review!, t0 + DAY_MS)).toEqual(["q"]);
  });

  it("a correct lesson answer does not enter the queue", () => {
    const patch = reducers.answerQuestion(emptyProgress(), "q", true, "lesson", days, t0);
    expect(patch.review).toEqual({});
  });

  it("correct reviews move it to day 3, then day 7, then out of the queue", () => {
    let r = scheduleMiss({}, "q", t0, days);
    r = answerReview(r, "q", true, t0 + 1 * DAY_MS, days);
    expect(r.q).toMatchObject({ stage: 1, due: t0 + 3 * DAY_MS });
    r = answerReview(r, "q", true, t0 + 3 * DAY_MS, days);
    expect(r.q).toMatchObject({ stage: 2, due: t0 + 7 * DAY_MS });
    r = answerReview(r, "q", true, t0 + 7 * DAY_MS, days);
    expect(r.q).toBeUndefined();
  });

  it("a wrong review restarts at day 1", () => {
    let r = scheduleMiss({}, "q", t0, days);
    r = answerReview(r, "q", true, t0 + DAY_MS, days);
    r = answerReview(r, "q", false, t0 + 3 * DAY_MS, days);
    expect(r.q).toMatchObject({ stage: 0, due: t0 + 4 * DAY_MS });
  });

  it("due items are sorted oldest first", () => {
    let r = scheduleMiss({}, "b", 10, days);
    r = scheduleMiss(r, "a", 5, days);
    expect(dueReviews(r, 10 * DAY_MS)).toEqual(["a", "b"]);
  });
});
