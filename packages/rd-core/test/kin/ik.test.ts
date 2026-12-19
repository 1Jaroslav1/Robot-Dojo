import { describe, expect, it } from "vitest";
import {
  adaptiveDamping, adaptiveDampingFor, chainFromURDF, dlsStep, eePosition, fk, fkPose,
  frameJacobian, geometricJacobian, ik2R, ikSolve, jointLimitAvoidanceVelocity, jointLimitCostGradient,
  kinematicControlStep, matVec, mulberry32, norm, nullSpaceStep, orientationErrorQuat, orientationErrorRotvec,
  panda, pinvStep, planar2R, planar2RFK, poseError, positionJacobian, quatFromAngleAxis, randomConfiguration,
  rotationOf, rotationError, rotmatToQuat, rotZ, rotX, rowsOf, scaleToVelocityLimits, taskPriority,
  translationOf, ur5, withinLimits, mat3Mul, expSO3, makeT,
} from "../../src/kin";
import { expectVecClose, randomVec } from "./helpers";

const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);

describe("analytic 2R IK", () => {
  it("returns both solutions, both reach the target, elbow up has q2 < 0", () => {
    const rng = mulberry32(21);
    for (let k = 0; k < 100; k++) {
      const qTrue = [randomVec(rng, 1, Math.PI)[0], 0.1 + rng() * 2.9];
      const [x, y] = planar2RFK(qTrue, 1, 0.6);
      const s = ik2R(x, y, 1, 0.6)!;
      expectVecClose(planar2RFK(s.elbowUp, 1, 0.6), [x, y], 1e-12);
      expectVecClose(planar2RFK(s.elbowDown, 1, 0.6), [x, y], 1e-12);
      expect(s.elbowUp[1]).toBeLessThanOrEqual(0);
      expect(s.elbowDown[1]).toBeCloseTo(qTrue[1], 10);
    }
  });
  it("target (1, 1) for l = 1 gives q = (0, 90°) and (90°, −90°)", () => {
    const s = ik2R(1, 1)!;
    expectVecClose(s.elbowDown, [0, Math.PI / 2], 1e-15);
    expectVecClose(s.elbowUp, [Math.PI / 2, -Math.PI / 2], 1e-15);
  });
  it("unreachable targets return null; boundary is reachable", () => {
    expect(ik2R(2.5, 0)).toBeNull();
    expect(ik2R(0, 0, 1, 0.5)).toBeNull();
    expectVecClose(ik2R(2, 0)!.elbowUp, [0, 0], 1e-15);
  });
});

describe("orientation errors", () => {
  it("rotation-vector error drives C to C_d: exp(e)·C = C_d", () => {
    const C = rotX(0.4);
    const Cd = mat3Mul(rotZ(1.0), rotX(0.9));
    const e = orientationErrorRotvec(Cd, C);
    expect(rotationError(mat3Mul(expSO3(e), C), Cd)).toBeLessThan(1e-14);
  });
  it("quaternion error ≈ rotvec error for small errors and has the right direction", () => {
    const C = rotX(0.4);
    const Cd = mat3Mul(expSO3([1e-4, -2e-4, 3e-4]), C);
    const eq = orientationErrorQuat(rotmatToQuat(Cd), rotmatToQuat(C));
    expectVecClose(eq, orientationErrorRotvec(Cd, C), 1e-11);
    // 90° about z: 2·sin(45°) = √2 along z; sign independent of the q / −q choice
    const e90 = orientationErrorQuat(quatFromAngleAxis(Math.PI / 2, [0, 0, 1]), [-1, 0, 0, 0]);
    expectVecClose(e90, [0, 0, Math.SQRT2], 1e-15);
  });
  it("poseError stacks position and orientation", () => {
    const e = poseError(makeT(rotZ(0.5), [1, 2, 3]), makeT(rotZ(0.2), [1, 1, 1]));
    expectVecClose(e, [0, 1, 2, 0, 0, 0.3], 1e-15);
  });
});

