import { describe, expect, it } from "vitest";
import { FreeBodySim } from "./free-body-sim";

function run(axis: "minor" | "intermediate" | "major", seconds = 10) {
  const sim = new FreeBodySim({ spin: 10, perturbation: 0.01, axis, method: "rk4" });
  for (let k = 0; k < seconds * 1000; k++) sim.step(1e-3);
  return sim;
}

describe("FreeBodySim (T-handle)", () => {
  it("flips when spun about the intermediate axis and conserves |L| and energy with RK4", () => {
    const sim = run("intermediate");
    expect(sim.flips).toBeGreaterThanOrEqual(2);
    expect(Math.abs(sim.Lnorm() - sim.L0) / sim.L0).toBeLessThan(1e-4);
    expect(Math.abs(sim.energy() - sim.E0) / sim.E0).toBeLessThan(1e-4);
  });

  it("is stable about the minor and major axes", () => {
    expect(run("minor").flips).toBe(0);
    expect(run("major").flips).toBe(0);
  });
});
