import { describe, expect, it } from "vitest";
import { fk, taskPriority, translationOf } from "@robot-dojo/rd-core/src/kin";
import { mergeState } from "@/shared/lab/url-state";
import { ARM_DEFAULTS, armMetrics, armParamsToState, buildTasks, ellipsePoints, homeOf, linePoint, makeChain, manipulabilityMap, normalizeArmMode, normalizeRobot, oscillate, projectOnLine, robotDefaults, robotsFor, trajectoryRef, validateArmState } from "./model";

describe("arm-lab params", () => {
  it("maps every lesson widget preset", () => {
    expect(normalizeArmMode("forward-kinematics")).toBe("fk");
    expect(normalizeArmMode("inverse-differential")).toBe("ik-dls");
    expect(normalizeArmMode("trajectory-tracking")).toBe("trajectory");
    expect(normalizeArmMode("redundancy")).toBe("redundancy");
    expect(normalizeRobot("ur5-like")).toBe("ur5");
    expect(normalizeRobot("6dof")).toBe("ur5");
    expect(normalizeRobot("7dof")).toBe("7dof");
    expect(robotsFor("fk", ["2R", "3R", "ur5-like"])).toEqual(["2R", "3R", "ur5"]);
    const m1 = validateArmState(mergeState(ARM_DEFAULTS, armParamsToState({ mode: "forward-kinematics", robots: ["6dof"], showAllFrames: true })));
    expect(m1.robot).toBe("ur5");
    expect(m1.q).toHaveLength(6);
    const red = validateArmState(mergeState(ARM_DEFAULTS, armParamsToState({ mode: "redundancy", robot: "7dof", trajectory: "figure-8" })));
    expect(red.robot).toBe("7dof");
    expect(red.q).toHaveLength(7);
    expect(red.animateTarget).toBe(true);
    const hero = validateArmState(mergeState(ARM_DEFAULTS, armParamsToState({ mode: "fk", robot: "ur5", hero: true })));
    expect(hero.mode).toBe("hero");
    expect(hero.robot).toBe("ur5");
  });

  it("default pose is the 2R home pose", () => {
    expect(ARM_DEFAULTS.q).toEqual([0.4, 1.3]);
    expect(ARM_DEFAULTS.q).toEqual(robotDefaults("2R", [1, 1], [1, 0.8, 0.5]).q);
  });

  it("validate repairs joint vectors for the robot", () => {
    const s = validateArmState({ ...ARM_DEFAULTS, robot: "3R", q: [0, 1], stack: ["ee", "ee", "x"] });
    expect(s.q).toHaveLength(3);
    expect(s.stack).toEqual(["ee", "elbow", "posture"]);
  });
});

describe("arm-lab helpers", () => {
  it("2R metrics: det J = l1 l2 sin q2, w = |det J|", () => {
    const chain = makeChain("2R", [1, 0.7], ARM_DEFAULTS.l3);
    const m = armMetrics("2R", chain, [0.3, 1.1]);
    expect(m.detJ).toBeCloseTo(0.7 * Math.sin(1.1), 9);
    expect(m.w).toBeCloseTo(Math.abs(m.detJ), 9);
    expect(armMetrics("2R", chain, [0.3, 0]).sigmaMin).toBeLessThan(1e-9);
  });

  it("heatmap is zero on the q2 = 0 line for 2R", () => {
    const chain = makeChain("2R", [1, 1], ARM_DEFAULTS.l3);
    const n = 36;
    const map = manipulabilityMap("2R", chain, [1, 1], n);
    // iy for q2 ≈ 0: centre row; values small there and maximal near ±90°
    const row0 = Math.floor(n / 2);
    const rowMax = Math.floor((n * 3) / 4);
    expect(map.values[row0 * n]).toBeLessThan(map.values[rowMax * n]);
    expect(map.values[rowMax * n]).toBeCloseTo(1, 1);
  });

  it("line, oscillation and trajectory helpers", () => {
    const line = [0, 0, 2, 0];
    expect(linePoint(line, 0.5).p).toEqual([1, 0, 0]);
    expect(projectOnLine(line, [5, 3])).toBe(1);
    expect(projectOnLine(line, [0.5, 3])).toBeCloseTo(0.25, 12);
    expect(oscillate(0, 4).s).toBe(0);
    expect(oscillate(2, 4).s).toBeCloseTo(1, 12);
    const c = trajectoryRef("circle", [1, 0.5, 0], 0.4, 2, 0, true);
    expect(c.p).toEqual([1.4, 0.5, 0]);
    expect(c.v[1]).toBeCloseTo(0.8, 12);
    const f8 = trajectoryRef("figure-8", [0.1, 0.2, 0.3], 0.1, 1, 0.5, false);
    expect(f8.p[0]).toBe(0.1);
    const e = ellipsePoints([0, 0, 0], [[1, 0], [0, 1]], [2, 1], 4);
    expect(e[0]).toEqual([2, 0, 0]);
    expect(e[1][1]).toBeCloseTo(1, 12);
  });

  it("robot defaults put targets on the arm", () => {
    for (const r of ["2R", "3R", "ur5", "7dof"] as const) {
      const d = robotDefaults(r, [1, 1], [1, 0.8, 0.5]);
      const chain = makeChain(r, [1, 1], [1, 0.8, 0.5]);
      const p = translationOf(fk(chain, d.q as number[]).ee);
      expect(Math.hypot(p[0] - d.target![0], p[1] - d.target![1], p[2] - d.target![2])).toBeLessThan(1e-3);
    }
  });

  it("task stack drives the 7-DoF arm towards the target", () => {
    const chain = makeChain("7dof", [1, 1], [1, 0.8, 0.5]);
    let q = homeOf(chain);
    const p0 = translationOf(fk(chain, q).ee);
    const target = [p0[0] + 0.05, p0[1] - 0.05, p0[2] + 0.03];
    for (let k = 0; k < 400; k++) {
      const { tasks } = buildTasks("7dof", chain, q, ["ee", "elbow", "posture"], { position: target, elbowHeight: 0.6, qHome: homeOf(chain), gain: 10 });
      const qd = taskPriority(tasks).qdot;
      q = q.map((v, i) => v + 0.004 * qd[i]);
    }
    const p = translationOf(fk(chain, q).ee);
    expect(Math.hypot(p[0] - target[0], p[1] - target[1], p[2] - target[2])).toBeLessThan(2e-3);
  });
});
