import { describe, expect, it } from "vitest";
import {
  chainConstrainedDynamics, chainEEBiasAcceleration, chainJacobian, constrainedDynamics, crba, eeWallContactWrench, gravityTorques,
  groundPlane, planar2RModel, planar3RModel, simulateBouncingBall, softContactForce, spatial3DoFModel,
} from "../../src/dyn";
import { matVec, maxDiff, transpose } from "./helpers";

describe("soft contact", () => {
  const c = { k: 1000, d: 10, mu: 0.5, vEps: 1e-3 };
  it("no force above the plane; spring force when penetrating at rest (2D and 3D)", () => {
    expect(softContactForce([0, 0.1], [0, -1], groundPlane(2), c).force).toEqual([0, 0]);
    const r = softContactForce([0, 0, -0.01], [0, 0, 0], groundPlane(3), c);
    expect(r.force[2]).toBeCloseTo(10, 12);
    expect(r.penetration).toBeCloseTo(0.01, 15);
    // no pulling when separating fast
    expect(softContactForce([0, -0.001], [0, 5], groundPlane(2), c).normalForce).toBe(0);
  });
  it("regularised Coulomb friction opposes sliding with magnitude → μ f_n", () => {
    const r = softContactForce([0, 0, -0.01], [1, 0, 0], groundPlane(3), c);
    expect(r.force[0]).toBeLessThan(0);
    expect(Math.abs(r.force[0])).toBeCloseTo(0.5 * 10, 3);
    expect(Math.abs(r.force[0])).toBeLessThanOrEqual(0.5 * r.normalForce + 1e-12);
    const s = softContactForce([0, -0.01], [-0.0005, 0], groundPlane(2), c);
    expect(s.force[0]).toBeGreaterThan(0);
    expect(s.force[0]).toBeLessThan(5);
    // sloped plane
    const n = [-Math.sin(0.3), Math.cos(0.3)];
    const sl = softContactForce([0.1, 0], [0, 0], { normal: n, point: [0, 0] }, c);
    expect(sl.penetration).toBeCloseTo(0.1 * Math.sin(0.3), 12);
  });
});

describe("bouncing ball (T3.5 L4)", () => {
  it("bounces, loses height each bounce and barely penetrates", () => {
    const r = simulateBouncingBall({ p0: [0, 0, 1], duration: 3, dt: 1e-4, contact: { k: 1e5, d: 30, mu: 0.5 } });
    const z = r.p.map((p) => p[2]);
    let bounces = 0;
    for (let i = 1; i < r.v.length; i++) if (r.v[i - 1][2] < 0 && r.v[i][2] >= 0) bounces++;
    expect(bounces).toBeGreaterThanOrEqual(2);
    // max penetration of a spring hit at v = √(2 g h): ≈ v √(m/k) = 14 mm here
    expect(Math.min(...z)).toBeGreaterThan(0.05 - 1.1 * Math.sqrt(2 * 9.81 * 0.95) * Math.sqrt(1 / 1e5));
    // apex after the first bounce is lower than the drop height but well above the ground
    let i0 = r.v.findIndex((v, i) => i > 0 && r.v[i - 1][2] < 0 && v[2] >= 0);
    let apex = 0;
    for (let i = i0; i < r.v.length && r.v[i][2] >= 0; i++) apex = Math.max(apex, z[i]);
    expect(apex).toBeLessThan(1);
    expect(apex).toBeGreaterThan(0.3);
    expect(Math.max(...r.fn)).toBeGreaterThan(100);
    i0 = 0;
  });
  it("2D ball with spin-free sliding loses horizontal speed through friction", () => {
    const r = simulateBouncingBall({ p0: [0, 0.05], v0: [2, 0], duration: 1, dt: 1e-4, contact: { k: 1e5, d: 300, mu: 0.3 } });
    const vEnd = r.v[r.v.length - 1][0];
    expect(vEnd).toBeLessThan(0.1);
    expect(r.p[r.p.length - 1][0]).toBeGreaterThan(0.5);
  });
});

describe("arm contact and constrained dynamics (T3.4 L4)", () => {
  it("EE wall wrench is zero in free space and normal when pressing", () => {
    const m = planar2RModel();
    const wall = { normal: [-1, 0], point: [1.5, 0] };
    expect(eeWallContactWrench(m, [1.2, 0.5], [0, 0], wall, { k: 1e4, d: 0, mu: 0 }).wrench).toEqual([0, 0, 0, 0, 0, 0]);
    const r = eeWallContactWrench(m, [0, 0], [0, 0], wall, { k: 1e4, d: 0, mu: 0 });
    expect(r.wrench[0]).toBeCloseTo(-5000, 9);
    expect(r.penetration).toBeCloseTo(0.5, 12);
  });

  it("J_c q̈ + J̇_c q̇ = 0 and the static contact force is recovered", () => {
    for (const model of [planar3RModel(), spatial3DoFModel()]) {
      const q = model.planar ? [0.3, 0.8, -0.6] : [0.2, 0.4, 0.9];
      const qd = [0.4, -0.7, 0.3];
      const rows = model.planar ? [0, 1] : [0, 1, 2];
      const res = chainConstrainedDynamics(model, q, qd, [0.5, -1, 0.2], rows);
      const J = chainJacobian(model, q);
      const bias = chainEEBiasAcceleration(model, q, qd);
      rows.forEach((r) => expect(Math.abs(J[r].reduce((s, v, j) => s + v * res.qdd[j], 0) + bias[r])).toBeLessThan(1e-9));
      // at rest with τ = g − J_cᵀ λ*, the arm stays at rest and λ = λ*
      const lamStar = model.planar ? [3, -2] : [3, -2, 1];
      const Jc = rows.map((r) => J[r]);
      const tau = gravityTorques(model, q).map((g, i) => g - Jc.reduce((s, row, k) => s + row[i] * lamStar[k], 0));
      const st = chainConstrainedDynamics(model, q, [0, 0, 0], tau, rows);
      if (model.planar) {
        // redundant 3R: q̈ in the null space only; λ fixed by the 2 constraints
        expect(maxDiff(st.lambda, lamStar)).toBeLessThan(1e-9);
        expect(Math.hypot(...matVec(Jc, st.qdd))).toBeLessThan(1e-9);
      } else {
        expect(maxDiff(st.qdd, [0, 0, 0])).toBeLessThan(1e-9);
        expect(maxDiff(st.lambda, lamStar)).toBeLessThan(1e-9);
      }
    }
  });

  it("generic KKT form matches the chain wrapper", () => {
    const m = planar2RModel();
    const q = [0.5, 1.0];
    const M = crba(m, q);
    const J = chainJacobian(m, q).slice(0, 1);
    const res = constrainedDynamics(M, [1, 2], [0, 0], J, [0]);
    expect(Math.abs(matVec(J, res.qdd)[0])).toBeLessThan(1e-12);
    const lhs = matVec(M, res.qdd).map((v, i) => v + [1, 2][i]);
    const rhs = transpose(J).map((r) => r[0] * res.lambda[0]);
    expect(maxDiff(lhs, rhs)).toBeLessThan(1e-12);
  });
});
