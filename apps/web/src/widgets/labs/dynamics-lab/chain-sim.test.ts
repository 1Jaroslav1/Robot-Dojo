import { describe, expect, it } from "vitest";
import { doublePendulumModel, planar3RModel, potentialEnergy, withPayload } from "@robot-dojo/rd-core";
import { ChainSim, PeriodMeter, energyDriftPct, parseMethod } from "./chain-sim";

const D = Math.PI / 180;

function run(method: Parameters<typeof parseMethod>[0], seconds: number, dt = 1e-3) {
  const model = doublePendulumModel();
  const sim = new ChainSim(model, [120 * D, -20 * D], parseMethod(method)!, { Urest: potentialEnergy(model, [0, 0]) });
  const steps = Math.round(seconds / dt);
  for (let k = 0; k < steps; k++) sim.step(dt);
  return sim;
}

describe("energyDriftPct", () => {
  it("is relative to the initial energy above rest", () => {
    expect(energyDriftPct(10.5, 10, 0)).toBeCloseTo(5);
    expect(energyDriftPct(-9, -10, -20)).toBeCloseTo(10);
  });
});

describe("parseMethod", () => {
  it("maps content spellings", () => {
    expect(parseMethod("explicit-euler")).toBe("euler");
    expect(parseMethod("semi-implicit-euler")).toBe("semi-implicit");
    expect(parseMethod("RK4")).toBe("rk4");
    expect(parseMethod("symplectic")).toBe("symplectic");
    expect(parseMethod("nope")).toBeNull();
  });
});

describe("ChainSim", () => {
  it("energy starts above rest and drift starts at 0", () => {
    const sim = run("rk4", 0);
    expect(sim.E0).toBeGreaterThan(0);
    expect(sim.driftPct()).toBeCloseTo(0);
  });

  it("explicit Euler gains energy, RK4 and symplectic stay close", () => {
    const euler = run("euler", 2);
    const rk4 = run("rk4", 2);
    const symp = run("symplectic", 2);
    expect(euler.driftPct()).toBeGreaterThan(0.3);
    expect(euler.driftPct()).toBeGreaterThan(Math.abs(symp.driftPct()));
    expect(Math.abs(rk4.driftPct())).toBeLessThan(0.05);
    expect(Math.abs(symp.driftPct())).toBeLessThan(0.5);
  });

  it("flags divergence instead of producing NaN", () => {
    const sim = run("euler", 3, 0.05);
    expect(sim.diverged || Math.abs(sim.driftPct()) > 10).toBe(true);
  });

  it("payload change rebases the energy reference", () => {
    const m = planar3RModel();
    const sim = new ChainSim(m, [0, 0, 0], "symplectic", { Urest: potentialEnergy(m, [-Math.PI / 2, 0, 0]) });
    for (let k = 0; k < 200; k++) sim.step(1e-3);
    sim.setModel(withPayload(m, 1));
    expect(sim.driftPct()).toBeCloseTo(0);
  });
});

describe("PeriodMeter", () => {
  it("measures the period of a sine velocity", () => {
    const m = new PeriodMeter();
    for (let k = 0; k <= 5000; k++) {
      const t = k * 1e-3;
      m.update(t, Math.cos(2 * Math.PI * 0.5 * t));
    }
    expect(m.period).toBeCloseTo(2, 2);
  });
});
