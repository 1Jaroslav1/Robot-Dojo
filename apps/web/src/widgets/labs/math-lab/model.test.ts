import { describe, expect, it } from "vitest";
import { DEFAULTS, broadcastShapes, defaultsFor, eigen2, fieldGradient, fitLine, inertia, normalizeMode, numericGradient, patchOutlines, runIntegrators, solveSystem, svd2, validate, warp, warpJacobian } from "./model";

describe("math-lab model", () => {
  it("maps aliases and unknown modes", () => {
    expect(normalizeMode("least-squares")).toBe("lstsq");
    expect(normalizeMode("nope")).toBe("system");
    expect(defaultsFor("eigen").a11).toBe(3);
  });
  it("validate clamps", () => {
    const v = validate({ ...DEFAULTS, a11: 99, sa0: 99, sb0: -3, omega: 0, fn: "x" });
    expect(v.a11).toBe(3);
    expect(v.sa0).toBe(5);
    expect(v.sb0).toBe(0);
    expect(v.omega).toBe(0.5);
    expect(v.fn).toBe("bowl");
  });
  it("solves a full-rank system and a singular one", () => {
    const s = solveSystem([[2, 1], [1, -1]], [3, 0]);
    expect(s.rank).toBe(2);
    expect(s.x[0]).toBeCloseTo(1, 9);
    expect(s.x[1]).toBeCloseTo(1, 9);
    const g = solveSystem([[1, 2], [2, 4]], [1, 3]);
    expect(g.rank).toBe(1);
    expect(g.consistent).toBe(false);
    expect(g.nullDir).not.toBeNull();
    expect(solveSystem([[1, 2], [2, 4]], [1, 2]).consistent).toBe(true);
  });
  it("fits a line exactly through collinear points", () => {
    const f = fitLine([1, 3, 5, 7, 9, 11]);
    expect(f.slope).toBeCloseTo(2, 9);
    expect(f.intercept).toBeCloseTo(1, 9);
    expect(f.rss).toBeLessThan(1e-18);
    expect(fitLine([0.5, 1.2, 1.4, 3.1, 3.2, 4.6]).residuals.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 9);
  });
  it("eigenvalues and singular values of 2×2 matrices", () => {
    const e = eigen2([[3, 1], [1, 1]]);
    expect(e.values[0]).toBeCloseTo(2 + Math.SQRT2, 9);
    expect(e.vectors).not.toBeNull();
    expect(eigen2([[0, -1], [1, 0]]).real).toBe(false);
    expect(eigen2([[2, 0], [0, 2]]).vectors).toBeNull();
    const p = svd2([[3, 0], [0, 0.5]]);
    expect(p.sigma[0]).toBeCloseTo(3, 9);
    expect(p.sigma[1]).toBeCloseTo(0.5, 9);
  });
  it("analytic gradients match finite differences", () => {
    for (const fn of ["bowl", "saddle", "wave"]) {
      const g = fieldGradient(fn, 0.7, -0.4);
      const n = numericGradient(fn, 0.7, -0.4);
      expect(g[0]).toBeCloseTo(n[0], 6);
      expect(g[1]).toBeCloseTo(n[1], 6);
    }
  });
  it("the Jacobian is the first-order image of a small patch", () => {
    const f0 = warp(1, 0.8);
    expect(f0[0]).toBeCloseTo(1.256, 9);
    expect(warpJacobian(1, 0.8)[0][1]).toBeCloseTo(0.64, 9);
    const small = patchOutlines(1, 0.8, 0.05);
    const gap = Math.max(...small.exact.map((p, i) => Math.hypot(p[0] - small.linear[i][0], p[1] - small.linear[i][1])));
    const big = patchOutlines(1, 0.8, 1);
    const gapBig = Math.max(...big.exact.map((p, i) => Math.hypot(p[0] - big.linear[i][0], p[1] - big.linear[i][1])));
    expect(gap).toBeLessThan(0.01);
    expect(gapBig).toBeGreaterThan(gap * 50);
  });
  it("RK4 beats Euler, Euler gains energy, semi-implicit keeps it bounded", () => {
    const r = runIntegrators(2, 0.1, 6);
    expect(r.errRk4).toBeLessThan(1e-3);
    expect(r.errEuler).toBeGreaterThan(r.errRk4 * 100);
    expect(r.eEuler[r.eEuler.length - 1]).toBeGreaterThan(1.5);
    expect(Math.max(...r.eSemi)).toBeLessThan(1.2);
    // one explicit Euler step of ẍ = −ω²x: x1 = 1, v1 = −ω² h
    const one = runIntegrators(2, 0.5, 0.5);
    expect(one.euler[1]).toBeCloseTo(1, 12);
  });
  it("centre of mass and the parallel-axis theorem", () => {
    const i = inertia(3, -0.5, 1, 1.5, 1);
    expect(i.com).toBeCloseTo(0, 12);
    expect(i.iCom).toBeCloseTo(3 * 0.25 + 1 * 2.25, 12);
    expect(i.iParallel).toBeCloseTo(i.iAxis, 12);
  });
  it("broadcasts shapes the NumPy way", () => {
    expect(broadcastShapes([4, 1], [3])).toEqual([4, 3]);
    expect(broadcastShapes([4, 2], [3])).toBeNull();
    expect(broadcastShapes([2, 1, 3], [4, 1])).toEqual([2, 4, 3]);
  });
});
