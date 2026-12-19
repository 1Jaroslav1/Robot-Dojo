import { describe, expect, it } from "vitest";
import { quadHoverSpeed, quadHoverThrust } from "@robot-dojo/rd-core";
import { DroneSim, GateTracker, WAYPOINT_SETS, WindModel, allocateTimes, raceTrajectory } from "./drone-sim";

function run(sim: DroneSim, seconds: number) {
  for (let k = 0; k < Math.round(seconds / 1e-3); k++) sim.step(1e-3);
  return sim;
}

describe("WindModel", () => {
  it("is reproducible for a seed and averages to the mean wind", () => {
    const a = new WindModel(3, 0, 7);
    const b = new WindModel(3, 0, 7);
    let sx = 0;
    const N = 60000;
    for (let k = 0; k < N; k++) {
      const va = a.update(1e-3);
      const vb = b.update(1e-3);
      expect(va[0]).toBe(vb[0]);
      sx += va[0];
    }
    expect(sx / N).toBeGreaterThan(2);
    expect(sx / N).toBeLessThan(4);
  });
});

describe("GateTracker", () => {
  it("passes a gate on a plane crossing near it and records the closest approach", () => {
    const g = new GateTracker([{ p: [0, 0, 1], n: [1, 0, 0] }]);
    for (let x = -1; x <= 1; x += 0.01) g.update([x, 0.05, 1]);
    expect(g.done).toBe(true);
    expect(g.errors[0]).toBeCloseTo(0.05, 2);
  });
  it("ignores crossings of the infinite plane far from the gate", () => {
    const g = new GateTracker([{ p: [0, 0, 1], n: [1, 0, 0] }]);
    for (let x = -1; x <= 1; x += 0.01) g.update([x, 3, 1]);
    expect(g.done).toBe(false);
  });
});

describe("allocateTimes", () => {
  it("scales with distance", () => {
    expect(allocateTimes([[0, 0, 0], [2, 0, 0]], 1)).toEqual([2]);
    expect(allocateTimes([[0, 0, 0], [0.1, 0, 0]], 1)).toEqual([0.5]);
  });
});

describe("DroneSim", () => {
  it("hovers with equal rotor speeds (mg/4 per rotor)", () => {
    const sim = run(new DroneSim({ mode: "rotors", seed: 1, windSpeed: 0, windHeading: 0 }), 1);
    sim.thrusts().forEach((f) => expect(f).toBeCloseTo(quadHoverThrust(), 3));
  });

  it("yaws when rotors 1 and 3 spin faster than 2 and 4 (pinned position)", () => {
    const sim = new DroneSim({ mode: "rotors", seed: 1, windSpeed: 0, windHeading: 0 });
    const h = quadHoverSpeed();
    sim.setRotors([h * 1.1, h * 0.9, h * 1.1, h * 0.9]);
    run(sim, 0.5);
    // rotors 1, 3 spin CCW: their drag torque on the body is clockwise (−z)
    expect(sim.x[12]).toBeLessThan(-0.1);
    expect(Math.abs(sim.x[10])).toBeLessThan(1e-6);
  });

  it("cascaded PID reaches its first waypoint in 3 m/s wind", () => {
    const sim = new DroneSim({ mode: "cascaded", seed: 3, windSpeed: 3, windHeading: 0, waypoints: [WAYPOINT_SETS.square[0]] });
    run(sim, 6);
    expect(sim.positionError()).toBeLessThan(0.3);
  });

  it("geometric controller recovers from an almost upside-down attitude", () => {
    const sim = new DroneSim({ mode: "geometric", seed: 1, windSpeed: 0, windHeading: 0 });
    sim.flip(0, (170 * Math.PI) / 180);
    run(sim, 6);
    expect(sim.attitudeError()).toBeLessThan(0.05);
    expect(sim.positionError()).toBeLessThan(0.2);
  });

  it("flies the race through all six gates", () => {
    const sim = new DroneSim({ mode: "race", seed: 1, windSpeed: 1, windHeading: 0.5, trajectory: raceTrajectory(2) });
    run(sim, sim.traj!.duration + 2);
    expect(sim.gates!.done).toBe(true);
    expect(sim.gates!.maxError()).toBeLessThan(0.15);
    expect(sim.collisions).toBe(0);
  });
});
