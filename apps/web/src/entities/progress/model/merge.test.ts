import { describe, expect, it } from "vitest";
import { mergeProgress, parseProgress, reconcile } from "./merge";
import { reducers } from "./store";
import { emptyProgress, type ProgressData } from "./types";

const days = [1, 3, 7];
const apply = (p: ProgressData, patch: Partial<ProgressData>): ProgressData => ({ ...p, ...patch });
const task = (p: ProgressData, passed: boolean, now: number) => apply(p, reducers.recordTaskSubmit(p, "t", passed, now));
const answer = (p: ProgressData, ok: boolean, now: number, context: "lesson" | "review" = "lesson") =>
  apply(p, reducers.answerQuestion(p, "q", ok, context, days, now));
const draft = (p: ProgressData, code: string, now: number) => apply(p, reducers.saveDraft(p, "t", code, now));
const exam = (p: ProgressData, score: number, now: number) => apply(p, reducers.recordAssessment(p, "e", score, 0.8, 24, {}, now));

describe("mergeProgress", () => {
  it("is unchanged when both sides are the same", () => {
    const p = draft(exam(answer(task(emptyProgress(), true, 10), false, 20), 0.5, 30), "x", 40);
    expect(mergeProgress(p, p)).toEqual(p);
  });

  it("keeps a pass from either side", () => {
    const passed = task(emptyProgress(), true, 10);
    const failedLater = task(emptyProgress(), false, 20);
    expect(mergeProgress(failedLater, passed).tasks.t).toEqual({ passed: true, failedSubmits: 1, at: 20 });
  });

  it("joins assessment attempts and takes the lock of the latest one", () => {
    const merged = mergeProgress(exam(emptyProgress(), 0.9, 10), exam(emptyProgress(), 0.4, 20));
    expect(merged.assessments.e).toMatchObject({ best: 0.9, passed: true, lockedUntil: 20 + 24 * 3600_000 });
    expect(merged.assessments.e.attempts.map((a) => a.at)).toEqual([10, 20]);
  });

  it("does not bring back a review item that was cleared later", () => {
    const missed = answer(emptyProgress(), false, 10);
    let cleared = missed;
    for (const now of [20, 30, 40]) cleared = answer(cleared, true, now, "review");
    expect(cleared.review).toEqual({});
    expect(mergeProgress(missed, cleared).review).toEqual({});
    expect(mergeProgress(cleared, missed).review).toEqual({});
  });

  it("takes the draft edited last, whichever side it is on", () => {
    const older = draft(emptyProgress(), "old", 10);
    const newer = draft(emptyProgress(), "new", 20);
    expect(mergeProgress(older, newer).drafts.t).toBe("new");
    expect(mergeProgress(newer, older).drafts.t).toBe("new");
  });

  it("does not bring back a closed attempt", () => {
    const running = apply(emptyProgress(), reducers.saveAttempt(emptyProgress(), "a", {
      status: "running", seed: 1, deadline: 0, responses: {}, code: {}, rubric: {}, taskPoints: {}, taskResults: {},
    }, 10));
    const closed = apply(running, reducers.clearAttempt(running, "a", 20));
    expect(mergeProgress(running, closed).attempts).toEqual({});
  });

  it("drops entries older than a reset made on a synced device", () => {
    const old = draft(task(emptyProgress(), true, 10), "x", 10);
    const reset = reducers.reset({ ...old, ownerUid: "u" }, 50);
    const merged = mergeProgress(old, reset);
    expect([merged.tasks, merged.drafts, merged.resetAt]).toEqual([{}, {}, 50]);
  });

  it("does not let a reset without an account delete the cloud copy later", () => {
    const cloud = task(emptyProgress(), true, 10);
    const reset = reducers.reset(emptyProgress(), 50);
    expect(mergeProgress(reset, cloud).tasks.t.passed).toBe(true);
  });
});

describe("reconcile", () => {
  const mine = task(emptyProgress(), true, 10);

  it("adopts progress made before signing in", () => {
    expect(reconcile(mine, null, "u")).toMatchObject({ ownerUid: "u", tasks: { t: { passed: true } } });
  });

  it("does not carry another account's progress over", () => {
    expect(reconcile({ ...mine, ownerUid: "other" }, null, "u")).toEqual({ ...emptyProgress(), ownerUid: "u" });
  });
});

describe("parseProgress", () => {
  it("leaves wrong shapes empty", () => {
    expect(parseProgress('{"quiz": 5, "tasks": [], "resetAt": "x"}')).toEqual(emptyProgress());
    expect(parseProgress("null")).toEqual(emptyProgress());
  });
});