describe("iterative IK", () => {
  it("UR5 full pose: converges on ≥ 95% of 200 random reachable targets in < 100 iterations", () => {
    const c = ur5();
    const rng = mulberry32(2024);
    let ok = 0;
    let maxIt = 0;
    for (let k = 0; k < 200; k++) {
      const qTrue = randomConfiguration(c, rng);
      const T = fkPose(c, qTrue);
      const q0 = c.home!;
      const r = ikSolve(c, T, q0, { maxIterations: 99 });
      if (r.converged) {
        ok++;
        maxIt = Math.max(maxIt, r.iterations);
        const Tr = fkPose(c, r.q);
        expect(norm(sub(translationOf(Tr), translationOf(T)))).toBeLessThan(1e-6);
        expect(rotationError(rotationOf(Tr), rotationOf(T))).toBeLessThan(1e-6);
      }
    }
    expect(ok / 200).toBeGreaterThanOrEqual(0.95);
    expect(maxIt).toBeLessThan(100);
  });
  it("Panda position-only from home, respecting joint limits", () => {
    const c = panda();
    const rng = mulberry32(77);
    let ok = 0;
    for (let k = 0; k < 50; k++) {
      const qTrue = randomConfiguration(c, rng);
      const r = ikSolve(c, { position: eePosition(c, qTrue) }, c.home!);
      expect(withinLimits(c, r.q)).toBe(true);
      expect(r.orientationError).toBe(0);
      if (r.converged) ok++;
    }
    expect(ok / 50).toBeGreaterThanOrEqual(0.95);
  });
  it("reports non-convergence for unreachable targets and validates input", () => {
    const c = planar2R();
    const r = ikSolve(c, { position: [3, 0, 0] }, [0.1, 0.1], { maxIterations: 50 });
    expect(r.converged).toBe(false);
    expect(r.iterations).toBe(50);
    expect(r.positionError).toBeLessThan(1.01); // best iterate is returned
    expect(r.restarts).toBeGreaterThan(0);
    const noRestart = ikSolve(c, { position: [3, 0, 0] }, [0.1, 0.1], { maxIterations: 50, restarts: false });
    expect(noRestart.restarts).toBe(0);
    expect(noRestart.converged).toBe(false);
    expect(noRestart.positionError).toBeCloseTo(1, 4); // closest reachable point is at distance 1
    expect(() => ikSolve(c, { position: [1, 0, 0] }, [0, 0], { mode: "pose" })).toThrow();
    const fixed = ikSolve(c, { position: [1, 1, 0] }, [0.1, 1.2], { adaptive: false, lambda: 0.01, clampLimits: false });
    expect(fixed.converged).toBe(true);
  });
});

describe("inverse differential kinematics", () => {
  it("near a singularity DLS keeps joint rates bounded, pinv blows up", () => {
    const J = rowsOf(positionJacobian(planar2R(), [0.3, 1e-4]), 0, 2);
    const xd = [-1, 0.5]; // has a component along the singular direction
    const qPinv = pinvStep(J, xd);
    const qDls = dlsStep(J, xd, 0.05);
    expect(norm(qPinv)).toBeGreaterThan(1e3);
    expect(norm(qDls)).toBeLessThan(30);
    // away from the singularity both agree with the exact inverse
    const J2 = rowsOf(positionJacobian(planar2R(), [0.3, 1.2]), 0, 2);
    expectVecClose(matVec(J2, pinvStep(J2, xd)), xd, 1e-13);
    expect(norm(sub(matVec(J2, dlsStep(J2, xd, 1e-3)), xd))).toBeLessThan(1e-5);
  });
  it("adaptive damping: 0 outside the singular region, λ_max at σ = 0", () => {
    expect(adaptiveDamping(0.2, 0.1, 0.05)).toBe(0);
    expect(adaptiveDamping(0, 0.1, 0.05)).toBe(0.1);
    const l = adaptiveDamping(0.025, 0.1, 0.05);
    expect(l).toBeCloseTo(0.1 * Math.sqrt(0.75), 15);
    const J = rowsOf(positionJacobian(planar2R(), [0.3, 0]), 0, 2);
    expect(adaptiveDampingFor(J)).toBeCloseTo(0.1, 12);
  });
  it("velocity-limit rescaling preserves the task direction", () => {
    const c = ur5();
    const q = [0.3, -1.0, 1.0, -1.2, 1.1, 0.2];
    const J = geometricJacobian(c, q);
    const xd = [0.5, -0.2, 0.3, 0.1, 0.2, -0.4];
    const qd = pinvStep(J, xd);
    const { qdot, scale } = scaleToVelocityLimits(qd, qd.map(() => 0.1));
    expect(Math.max(...qdot.map(Math.abs))).toBeCloseTo(0.1, 14);
    expect(scale).toBeLessThan(1);
    expectVecClose(matVec(J, qdot), xd.map((v) => v * scale), 1e-12);
    expect(scaleToVelocityLimits([0.01, 0.02], [1, Infinity]).scale).toBe(1);
  });
});

