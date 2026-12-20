import { describe, it, expect } from "vitest";
import { emptyProgress, type AttemptDraft, type ProgressData } from "./types";
import { reducers } from "./store";

const apply = (p: ProgressData, patch: Partial<ProgressData>): ProgressData => ({ ...p, ...patch });
const draft = (over: Partial<AttemptDraft> = {}): AttemptDraft => ({
  status: "running",
  seed: 7,
  deadline: 1_000,
  responses: {},
  code: {},
  rubric: {},
  taskPoints: {},
  taskResults: {},
  ...over,
});

describe("saved answers and attempts", () => {
  it("saveAnswer keeps the last response per question", () => {
    let p = apply(emptyProgress(), reducers.saveAnswer(emptyProgress(), "q1", { type: "mcq", selected: [0] }, 1000));
    p = apply(p, reducers.saveAnswer(p, "q1", { type: "mcq", selected: [1] }, 1000));
    p = apply(p, reducers.saveAnswer(p, "q2", { type: "truefalse", value: true }, 1000));
    expect(p.answers).toEqual({ q1: { type: "mcq", selected: [1] }, q2: { type: "truefalse", value: true } });
  });

  it("saveAttempt replaces the attempt of that assessment only", () => {
    let p = apply(emptyProgress(), reducers.saveAttempt(emptyProgress(), "t1", draft({ seed: 1 }), 1000));
    p = apply(p, reducers.saveAttempt(p, "t2", draft({ seed: 2 }), 1000));
    p = apply(p, reducers.saveAttempt(p, "t1", draft({ seed: 3 }), 1000));
    expect(p.attempts.t1.seed).toBe(3);
    expect(p.attempts.t2.seed).toBe(2);
  });

  it("updateAttempt patches a saved attempt and ignores a missing one", () => {
    const base = apply(emptyProgress(), reducers.saveAttempt(emptyProgress(), "t1", draft(), 1000));
    const p = apply(base, reducers.updateAttempt(base, "t1", { responses: { q: { type: "truefalse", value: false } }, code: { a: "x = 1" } }, 1000));
    expect(p.attempts.t1).toMatchObject({ status: "running", seed: 7, responses: { q: { type: "truefalse", value: false } }, code: { a: "x = 1" } });
    expect(base.attempts.t1.responses).toEqual({});
    expect(reducers.updateAttempt(p, "other", { status: "submitted" }, 1000)).toEqual({});
  });

  it("clearAttempt removes the attempt and leaves the others", () => {
    let p = apply(emptyProgress(), reducers.saveAttempt(emptyProgress(), "t1", draft(), 1000));
    p = apply(p, reducers.saveAttempt(p, "t2", draft(), 1000));
    p = apply(p, reducers.clearAttempt(p, "t1", 1000));
    expect(Object.keys(p.attempts)).toEqual(["t2"]);
    expect(reducers.clearAttempt(p, "t1", 1000)).toEqual({});
  });
});
