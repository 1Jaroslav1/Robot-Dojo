import { describe, expect, it } from "vitest";
import {
  analyticJacobianZYX, chainFromDH, chainFromURDF, conditionNumber, det, eeVelocity, finiteDifferenceJacobian,
  forceEllipsoid, geometricJacobian, jacobianDot, jacobianDotFD, manipulability, matVec, maxAbsDiff,
  mulberry32, norm, numericJacobian, panda, planar2R, planar2RJacobian, planar3R, positionJacobian,
  randomConfiguration, rotationJacobian, rowsOf, rotmatToEulerZYX, rotationOf, fkPose, smallestSingularValue,
  svd, ur5, velocityEllipsoid, eulerZYXToRotmat, translationOf,
} from "../../src/kin";
import ur5Fixture from "../fixtures/kin/ur5_fk.json";
import pandaFixture from "../fixtures/kin/panda_fk.json";
import { expectMatClose, randomVec } from "./helpers";

const deg = Math.PI / 180;

describe("planar 2R Jacobian", () => {
  it("J at q = (0, 90°), l = 1 is [[−1, −1], [1, 0]] (T2.1 L1)", () => {
    const J = positionJacobian(planar2R(), [0, 90 * deg]);
    expectMatClose(rowsOf(J, 0, 2), [[-1, -1], [1, 0]], 1e-15);
    expectMatClose(planar2RJacobian([0, 90 * deg]), [[-1, -1], [1, 0]], 1e-15);
    // planar arm: z row and the ω_x, ω_y rows vanish; ω_z row is [1, 1]
    const J6 = geometricJacobian(planar2R(), [0, 90 * deg]);
    expectMatClose([J6[2], J6[3], J6[4], J6[5]], [[0, 0], [0, 0], [0, 0], [1, 1]], 1e-15);
  });
  it("det J = l1·l2·sin q2, singular at q2 = 0, π", () => {
    const rng = mulberry32(8);
    for (let k = 0; k < 50; k++) {
      const q = randomVec(rng, 2, Math.PI);
      const [l1, l2] = [0.5 + rng(), 0.5 + rng()];
      const J = rowsOf(positionJacobian(planar2R(l1, l2), q), 0, 2);
      expect(det(J)).toBeCloseTo(l1 * l2 * Math.sin(q[1]), 13);
      expectMatClose(J, planar2RJacobian(q, l1, l2), 1e-14);
      expect(manipulability(J)).toBeCloseTo(Math.abs(l1 * l2 * Math.sin(q[1])), 13);
    }
    for (const q2 of [0, Math.PI]) {
      const J = rowsOf(positionJacobian(planar2R(), [0.3, q2]), 0, 2);
      expect(Math.abs(det(J))).toBeLessThan(1e-15);
      expect(smallestSingularValue(J)).toBeLessThan(1e-15);
      expect(conditionNumber(J)).toBeGreaterThan(1e15);
    }
    expect(conditionNumber([[1, 0], [0, 0]])).toBe(Infinity);
  });
});

describe("geometric Jacobian vs finite differences of FK (< 1e-6)", () => {
  for (const [name, chain] of [["UR5", ur5()], ["Panda", panda()], ["3R", planar3R()]] as const) {
    it(name, () => {
      const rng = mulberry32(31);
      for (let k = 0; k < 50; k++) {
        const q = randomConfiguration(chain, rng);
        const J = geometricJacobian(chain, q);
        expect(maxAbsDiff(J, finiteDifferenceJacobian(chain, q))).toBeLessThan(1e-6);
      }
    });
  }
  it("position Jacobian matches the sympy-differentiated fixtures", () => {
    for (const [chain, fx] of [[ur5(), ur5Fixture], [panda(), pandaFixture]] as const) {
      for (const c of fx.cases) expectMatClose(positionJacobian(chain, c.q), c.Jp, 1e-12);
    }
  });
  it("prismatic column and rotation rows", () => {
    const rp = chainFromDH("RP", [
      { a: 0, alpha: -Math.PI / 2, d: 0 },
      { a: 0.1, alpha: 0, d: 0.2, type: "prismatic" },
    ]);
    const q = [0.4, 0.3];
    const J = geometricJacobian(rp, q);
    expect(maxAbsDiff(J, finiteDifferenceJacobian(rp, q))).toBeLessThan(1e-8);
    expect([J[3][1], J[4][1], J[5][1]]).toEqual([0, 0, 0]);
    expectMatClose(rotationJacobian(rp, q), rowsOf(J, 3, 6), 0);
  });
  it("numericJacobian of a generic map", () => {
    const f = (x: number[]) => [x[0] * x[1], Math.sin(x[0])];
    expectMatClose(numericJacobian(f, [0.3, 2]), [[2, 0.3], [Math.cos(0.3), 0]], 1e-9);
  });
  it("eeVelocity = J q̇", () => {
    const c = ur5();
    const q = c.home!;
    const qd = [0.1, -0.2, 0.3, 0.1, 0, 0.5];
    expect(eeVelocity(c, q, qd)).toEqual(matVec(geometricJacobian(c, q), qd));
  });
});