describe("redundancy", () => {
  const c = panda();
  const rng = mulberry32(13);
  it("null-space motion keeps the EE fixed (‖J q̇‖ < 1e-9)", () => {
    for (let k = 0; k < 50; k++) {
      const q = randomConfiguration(c, rng);
      const J = geometricJacobian(c, q);
      const q0d = randomVec(rng, 7, 2);
      const qd = nullSpaceStep(J, [0, 0, 0, 0, 0, 0], q0d);
      expect(norm(matVec(J, qd))).toBeLessThan(1e-9);
      // with a task velocity the task is met exactly
      const xd = randomVec(rng, 6);
      expectVecClose(matVec(J, nullSpaceStep(J, xd, q0d)), xd, 1e-9);
      // damped version: J(I − J*J) = λ²(JJᵀ+λ²I)⁻¹J has singular values λ²σ/(σ²+λ²) ≤ λ/2
      const lam = 1e-3;
      expect(norm(matVec(J, nullSpaceStep(J, [0, 0, 0, 0, 0, 0], q0d, lam)))).toBeLessThanOrEqual((lam / 2) * norm(q0d) + 1e-12);
    }
  });
  it("joint-limit avoidance in the null space moves joints toward mid-range without moving the EE", () => {
    let q = [2.4, 1.0, -2.4, -0.5, 2.2, 3.2, -2.4]; // inside the limits, several joints close to them
    expect(withinLimits(c, q)).toBe(true);
    const T0 = fkPose(c, q);
    const H = (x: number[]) =>
      x.reduce((s, v, i) => {
        const l = c.joints[i].limit!;
        return s + ((v - (l.lower + l.upper) / 2) / (l.upper - l.lower)) ** 2 / (2 * x.length);
      }, 0);
    // the gradient helper is the gradient of H
    const g = jointLimitCostGradient(c, q);
    const h = 1e-6;
    g.forEach((gi, i) => {
      const qp = q.slice(), qm = q.slice();
      qp[i] += h; qm[i] -= h;
      expect(gi).toBeCloseTo((H(qp) - H(qm)) / (2 * h), 9);
    });
    const H0 = H(q);
    for (let k = 0; k < 2000; k++) {
      const f = fk(c, q);
      const J = geometricJacobian(c, q, f);
      // small feedback keeps the EE pinned against integration drift
      const e = poseError(T0, f.ee).map((v) => v * 10);
      const qd = nullSpaceStep(J, e, jointLimitAvoidanceVelocity(c, q, 200));
      q = q.map((v, i) => v + 0.005 * qd[i]);
    }
    // only a 1-D null space (7 − 6): the cost must fall noticeably, never rise
    expect(H(q)).toBeLessThan(0.9 * H0);
    expect(withinLimits(c, q)).toBe(true);
    const T1 = fkPose(c, q);
    expect(norm(sub(translationOf(T1), translationOf(T0)))).toBeLessThan(1e-6);
    expect(rotationError(rotationOf(T1), rotationOf(T0))).toBeLessThan(1e-6);
    const free = chainFromURDF("free", [{}]);
    expect(jointLimitCostGradient(free, [1])).toEqual([0]);
  });
  it("task priority (pose > elbow > posture) is strict", () => {
    for (let k = 0; k < 30; k++) {
      const q = randomConfiguration(c, rng);
      const J1 = geometricJacobian(c, q);
      const J2 = rowsOf(frameJacobian(c, q, 4), 0, 3); // elbow (frame 4) position
      const J3 = [[1, 0, 0, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0, 0]].map((r) => r.slice()); // posture of joints 1 and 3
      const x1 = randomVec(rng, 6);
      const x2 = randomVec(rng, 3);
      const x3 = randomVec(rng, 2);
      const r = taskPriority([{ J: J1, xdot: x1 }, { J: J2, xdot: x2 }, { J: J3, xdot: x3 }]);
      // strictness to machine precision, scaled by |q̇| (near-singular secondary tasks give large q̇)
      const tol = (qd: number[]) => 1e-11 * (1 + norm(qd));
      // top task exact
      expectVecClose(matVec(J1, r.qdot), x1, tol(r.qdot));
      // changing a lower task never changes the higher ones
      const r2 = taskPriority([{ J: J1, xdot: x1 }, { J: J2, xdot: x2 }, { J: J3, xdot: randomVec(rng, 2, 5) }]);
      expectVecClose(matVec(J1, r2.qdot), x1, tol(r2.qdot));
      expectVecClose(matVec(J2, r2.qdot), matVec(J2, r.qdot), tol(r2.qdot) + tol(r.qdot));
      const r3 = taskPriority([{ J: J1, xdot: x1 }, { J: J2, xdot: randomVec(rng, 3, 5) }]);
      expectVecClose(matVec(J1, r3.qdot), x1, tol(r3.qdot));
      // 6 + 3 > 7: the elbow task can be met only in the 1-D null space of the pose task
      expect(r.nullProjector.flat().every((v) => Math.abs(v) < 1e-9)).toBe(true);
      // damped variant still respects the top task closely
      const rd = taskPriority([{ J: J1, xdot: x1 }, { J: J2, xdot: x2 }], 1e-6);
      expect(norm(sub(matVec(J1, rd.qdot), x1))).toBeLessThan(1e-4);
    }
    expect(() => taskPriority([])).toThrow();
  });
  it("frameJacobian: last frame equals the geometric Jacobian, base frame is zero, range checked", () => {
    const q = c.home!;
    const Jn = frameJacobian(c, q, 7, [0, 0, 0.107]);
    const J = geometricJacobian(c, q);
    expect(Jn.every((r, i) => r.every((v, j) => Math.abs(v - J[i][j]) < 1e-14))).toBe(true);
    expect(frameJacobian(c, q, 0).flat().every((v) => v === 0)).toBe(true);
    expect(() => frameJacobian(c, q, 8)).toThrow();
    const pr = chainFromURDF("P", [{ type: "prismatic", axis: [1, 0, 0] }]);
    expect(frameJacobian(pr, [0], 1).map((r) => r[0])).toEqual([1, 0, 0, 0, 0, 0]);
  });
});

