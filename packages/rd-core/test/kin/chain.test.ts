import { describe, expect, it } from "vitest";
import {
  PANDA_MDH, UR5_DH, chainFromDH, chainFromURDF, clampToLimits, dof, eePosition, fk, fkPose, identity,
  jointLimits, mulberry32, panda, planar2R, planar2RFK, planar3R, planar3RFK, randomConfiguration,
  randomUniform, robotPreset, rotationError, rotationOf, rotZ, sampleWorkspace, translationOf, ur5,
  withinLimits, norm, transl, makeT, rotY, mat4Mul,
} from "../../src/kin";
import ur5Fixture from "../fixtures/kin/ur5_fk.json";
import pandaFixture from "../fixtures/kin/panda_fk.json";
import { expectMatClose, expectVecClose, randomVec } from "./helpers";

const deg = Math.PI / 180;

describe("planar arms", () => {
  it("2R FK at q = (0, 90°), l = 1 → (1, 1) (T1.4 L1)", () => {
    expectVecClose(planar2RFK([0, 90 * deg]), [1, 1], 1e-15);
    expectVecClose(eePosition(planar2R(), [0, 90 * deg]), [1, 1, 0], 1e-15);
  });
  it("generic FK matches closed forms for 2R and 3R, including orientation", () => {
    const rng = mulberry32(1);
    const c2 = planar2R(0.7, 0.4);
    const c3 = planar3R();
    for (let k = 0; k < 50; k++) {
      const q = randomVec(rng, 3, Math.PI);
      expectVecClose(eePosition(c2, q.slice(0, 2)).slice(0, 2), planar2RFK(q, 0.7, 0.4), 1e-14);
      const [x, y, phi] = planar3RFK(q);
      const T = fkPose(c3, q);
      expectVecClose(translationOf(T), [x, y, 0], 1e-14);
      expect(rotationError(rotationOf(T), rotZ(phi))).toBeLessThan(1e-14);
    }
  });
  it("2R workspace is the annulus |l1−l2| ≤ r ≤ l1+l2", () => {
    const { points, q } = sampleWorkspace(planar2R(1, 0.5), 2000, 42);
    expect(points.length).toBe(2000);
    expect(q.length).toBe(2000);
    const r = points.map((p) => norm(p));
    expect(Math.min(...r)).toBeGreaterThanOrEqual(0.5 - 1e-12);
    expect(Math.max(...r)).toBeLessThanOrEqual(1.5 + 1e-12);
    expect(Math.min(...r)).toBeLessThan(0.55);
    expect(Math.max(...r)).toBeGreaterThan(1.45);
  });
});

describe("UR5 (classic DH) against independent sympy fixtures", () => {
  const chain = ur5();
  it("table uses the official values", () => {
    expect(UR5_DH.map((r) => r.d)).toEqual([0.089159, 0, 0, 0.10915, 0.09465, 0.0823]);
    expect(UR5_DH.map((r) => r.a)).toEqual([0, -0.425, -0.39225, 0, 0, 0]);
    expect(dof(chain)).toBe(6);
  });
  it("FK matches 20 reference poses (pos < 1e-6 m, rot < 1e-6 rad; actually 1e-12)", () => {
    for (const c of ur5Fixture.cases) {
      const T = fkPose(chain, c.q);
      expect(norm(translationOf(T).map((v, i) => v - c.T[i][3]))).toBeLessThan(1e-12);
      expect(rotationError(rotationOf(T), rotationOf(c.T))).toBeLessThan(1e-12);
    }
  });
  it("zero configuration: EE at (−(a2+a3), −d4... ) per the UR5 zero pose", () => {
    // q = 0: x = a2 + a3, y = −(d4 + d6), z = d1 − d5
    expectVecClose(eePosition(chain, [0, 0, 0, 0, 0, 0]), [-0.81725, -0.19145, -0.005491], 1e-12);
  });
  it("frames: base, one per joint, EE = last frame without a tool", () => {
    const f = fk(chain, chain.home!);
    expect(f.frames.length).toBe(7);
    expect(f.jointFrames.length).toBe(6);
    expectMatClose(f.frames[0], identity(4), 0);
    expectMatClose(f.ee, f.frames[6], 0);
    expect(() => fk(chain, [0, 0])).toThrow(/expected 6/);
  });
});

