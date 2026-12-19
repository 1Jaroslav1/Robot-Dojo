import { describe, expect, it, vi } from "vitest";
import { coerceLike, decodeLabState, diffState, encodeLabState, mergeState, readLabParam, stateFromUrl, withLabParam } from "./url-state";
import { rowsToCsv, toCsv } from "./csv";
import { SeriesBuffer } from "./series-buffer";
import { FixedStepper } from "./fixed-step";
import { OutputEmitter } from "./output-emitter";
import { fmt, matrixToLatex } from "./latex";
import { viridis } from "./colormap";

const defaults = { mode: "euler-zyx", chi: [0, 0, 0], show: false, dt: 0.01, nested: { a: 1, b: "x" } };

describe("useLabState layers (pure merge)", () => {
  it("defaults ← params ← url, ignoring unknown keys and wrong types", () => {
    const s = mergeState(defaults, { mode: "quaternion", chi: [1, 2, 3], foo: 1 }, { dt: "0.5", show: "true", chi: ["a"] });
    expect(s).toEqual({ mode: "quaternion", chi: [1, 2, 3], show: true, dt: 0.5, nested: { a: 1, b: "x" } });
  });
  it("coerces nested objects per key", () => {
    expect(coerceLike({ a: 1, b: "x" }, { a: 2, b: 3 })).toEqual({ a: 2, b: "x" });
    expect(coerceLike(1, Infinity)).toBeUndefined();
  });
  it("diff contains only changed keys", () => {
    expect(diffState(defaults, { ...defaults, dt: 0.02, chi: [0, 0, 0] })).toEqual({ dt: 0.02 });
  });
});

describe("URL round trip", () => {
  it("encodes and decodes (base64url, unicode safe)", () => {
    const enc = encodeLabState("frame-lab:", { chi: [0.1234567891, 2, 3], mode: "quaternion", label: "χ → C" });
    expect(enc).toMatch(/^[A-Za-z0-9_-]+$/);
    const dec = decodeLabState(enc)!;
    expect(dec.k).toBe("frame-lab:");
    expect(dec.s).toEqual({ chi: [0.123457, 2, 3], mode: "quaternion", label: "χ → C" });
  });
  it("reads ?lab= or #lab=, query wins, and checks the scope", () => {
    const enc = encodeLabState("arm-lab:fk", { robot: "3R" });
    expect(readLabParam(`?x=1&lab=${enc}`, "")).toBe(enc);
    expect(readLabParam("", `#lab=${enc}`)).toBe(enc);
    expect(stateFromUrl("arm-lab:fk", "", `#lab=${enc}`)).toEqual({ robot: "3R" });
    expect(stateFromUrl("arm-lab:jacobian", `?lab=${enc}`, "")).toBeNull();
    expect(stateFromUrl("arm-lab:fk", "?lab=not-base64!!", "")).toBeNull();
  });
  it("withLabParam sets, replaces and removes the parameter", () => {
    const url = withLabParam("/playground/arm-lab/?a=1", "arm-lab:", { robot: "7dof" });
    const q = new URL(url, "http://h").searchParams;
    expect(q.get("a")).toBe("1");
    expect(decodeLabState(q.get("lab")!)!.s).toEqual({ robot: "7dof" });
    expect(withLabParam(url, "arm-lab:", {})).toBe("/playground/arm-lab/?a=1");
    expect(withLabParam("http://h/p#lab=xyz", "k", { a: 1 })).toMatch(/^http:\/\/h\/p\?lab=[A-Za-z0-9_-]+$/);
  });
  it("full round trip: state → url → merged state", () => {
    const base = mergeState(defaults, { mode: "quaternion" });
    const state = { ...base, chi: [0.5, -0.25, 1], show: true };
    const url = withLabParam("/x", "frame-lab:q", diffState(base, state));
    const u = new URL(url, "http://h");
    expect(mergeState(base, stateFromUrl("frame-lab:q", u.search, u.hash))).toEqual(state);
  });
});

