import { describe, it, expect } from "vitest";
import { allocate, drawQuestions, type PoolItem } from "./draw";

function pool(spec: Record<string, number>): PoolItem[] {
  return Object.entries(spec).flatMap(([m, n]) => Array.from({ length: n }, (_, i) => ({ id: `${m}.q${i}`, moduleId: m, topicId: `${m}.t` })));
}

describe("drawQuestions", () => {
  const p = pool({ "rd.m1": 12, "rd.m2": 12, "rd.m3": 12 });
  it("is deterministic for a seed and different across seeds", () => {
    const a = drawQuestions(p, { count: 10, randomised: true }, 42).map((q) => q.id);
    const b = drawQuestions(p, { count: 10, randomised: true }, 42).map((q) => q.id);
    const c = drawQuestions(p, { count: 10, randomised: true }, 43).map((q) => q.id);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(new Set(a).size).toBe(10);
  });
  it("not randomised: first N in order", () => {
    expect(drawQuestions(p, { count: 3, randomised: false }, 1).map((q) => q.id)).toEqual(["rd.m1.q0", "rd.m1.q1", "rd.m1.q2"]);
  });
  it("returns the whole pool when it is smaller than count", () => {
    expect(drawQuestions(pool({ "rd.m1": 4 }), { count: 10, randomised: true }, 7)).toHaveLength(4);
  });
  it("applies module weighting", () => {
    const big = pool({ "rd.m1": 30, "rd.m2": 30, "rd.m3": 30, "rd.m4": 30, "rd.m5": 30, "rd.m6": 30 });
    const w = { "rd.m1": 1, "rd.m2": 2, "rd.m3": 2, "rd.m4": 2, "rd.m5": 1, "rd.m6": 1 };
    const drawn = drawQuestions(big, { count: 25, randomised: true, weighting: w }, 99);
    expect(drawn).toHaveLength(25);
    const per = (m: string) => drawn.filter((q) => q.moduleId === m).length;
    // ideal 25*6/9 = 16.67; largest remainder gives 16 (m1, m5, m6 have larger fractions)
    expect(per("rd.m2") + per("rd.m3") + per("rd.m4")).toBe(16);
    expect(per("rd.m1")).toBeGreaterThanOrEqual(2);
    expect(per("rd.m2")).toBeGreaterThan(per("rd.m1"));
  });
});

describe("allocate", () => {
  it("is proportional with largest remainder", () => {
    expect(allocate({ a: 100, b: 100 }, { a: 1, b: 2 }, 9)).toEqual({ a: 3, b: 6 });
  });
  it("caps by availability and moves the rest to modules with room", () => {
    expect(allocate({ a: 1, b: 100 }, { a: 5, b: 1 }, 6)).toEqual({ a: 1, b: 5 });
  });
  it("modules without weight are used only when the weighted ones run out", () => {
    expect(allocate({ a: 2, b: 10 }, { a: 1 }, 5)).toEqual({ a: 2, b: 3 });
  });
  it("sums to count when enough questions exist", () => {
    const r = allocate({ a: 10, b: 10, c: 10 }, { a: 1, b: 1, c: 1 }, 10);
    expect(Object.values(r).reduce((x, y) => x + y, 0)).toBe(10);
  });
});