describe("Panda (modified DH + flange)", () => {
  const chain = panda();
  it("FK matches 20 independent reference poses", () => {
    expect(PANDA_MDH.length).toBe(7);
    for (const c of pandaFixture.cases) {
      const T = fkPose(chain, c.q);
      expect(norm(translationOf(T).map((v, i) => v - c.T[i][3]))).toBeLessThan(1e-12);
      expect(rotationError(rotationOf(T), rotationOf(c.T))).toBeLessThan(1e-12);
    }
  });
  it("joint limits: home inside, clamp and check", () => {
    expect(withinLimits(chain, chain.home!)).toBe(true);
    const bad = chain.home!.map(() => 10);
    expect(withinLimits(chain, bad)).toBe(false);
    const cl = clampToLimits(chain, bad);
    expect(withinLimits(chain, cl)).toBe(true);
    expect(cl[3]).toBe(-0.0698);
    expect(jointLimits(chain)[0].velocity).toBe(2.175);
  });
});

describe("URDF-lite and prismatic joints", () => {
  it("URDF-lite 2R equals the DH 2R", () => {
    const urdf = chainFromURDF("2R-urdf", [
      { axis: [0, 0, 1] },
      { xyz: [1, 0, 0], axis: [0, 0, 1] },
    ], { tool: transl(1, 0, 0) });
    const dh = planar2R();
    const rng = mulberry32(2);
    for (let k = 0; k < 20; k++) {
      const q = randomVec(rng, 2, Math.PI);
      expectMatClose(fkPose(urdf, q), fkPose(dh, q), 1e-14);
    }
    expect(jointLimits(urdf)[0]).toEqual({ lower: -Infinity, upper: Infinity });
  });
  it("URDF-lite with rpy origins and a non-z axis", () => {
    const c = chainFromURDF("tilted", [{ xyz: [0, 0, 0.5], rpy: [0, Math.PI / 2, 0], axis: [0, 0, 2] }]);
    // T = origin(xyz, rpy) · Rz(q) (axis is normalised)
    const T = fkPose(c, [0.3]);
    expectMatClose(T, mat4Mul(makeT(rotY(Math.PI / 2), [0, 0, 0.5]), makeT(rotZ(0.3))), 1e-15);
    const c2 = chainFromURDF("xaxis", [{ axis: [1, 0, 0] }]);
    expectMatClose(rotationOf(fkPose(c2, [0.4])), [[1, 0, 0], [0, Math.cos(0.4), -Math.sin(0.4)], [0, Math.sin(0.4), Math.cos(0.4)]], 1e-15);
  });
  it("prismatic joints translate along their axis (DH and URDF)", () => {
    const dh = chainFromDH("RP", [
      { a: 0, alpha: -Math.PI / 2, d: 0 },
      { a: 0, alpha: 0, d: 0.2, type: "prismatic" },
    ]);
    // α1 = −90° maps z1 onto +y0, so the prismatic joint moves the EE along +y0 at q1 = 0
    const p0 = eePosition(dh, [0, 0]);
    const p1 = eePosition(dh, [0, 0.5]);
    expectVecClose(p1.map((v, i) => v - p0[i]), [0, 0.5, 0], 1e-15);
    const ur = chainFromURDF("P", [{ type: "prismatic", axis: [0, 1, 0] }]);
    expectVecClose(eePosition(ur, [0.7]), [0, 0.7, 0], 1e-15);
  });
});

describe("presets and sampling", () => {
  it("robotPreset returns all four presets", () => {
    expect(["planar2R", "planar3R", "ur5", "panda"].map((n) => dof(robotPreset(n as never)))).toEqual([2, 3, 6, 7]);
  });
  it("mulberry32 is deterministic and in [0, 1)", () => {
    const a = mulberry32(123);
    const b = mulberry32(123);
    for (let k = 0; k < 1000; k++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
    const r = mulberry32(9);
    const v = randomUniform(r, 2, 3);
    expect(v >= 2 && v < 3).toBe(true);
  });
  it("random configurations respect limits; unlimited joints use [−π, π]", () => {
    const rng = mulberry32(4);
    const p = panda();
    for (let k = 0; k < 200; k++) expect(withinLimits(p, randomConfiguration(p, rng))).toBe(true);
    const free = chainFromURDF("free", [{}, {}]);
    const q = randomConfiguration(free, rng);
    expect(q.every((v) => Math.abs(v) <= Math.PI)).toBe(true);
    const s1 = sampleWorkspace(ur5(), 10, mulberry32(5));
    const s2 = sampleWorkspace(ur5(), 10, 5);
    expect(s1.points).toEqual(s2.points);
  });
});