describe("kinematic trajectory control", () => {
  it("UR5 tracks a circle with error < 1 mm (position only, 1 kHz)", () => {
    const c = ur5();
    const center = [0.4, 0.2, 0.3];
    const R = 0.1;
    const w = 2 * Math.PI * 0.5;
    const xd = (t: number) => [center[0] + R * Math.cos(w * t), center[1] + R * Math.sin(w * t), center[2]];
    const vd = (t: number) => [-R * w * Math.sin(w * t), R * w * Math.cos(w * t), 0];
    const start = ikSolve(c, { position: xd(0) }, [0, -1.2, 1.5, -1.5, -1.5, 0]);
    expect(start.converged).toBe(true);
    let q = start.q;
    const dt = 1e-3;
    let maxErr = 0;
    for (let k = 0; k <= 2000; k++) {
      const t = k * dt;
      const r = kinematicControlStep(c, q, { position: xd(t), linearVelocity: vd(t) }, { gain: 20, dt });
      maxErr = Math.max(maxErr, norm(r.error));
      q = r.q;
    }
    expect(maxErr).toBeLessThan(1e-3);
  });
  it("full pose tracking converges to a fixed pose; velocity limits are respected", () => {
    const c = panda();
    const target = fkPose(c, [0.2, -0.5, 0.1, -2.0, 0.1, 1.6, 0.6]);
    let q = c.home!;
    let last = Infinity;
    for (let k = 0; k < 3000; k++) {
      const r = kinematicControlStep(
        c,
        q,
        { position: translationOf(target), rotation: rotationOf(target), angularVelocity: [0, 0, 0] },
        { gain: [5, 5], dt: 2e-3, lambda: 1e-3 },
      );
      r.qdot.forEach((v, i) => expect(Math.abs(v)).toBeLessThanOrEqual(c.joints[i].limit!.velocity! + 1e-12));
      q = r.q;
      last = norm(r.error);
    }
    expect(last).toBeLessThan(1e-6);
    const r = kinematicControlStep(c, c.home!, { position: [0.8, 0.5, 0.2] }, { gain: 100, velocityLimits: c.joints.map(() => 0.05) });
    expect(r.scale).toBeLessThan(1);
    expect(Math.max(...r.qdot.map(Math.abs))).toBeCloseTo(0.05, 14);
  });
});
