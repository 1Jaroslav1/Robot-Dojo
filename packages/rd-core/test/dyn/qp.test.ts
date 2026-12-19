import { describe, expect, it } from "vitest";
import { qpConstraintViolation, solveHierarchicalQP, solveQP } from "../../src/dyn";
import fixtures from "../fixtures/dyn/qp.json";
import { matVec, maxDiff, transpose } from "./helpers";

describe("Goldfarb–Idnani QP", () => {
  it("unconstrained, equality and active-inequality hand cases", () => {
    const H = [[1, 0], [0, 1]];
    const f = [-1, -1];
    expect(maxDiff(solveQP(H, f).x, [1, 1])).toBeLessThan(1e-14);
    const eq = solveQP(H, f, [[1, 1]], [1]);
    expect(maxDiff(eq.x, [0.5, 0.5])).toBeLessThan(1e-14);
    const ineq = solveQP(H, f, null, null, [[1, 0], [0, 1]], [0.5, 2]);
    expect(maxDiff(ineq.x, [0.5, 1])).toBeLessThan(1e-14);
    expect(ineq.active).toEqual([0]);
    expect(ineq.lambdaIn[0]).toBeCloseTo(0.5, 14);
    expect(ineq.lambdaIn[1]).toBe(0);
    // both active
    const both = solveQP(H, [-3, -3], null, null, [[1, 0], [0, 1], [-1, 0]], [0.5, 0.25, 10]);
    expect(maxDiff(both.x, [0.5, 0.25])).toBeLessThan(1e-14);
    expect(both.active).toEqual([0, 1]);
    expect(both.value).toBeCloseTo(0.5 * (0.25 + 0.0625) - 3 * 0.75, 14);
  });

  it("detects infeasibility and rejects a non-PD Hessian", () => {
    const r = solveQP([[1]], [0], null, null, [[1], [-1]], [-1, -1]);
    expect(r.status).toBe("infeasible");
    expect(solveQP([[1, 0], [0, 1]], [0, 0], [[1, 1], [2, 2]], [1, 3]).status).toBe("infeasible");
    expect(() => solveQP([[1, 0], [0, -1]], [0, 0])).toThrow();
  });

  it("matches brute-force KKT solutions (numpy fixtures) and satisfies the KKT conditions", () => {
    for (const p of fixtures as { H: number[][]; f: number[]; Aeq: number[][]; beq: number[]; Ain: number[][]; bin: number[]; x: number[]; value: number; active: number[] }[]) {
      const r = solveQP(p.H, p.f, p.Aeq.length ? p.Aeq : null, p.beq, p.Ain, p.bin);
      expect(r.status).toBe("optimal");
      expect(maxDiff(r.x, p.x)).toBeLessThan(1e-8);
      expect(Math.abs(r.value - p.value)).toBeLessThan(1e-8);
      expect(r.active).toEqual(p.active);
      expect(qpConstraintViolation(r.x, p.Aeq.length ? p.Aeq : null, p.beq, p.Ain, p.bin)).toBeLessThan(1e-9);
      // stationarity: H x + f + Aeqᵀ λ + Ainᵀ μ = 0, μ ≥ 0
      const g = matVec(p.H, r.x).map((v, i) => v + p.f[i]);
      if (p.Aeq.length) transpose(p.Aeq).forEach((row, i) => (g[i] += row.reduce((s, a, k) => s + a * r.lambdaEq[k], 0)));
      transpose(p.Ain).forEach((row, i) => (g[i] += row.reduce((s, a, k) => s + a * r.lambdaIn[k], 0)));
      expect(Math.max(...g.map(Math.abs))).toBeLessThan(1e-8);
      expect(Math.min(...r.lambdaIn)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("hierarchical QP (T4.5)", () => {
  it("keeps the higher-priority task exact and optimises the lower one in its null space", () => {
    // x ∈ R³; task 1: x0 + x1 = 1; task 2: x = (2, 2, 2)
    const r = solveHierarchicalQP([{ A: [[1, 1, 0]], b: [1] }, { A: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], b: [2, 2, 2] }], 3);
    expect(r.x[0] + r.x[1]).toBeCloseTo(1, 9);
    expect(r.x[0]).toBeCloseTo(0.5, 6);
    expect(r.x[2]).toBeCloseTo(2, 6);
    expect(r.levels[0].residual).toBeLessThan(1e-9);
  });

  it("respects inequality (torque) limits at every level", () => {
    // 2 tasks on 3 torques with |τ| ≤ 1
    const Ain = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
    const bin = [1, 1, 1, 1, 1, 1];
    const r = solveHierarchicalQP([{ A: [[1, 1, 1]], b: [2] }, { A: [[1, -1, 0]], b: [3] }], 3, Ain, bin);
    expect(r.status).toBe("optimal");
    expect(Math.max(...r.x.map(Math.abs))).toBeLessThanOrEqual(1 + 1e-9);
    expect(r.x[0] + r.x[1] + r.x[2]).toBeCloseTo(2, 8);
    // best achievable x0 − x1 given the limits and task 1 is 1 − 0 = 1 → (1, 0, 1)
    expect(r.x[0] - r.x[1]).toBeCloseTo(1, 6);
    // once the null space is exhausted further tasks only report their residual
    const full = solveHierarchicalQP([{ A: [[1, 0], [0, 1]], b: [1, 2] }, { A: [[1, 1]], b: [0] }], 2);
    expect(full.levels[1].residual).toBeCloseTo(3, 6); // regularisation 1e-9 shifts it by ~3e-9
  });
});
