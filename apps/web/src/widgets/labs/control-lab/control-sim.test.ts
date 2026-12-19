import { describe, expect, it } from "vitest";
import { chainEEPosition, gravityTorques, planar2RModel } from "@robot-dojo/rd-core";
import { ArmControlSim, DEFAULT_PARAMS, ikPosition, type CtrlMode, type CtrlParams } from "./control-sim";

function run(mode: CtrlMode, p: Partial<CtrlParams>, seconds: number) {
  const sim = new ArmControlSim(mode, { ...DEFAULT_PARAMS, ...p });
  for (let k = 0; k < Math.round(seconds / 1e-3); k++) sim.step(1e-3);
  return sim;
}

describe("ikPosition", () => {
  it("reaches a point of the 2R workspace", () => {
    const m = planar2RModel();
    const q = ikPosition(m, [1.2, 0.5], [0.1, 0.5]);
    const p = chainEEPosition(m, q);
    expect(p[0]).toBeCloseTo(1.2, 6);
    expect(p[1]).toBeCloseTo(0.5, 6);
  });
});

describe("ArmControlSim", () => {
  it("PD without gravity compensation keeps the error Kp⁻¹ g(q); PD+g removes it", () => {
    const pd = run("pd", { kp: 200, kd: 30, gravityComp: false }, 4);
    const [r1, r2] = pd.rec.results();
    const g = gravityTorques(planar2RModel(), pd.q);
    // static balance: Kp e = g(q)
    expect(r1.steadyStateError).toBeCloseTo(g[0] / 200, 2);
    expect(r2.steadyStateError).toBeCloseTo(g[1] / 200, 2);
    const pdg = run("pd", { kp: 200, kd: 30, gravityComp: true }, 4);
    for (const r of pdg.rec.results()) expect(Math.abs(r.steadyStateError)).toBeLessThan(1e-3);
  });

  it("computed torque with the exact model and ζ = 1 does not overshoot", () => {
    const sim = run("computed-torque", { wn: 10, zeta: 1 }, 3);
    for (const r of sim.rec.results()) {
      expect(r.overshootPct).toBeLessThan(0.5);
      expect(r.settlingTime).toBeLessThan(1);
    }
  });

  it("OSC reaches the task target", () => {
    const sim = run("osc", { target: [0.6, 0.3, 0] }, 3);
    expect(sim.eeError()).toBeLessThan(1e-3);
  });

  it("impedance against a wall settles at the series-spring force", () => {
    const sim = run("impedance", { target: [0.85, 0.1, 0], wallX: 0.75, kRobot: 500, kEnv: 5000, mu: 0 }, 4);
    expect(sim.normalForce).toBeCloseTo(sim.predictedWallForce(), 0);
  });

  it("hybrid control holds about 10 N on the table while sliding", () => {
    const sim = run("hybrid", { tilt: (10 * Math.PI) / 180 }, 6);
    expect(sim.diverged).toBe(false);
    expect(Math.abs(sim.normalForce - 10)).toBeLessThan(2);
    expect(sim.inBand / sim.bandSamples).toBeGreaterThan(0.8);
  });
});
