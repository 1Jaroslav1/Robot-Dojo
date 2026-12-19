import { describe, expect, it } from "vitest";
import { leggedKinematics, planarQuadrupedModel } from "@robot-dojo/rd-core";
import { ContactsSim, FallingSim, TrotRunner, makeModel, matrixRank, poseWithFixedFeet, staticBalance } from "./legged-sim";

const D = Math.PI / 180;

describe("matrixRank", () => {
  it("counts independent rows", () => {
    expect(matrixRank([[1, 2], [2, 4]])).toBe(1);
    expect(matrixRank([[1, 0, 0], [0, 1, 0]])).toBe(2);
    expect(matrixRank([])).toBe(0);
  });
});

describe("poseWithFixedFeet", () => {
  it("keeps the feet where they were while the base moves", () => {
    const m = planarQuadrupedModel();
    const feet = [
      [0.25, 0],
      [0.25, 0],
      [-0.25, 0],
      [-0.25, 0],
    ];
    const { q, reachError } = poseWithFixedFeet(m, feet, [0.05, 0.33, 0.05]);
    expect(reachError).toBeLessThan(1e-9);
    const f = leggedKinematics(m, q).feet;
    expect(f[0][0]).toBeCloseTo(0.25, 9);
    expect(f[2][1]).toBeCloseTo(0, 9);
  });
});

describe("staticBalance", () => {
  const m = makeModel("planar-quadruped");
  it("carries the weight on flat ground with the CoM inside the support interval", () => {
    const r = staticBalance(m, { slope: 0, mu: 0.6, dx: 0, dz: 0 });
    expect(r.stable).toBe(true);
    const fz = r.forces.reduce((s, f) => s + f[1], 0);
    expect(fz).toBeCloseTo(r.mass * 9.81, 6);
    expect(r.margin).toBeGreaterThan(0.1);
  });
  it("becomes infeasible beyond atan(μ)", () => {
    expect(staticBalance(m, { slope: 25 * D, mu: 0.6, dx: 0, dz: 0 }).stable).toBe(true);
    const r = staticBalance(m, { slope: 35 * D, mu: 0.6, dx: 0, dz: 0 });
    expect(r.stable).toBe(false);
    expect(r.maxSlope / D).toBeCloseTo(30.96, 1);
  });
  it("loses balance when the CoM leaves the support interval", () => {
    const r = staticBalance(m, { slope: 0, mu: 0.8, dx: 0.35, dz: -0.1 });
    expect(r.margin).toBeLessThan(0);
    expect(r.stable).toBe(false);
  });
});

describe("ContactsSim", () => {
  it("moves the base with all four feet fixed (3-dimensional null space)", () => {
    const sim = new ContactsSim(planarQuadrupedModel(), [0, 1, 2, 3]);
    expect(sim.nullity()).toBe(3);
    sim.setTarget(0.04, -0.03, 0.1, false);
    for (let k = 0; k < 2000; k++) sim.step(1e-3);
    expect(Math.abs(sim.q[0] - sim.base0[0] - 0.04)).toBeLessThan(1e-3);
    expect(sim.footDrift()).toBeLessThan(2e-3);
  });
});

describe("FallingSim", () => {
  it("lands and stays upright with stiff joints", () => {
    const sim = new FallingSim(planarQuadrupedModel(), { dropHeight: 0.15, pitch: 0 });
    let sum = 0;
    for (let k = 0; k < 3000; k++) {
      sim.step(1e-3);
      if (k >= 2000) sum += sim.totalNormalForce();
    }
    expect(sim.upright()).toBe(true);
    expect(sim.fallen).toBe(false);
    expect(sim.peakForce).toBeGreaterThan(sim.weight);
    // on average the ground carries the weight
    expect(Math.abs(sum / 1000 - sim.weight) / sim.weight).toBeLessThan(0.1);
  });
});

describe("FallingSim (point-foot biped)", () => {
  it("tips over and stops instead of sinking through the ground", () => {
    const sim = new FallingSim(makeModel("planar-biped"), { dropHeight: 0.1, pitch: 0.05 });
    for (let k = 0; k < 4000; k++) sim.step(1e-3);
    expect(sim.fallen).toBe(true);
    expect(sim.sim.q[1]).toBeGreaterThan(0);
  });
});

describe("TrotRunner", () => {
  it("trots forward without falling", () => {
    const r = new TrotRunner(planarQuadrupedModel(), { vDes: 0.3, slope: 0, mu: 0.8 });
    for (let k = 0; k < 4000; k++) r.step(1e-3);
    expect(r.stable()).toBe(true);
    expect(r.vAvg).toBeGreaterThan(0.1);
  });
});