describe("analytic Jacobian (ZYX)", () => {
  it("matches FD of [p; χ(q)] away from the Euler singularity", () => {
    const c = ur5();
    const rng = mulberry32(12);
    let tested = 0;
    for (let k = 0; k < 40; k++) {
      const q = randomConfiguration(c, rng);
      const chi = rotmatToEulerZYX(rotationOf(fkPose(c, q)));
      if (Math.abs(Math.cos(chi[1])) < 0.2 || Math.abs(Math.abs(chi[0]) - Math.PI) < 0.2 || Math.abs(Math.abs(chi[2]) - Math.PI) < 0.2) continue;
      const f = (x: number[]) => {
        const T = fkPose(c, x);
        return [...translationOf(T), ...rotmatToEulerZYX(rotationOf(T))];
      };
      expect(maxAbsDiff(analyticJacobianZYX(c, q), numericJacobian(f, q))).toBeLessThan(1e-6);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });
  it("fails (throws) at pitch ±90°", () => {
    // single revolute about y, rotated to pitch 90°
    const c = chainFromURDF("pitch", [{ axis: [0, 1, 0] }]);
    expect(() => analyticJacobianZYX(c, [Math.PI / 2])).toThrow(/singular/);
    expect(rotmatToEulerZYX(eulerZYXToRotmat([0, Math.PI / 2, 0]))[1]).toBeCloseTo(Math.PI / 2, 12);
  });
});

describe("Jacobian time derivative", () => {
  for (const [name, chain] of [["UR5", ur5()], ["Panda", panda()]] as const) {
    it(`${name}: analytic J̇ matches FD`, () => {
      const rng = mulberry32(44);
      for (let k = 0; k < 30; k++) {
        const q = randomConfiguration(chain, rng);
        const qd = randomVec(rng, q.length, 1.5);
        expect(maxAbsDiff(jacobianDot(chain, q, qd), jacobianDotFD(chain, q, qd))).toBeLessThan(1e-6);
      }
    });
  }
  it("with prismatic joints", () => {
    const c = chainFromURDF("RPR", [
      { axis: [0, 0, 1] },
      { type: "prismatic", xyz: [0.3, 0, 0], rpy: [0.4, 0, 0], axis: [1, 0, 0] },
      { xyz: [0, 0.2, 0], axis: [0, 1, 0] },
    ]);
    const q = [0.3, 0.2, -0.5];
    const qd = [0.7, -0.4, 1.1];
    expect(maxAbsDiff(geometricJacobian(c, q), finiteDifferenceJacobian(c, q))).toBeLessThan(1e-8);
    expect(maxAbsDiff(jacobianDot(c, q, qd), jacobianDotFD(c, q, qd))).toBeLessThan(1e-6);
  });
});

describe("manipulability and ellipsoids", () => {
  it("w = √det(JJᵀ) = Π σ_i; 0 for tall J", () => {
    const c = panda();
    const J = geometricJacobian(c, c.home!);
    const S = svd(J).S;
    expect(manipulability(J)).toBeCloseTo(S.reduce((a, b) => a * b, 1), 12);
    expect(manipulability([[1], [0], [0]])).toBe(0);
  });
  it("velocity and force ellipsoid axes come from the SVD", () => {
    const J = rowsOf(positionJacobian(planar2R(), [0.2, 1.1]), 0, 2);
    const v = velocityEllipsoid(J);
    const f = forceEllipsoid(J);
    for (let k = 0; k < 2; k++) {
      expect(norm(v.directions[k])).toBeCloseTo(1, 14);
      expect(norm(v.axes[k])).toBeCloseTo(v.radii[k], 14);
      expect(f.radii[k] * v.radii[k]).toBeCloseTo(1, 12);
    }
    // the major axis is the image of the leading right singular vector
    const { V, S } = svd(J);
    const img = matVec(J, V.map((r) => r[0]));
    expect(norm(img)).toBeCloseTo(S[0], 12);
    const sing = forceEllipsoid(rowsOf(positionJacobian(planar2R(), [0.2, 0]), 0, 2));
    expect(sing.radii[1]).toBeGreaterThan(1e12);
    expect(forceEllipsoid([[1, 0], [0, 0]]).radii[1]).toBe(Infinity);
  });
  it("UR5 elbow singularity (q3 = 0) shows as σ_min → 0", () => {
    const c = ur5();
    const q = [0.3, -1.0, 0, -1.2, 1.1, 0.2];
    expect(smallestSingularValue(geometricJacobian(c, q))).toBeLessThan(1e-10);
    const q2 = [0.3, -1.0, 1.0, -1.2, 1.1, 0.2];
    expect(smallestSingularValue(geometricJacobian(c, q2))).toBeGreaterThan(1e-3);
    // wrist singularity: q5 = 0
    expect(smallestSingularValue(geometricJacobian(c, [0.3, -1.0, 1.0, -1.2, 0, 0.2]))).toBeLessThan(1e-10);
  });
});