describe("toCsv", () => {
  it("writes a header, ragged columns and quotes", () => {
    expect(toCsv([{ name: "t (s)", values: [0, 0.1] }, { name: 'a,"b"', values: [1, NaN, 3] }])).toBe('t (s),"a,""b"""\n0,1\n0.1,\n,3\n');
    expect(rowsToCsv(["x", "y"], [[1, "a\nb"]])).toBe('x,y\n1,"a\nb"\n');
    expect(toCsv([])).toBe("");
  });
});

describe("SeriesBuffer", () => {
  it("keeps the newest `capacity` samples in order", () => {
    const b = new SeriesBuffer(["t", "y"], 3);
    for (let i = 0; i < 10; i++) b.push(i, i * 10);
    const [x, y] = b.views();
    expect(Array.from(x)).toEqual([7, 8, 9]);
    expect(Array.from(y)).toEqual([70, 80, 90]);
    expect(b.last(0)).toBe(90);
    expect(b.columns()[0]).toEqual({ name: "t", values: [7, 8, 9] });
  });
  it("notifies subscribers and supports static set()", () => {
    const b = new SeriesBuffer(["x", "a", "b"], 10);
    const fn = vi.fn();
    b.subscribe(fn);
    b.set([[0, 1], [2, 3], [4, 5]]);
    expect(fn).toHaveBeenCalled();
    expect(b.views().map((v) => Array.from(v))).toEqual([[0, 1], [2, 3], [4, 5]]);
  });
});

describe("FixedStepper", () => {
  it("runs whole steps and carries the remainder", () => {
    const s = new FixedStepper(0.001, 1000);
    const step = vi.fn();
    expect(s.advance(0.0105, step)).toBe(10);
    expect(s.t).toBeCloseTo(0.01, 12);
    expect(s.accumulator).toBeCloseTo(0.0005, 9);
    expect(s.advance(0.0005, step)).toBe(1);
  });
  it("caps substeps and drops the backlog", () => {
    const s = new FixedStepper(0.001, 5);
    expect(s.advance(0.1, () => {})).toBe(5);
    expect(s.dropped).toBe(95);
    expect(s.accumulator).toBeLessThan(0.001);
  });
});

describe("OutputEmitter", () => {
  it("dedupes and rate-limits with a trailing value", () => {
    vi.useFakeTimers();
    let now = 0;
    const got: Array<[string, number]> = [];
    const e = new OutputEmitter(() => (n, v) => got.push([n, v]), 100, 1e-9, () => now);
    e.emit("a", 1);
    e.emit("a", 1);
    expect(got).toEqual([["a", 1]]);
    now = 10;
    e.emit("a", 2);
    e.emit("a", 3);
    expect(got).toEqual([["a", 1]]);
    now = 100;
    vi.advanceTimersByTime(100);
    expect(got).toEqual([["a", 1], ["a", 3]]);
    vi.useRealTimers();
  });
});

describe("formatting", () => {
  it("fmt and matrixToLatex", () => {
    expect(fmt(-0.0001, 3)).toBe("-1.00\\mathrm{e}{-4}");
    expect(fmt(-0.0, 2)).toBe("0.00");
    expect(fmt(Infinity)).toBe("\\infty");
    expect(matrixToLatex([[1, 0], [0, 1]], 1)).toBe("\\begin{bmatrix} 1.0 & 0.0 \\\\ 0.0 & 1.0 \\end{bmatrix}");
    expect(matrixToLatex([1, 2], 0)).toBe("\\begin{bmatrix} 1 \\\\ 2 \\end{bmatrix}");
  });
  it("viridis endpoints", () => {
    expect(viridis(0)).toEqual([68, 1, 84]);
    expect(viridis(1)).toEqual([253, 231, 37]);
    expect(viridis(NaN)).toEqual([68, 1, 84]);
  });
});
