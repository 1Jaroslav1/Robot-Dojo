import { describe, expect, it } from "vitest";
import {
  E_zyx, angleAxisToRotmat, angularVelocityFromRotations, det, eulerXYZToRotmat, eulerZYXRateMatrix,
  eulerZYXRateMatrixInverse, eulerZYXToRotmat, expSO3, identity, integrateExpMap, integrateQuaternion,
  integrateRotationEuler, integrateRotationEulerOrtho, isEulerZYXSingular, isRotationMatrix, logSO3, mat3Mul,
  matmul, matVec, norm, orthogonalityError, orthonormalize, quatCanonical, quatConj, quatFromAngleAxis,
  quatFromRotationVector, quatMul, quatNorm, quatNormalize, quatRotate, quatToRotationVector, quatToRotmat,
  rotX, rotY, rotZ, rotateVector, rotationError, rotationVectorToRotmat, rotmatToAngleAxis, rotmatToEulerXYZ,
  rotmatToEulerZYX, rotmatToQuat, rotmatToQuatNaive, rotmatToRotationVector, skew, slerp, transpose, unskew,
  vscale,
} from "../../src/kin";
import { expectMatClose, expectVecClose, mulberry32, randomQuat, randomRotation, randomVec } from "./helpers";

const S2 = Math.SQRT1_2;
const deg = Math.PI / 180;

describe("elementary rotations", () => {
  it("Rz(90°)·[1,0,0] = [0,1,0]", () => {
    expectVecClose(matVec(rotZ(90 * deg), [1, 0, 0]), [0, 1, 0], 1e-15);
    expectVecClose(matVec(rotX(90 * deg), [0, 1, 0]), [0, 0, 1], 1e-15);
    expectVecClose(matVec(rotY(90 * deg), [0, 0, 1]), [1, 0, 0], 1e-15);
  });
  it("are proper rotations: CᵀC = I, det = +1", () => {
    for (const C of [rotX(0.3), rotY(-1.2), rotZ(2.5)]) {
      expect(isRotationMatrix(C)).toBe(true);
      expect(det(C)).toBeCloseTo(1, 14);
    }
    expect(isRotationMatrix([[1, 0, 0], [0, 1, 0], [0, 0, -1]])).toBe(false);
    expect(isRotationMatrix([[2, 0, 0], [0, 1, 0], [0, 0, 1]])).toBe(false);
  });
});

describe("quaternions", () => {
  it("90° about z = (√2/2, 0, 0, √2/2) (plan quick check)", () => {
    expectVecClose(rotmatToQuat(rotZ(Math.PI / 2)), [S2, 0, 0, S2], 1e-15);
    expectVecClose(quatFromAngleAxis(Math.PI / 2, [0, 0, 1]), [S2, 0, 0, S2], 1e-15);
  });
  it("conversions return the w ≥ 0 representative; q and −q give the same C", () => {
    const rng = mulberry32(3);
    for (let k = 0; k < 100; k++) {
      const q = randomQuat(rng);
      expectMatClose(quatToRotmat(q), quatToRotmat(q.map((v) => -v)), 1e-15);
      expect(rotmatToQuat(quatToRotmat(q))[0]).toBeGreaterThanOrEqual(0);
    }
    expect(quatCanonical([-1, 0, 0, 0])).toEqual([1, -0, -0, -0]);
  });
  it("Hamilton product composes like matrices: C(p⊗q) = C(p)C(q)", () => {
    const rng = mulberry32(4);
    for (let k = 0; k < 50; k++) {
      const p = randomQuat(rng), q = randomQuat(rng);
      expectMatClose(quatToRotmat(quatMul(p, q)), mat3Mul(quatToRotmat(p), quatToRotmat(q)), 1e-14);
      const v = randomVec(rng, 3);
      expectVecClose(quatRotate(q, v), matVec(quatToRotmat(q), v), 1e-14);
      expectVecClose(quatMul(q, quatConj(q)), [1, 0, 0, 0], 1e-15);
    }
    // i ⊗ j = k
    expect(quatMul([0, 1, 0, 0], [0, 0, 1, 0])).toEqual([0, 0, 0, 1]);
  });
  it("normalisation and errors", () => {
    expect(quatNorm(quatNormalize([1, 2, 3, 4]))).toBeCloseTo(1, 15);
    expect(() => quatNormalize([0, 0, 0, 0])).toThrow();
    expect(() => quatFromAngleAxis(1, [0, 0, 0])).toThrow();
  });
  it("rotation-vector ↔ quaternion including tiny angles", () => {
    const phi = [1e-10, -2e-10, 3e-10];
    expectVecClose(quatToRotationVector(quatFromRotationVector(phi)), phi, 1e-22);
    const big = [0.5, -1.2, 2];
    expectVecClose(quatToRotationVector(quatFromRotationVector(big)), big, 1e-14);
  });
  it("Shepperd works near 180° where the naive method fails (T1.1 L4)", () => {
    const axis = [1, 2, -2].map((v) => v / 3);
    for (const angle of [Math.PI, Math.PI - 1e-7, Math.PI - 1e-9]) {
      const C = angleAxisToRotmat(angle, axis);
      const qRef = quatFromAngleAxis(angle, axis);
      const qs = rotmatToQuat(C);
      expectVecClose(qs, qRef, 1e-12);
      expectMatClose(quatToRotmat(qs), C, 1e-14);
      const qn = rotmatToQuatNaive(C);
      const errNaive = qn.some((v) => !Number.isFinite(v)) ? Infinity : norm(qn.map((v, i) => v - qRef[i]));
      expect(errNaive).toBeGreaterThan(1e-6);
    }
    // away from 180° the naive method is fine
    const C = rotZ(0.7);
    expectVecClose(rotmatToQuatNaive(C), rotmatToQuat(C), 1e-15);
  });
  it("Shepperd covers all four branches", () => {
    for (const C of [rotX(3), rotY(3), rotZ(3), identity(3)]) {
      expectMatClose(quatToRotmat(rotmatToQuat(C)), C, 1e-14);
    }
  });
  it("slerp: endpoints, constant angular speed, shortest arc", () => {
    const q0 = [1, 0, 0, 0];
    const q1 = quatFromAngleAxis(2, [0, 1, 0]);
    expectVecClose(slerp(q0, q1, 0), q0, 1e-15);
    expectVecClose(slerp(q0, q1, 1), q1, 1e-15);
    for (const t of [0.25, 0.5, 0.8]) {
      expectVecClose(slerp(q0, q1, t), quatFromAngleAxis(2 * t, [0, 1, 0]), 1e-14);
    }
    // −q1 is the same rotation: slerp must take the short way
    expectVecClose(slerp(q0, q1.map((v) => -v), 0.5), quatFromAngleAxis(1, [0, 1, 0]), 1e-14);
    // nearly equal quaternions use the nlerp branch
    const qa = quatFromAngleAxis(1e-3, [1, 0, 0]);
    expect(quatNorm(slerp(q0, qa, 0.5))).toBeCloseTo(1, 15);
    // Euler linear interpolation differs from SLERP (T1.1 L3)
    const Ca = eulerZYXToRotmat([0, 0, 0]);
    const Cb = eulerZYXToRotmat([1.2, 0.9, -1.1]);
    const qMid = slerp(rotmatToQuat(Ca), rotmatToQuat(Cb), 0.5);
    const eulerMid = eulerZYXToRotmat([0.6, 0.45, -0.55]);
    expect(rotationError(quatToRotmat(qMid), eulerMid)).toBeGreaterThan(1e-3);
  });
});

describe("Euler angles", () => {
  it("ZYX is Rz·Ry·Rx and XYZ is Rx·Ry·Rz", () => {
    const [a, b, c] = [0.3, -0.4, 1.1];
    expectMatClose(eulerZYXToRotmat([a, b, c]), mat3Mul(mat3Mul(rotZ(a), rotY(b)), rotX(c)), 1e-15);
    expectMatClose(eulerXYZToRotmat([a, b, c]), mat3Mul(mat3Mul(rotX(a), rotY(b)), rotZ(c)), 1e-15);
  });
  it("gimbal lock: rotmat still reproduced; x (resp. z) set to 0", () => {
    for (const y of [Math.PI / 2, -Math.PI / 2]) {
      const C = eulerZYXToRotmat([0.7, y, 0.2]);
      const chi = rotmatToEulerZYX(C);
      expect(chi[2]).toBe(0);
      expectMatClose(eulerZYXToRotmat(chi), C, 1e-12);
      const C2 = eulerXYZToRotmat([0.7, y, 0.2]);
      const chi2 = rotmatToEulerXYZ(C2);
      expect(chi2[2]).toBe(0);
      expectMatClose(eulerXYZToRotmat(chi2), C2, 1e-12);
    }
  });
  it("at gimbal lock two sliders do the same thing", () => {
    const A = eulerZYXToRotmat([0.5, Math.PI / 2, 0]);
    const B = eulerZYXToRotmat([0, Math.PI / 2, -0.5]);
    expectMatClose(A, B, 1e-15);
  });
  it("E(χ) maps Euler rates to world ω; det E = −cos y; inverse in closed form", () => {
    const rng = mulberry32(11);
    for (let k = 0; k < 50; k++) {
      const chi = [randomVec(rng, 1, Math.PI)[0], randomVec(rng, 1, 1.4)[0], randomVec(rng, 1, Math.PI)[0]];
      const chid = randomVec(rng, 3);
      const h = 1e-6;
      const Cp = eulerZYXToRotmat(chi.map((v, i) => v + h * chid[i]));
      const Cm = eulerZYXToRotmat(chi.map((v, i) => v - h * chid[i]));
      const omegaFD = angularVelocityFromRotations(Cm, Cp, 2 * h);
      expectVecClose(matVec(eulerZYXRateMatrix(chi), chid), omegaFD, 1e-8);
      expect(det(E_zyx(chi))).toBeCloseTo(-Math.cos(chi[1]), 14);
      expectMatClose(matmul(eulerZYXRateMatrixInverse(chi), E_zyx(chi)), identity(3), 1e-12);
      expect(isEulerZYXSingular(chi)).toBe(false);
    }
    expect(isEulerZYXSingular([0.1, Math.PI / 2, 0])).toBe(true);
    expect(() => eulerZYXRateMatrixInverse([0, Math.PI / 2, 0])).toThrow();
  });
  it("Euler rates are not the angular velocity (quick check 3)", () => {
    const chi = [0.3, 0.4, 0.5];
    const chid = [1, 0, 0.5];
    const omega = matVec(E_zyx(chi), chid);
    expect(norm(omega.map((v, i) => v - chid[i]))).toBeGreaterThan(0.1);
  });
});

describe("round trips of all five representations (1000 seeded samples, < 1e-9)", () => {
  const rng = mulberry32(2026);
  const Cs = Array.from({ length: 1000 }, () => randomRotation(rng));
  it("rotmat → rep → rotmat", () => {
    let worst = 0;
    for (const C of Cs) {
      const back = [
        eulerZYXToRotmat(rotmatToEulerZYX(C)),
        eulerXYZToRotmat(rotmatToEulerXYZ(C)),
        (() => { const aa = rotmatToAngleAxis(C); return angleAxisToRotmat(aa.angle, aa.axis); })(),
        rotationVectorToRotmat(rotmatToRotationVector(C)),
        quatToRotmat(rotmatToQuat(C)),
      ];
      for (const B of back) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) worst = Math.max(worst, Math.abs(B[i][j] - C[i][j]));
    }
    expect(worst).toBeLessThan(1e-9);
  });
  it("rep → rotmat → rep", () => {
    const r = mulberry32(99);
    let worst = 0;
    const upd = (a: number[], b: number[]) => a.forEach((v, i) => (worst = Math.max(worst, Math.abs(v - b[i]))));
    for (let k = 0; k < 1000; k++) {
      const chi = [randomVec(r, 1, Math.PI * 0.999)[0], randomVec(r, 1, 1.5)[0], randomVec(r, 1, Math.PI * 0.999)[0]];
      upd(rotmatToEulerZYX(eulerZYXToRotmat(chi)), chi);
      upd(rotmatToEulerXYZ(eulerXYZToRotmat(chi)), chi);
      const q = quatCanonical(randomQuat(r));
      upd(rotmatToQuat(quatToRotmat(q)), q);
      const phi = randomVec(r, 3, 1.7); // |φ| < π
      upd(rotmatToRotationVector(rotationVectorToRotmat(phi)), phi);
      const aa = rotmatToAngleAxis(angleAxisToRotmat(norm(phi), phi));
      upd(vscale(aa.axis, aa.angle), phi);
    }
    expect(worst).toBeLessThan(1e-9);
  });
  it("identity angle-axis returns angle 0 and a unit axis", () => {
    expect(rotmatToAngleAxis(identity(3))).toEqual({ angle: 0, axis: [1, 0, 0] });
    expect(() => angleAxisToRotmat(1, [0, 0, 0])).toThrow();
  });
});

describe("skew, exp, log", () => {
  it("[ω]× for ω = (1,2,3) and its properties", () => {
    const S = skew([1, 2, 3]);
    expect(S).toEqual([[0, -3, 2], [3, 0, -1], [-2, 1, 0]]);
    expectMatClose(transpose(S), S.map((r) => r.map((v) => -v)), 0);
    expect(unskew(S)).toEqual([1, 2, 3]);
    expectVecClose(matVec(S, [4, 5, 6]), [2 * 6 - 3 * 5, 3 * 4 - 1 * 6, 1 * 5 - 2 * 4], 0);
  });
  it("exp/log are inverse and handle 0, small and π angles", () => {
    expectMatClose(expSO3([0, 0, 0]), identity(3), 0);
    const small = [1e-8, 2e-8, -1e-8];
    expectVecClose(logSO3(expSO3(small)), small, 1e-20);
    const pi = logSO3(rotX(Math.PI));
    expect(norm(pi)).toBeCloseTo(Math.PI, 14);
    expectMatClose(expSO3(pi), rotX(Math.PI), 1e-15);
  });
  it("rotationError is the relative angle", () => {
    expect(rotationError(rotZ(0.2), rotZ(0.5))).toBeCloseTo(0.3, 14);
    expect(rotationError(identity(3), rotX(Math.PI))).toBeCloseTo(Math.PI, 14);
    expectVecClose(rotateVector(rotZ(Math.PI / 2), [1, 0, 0]), [0, 1, 0], 1e-15);
  });
  it("orthonormalize returns the nearest rotation, also for reflections", () => {
    const rng = mulberry32(5);
    const C = randomRotation(rng);
    const noisy = C.map((r) => r.map((v) => v + 1e-3 * (rng() - 0.5)));
    const R = orthonormalize(noisy);
    expect(isRotationMatrix(R)).toBe(true);
    expect(rotationError(R, C)).toBeLessThan(2e-3);
    const refl = [[1, 0, 0], [0, 1, 0], [0, 0, -1]];
    expect(det(orthonormalize(refl))).toBeCloseTo(1, 14);
  });
});

describe("orientation integration (Frame Lab)", () => {
  const omega = [0.3, -0.5, 0.8];
  const T = 10;
  const dt = 0.01;
  const steps = Math.round(T / dt);
  const exact = expSO3(vscale(omega, T)); // C0 = I, constant ω (body = world here)

  it("exp-map integration is exact for constant ω (body and world)", () => {
    let Cb = identity(3);
    let Cw = identity(3);
    for (let k = 0; k < steps; k++) {
      Cb = integrateExpMap(Cb, omega, dt, "body");
      Cw = integrateExpMap(Cw, omega, dt, "world");
    }
    expectMatClose(Cb, exact, 1e-12);
    expectMatClose(Cw, exact, 1e-12);
  });
  it("quaternion integration keeps unit norm; without normalisation it drifts", () => {
    let q = [1, 0, 0, 0];
    let qRaw = [1, 0, 0, 0];
    let qWorld = [1, 0, 0, 0];
    for (let k = 0; k < steps; k++) {
      q = integrateQuaternion(q, omega, dt);
      qWorld = integrateQuaternion(qWorld, omega, dt, "world");
      qRaw = integrateQuaternion(qRaw, omega, dt, "body", false);
      expect(Math.abs(quatNorm(q) - 1)).toBeLessThan(1e-14);
    }
    expect(quatNorm(qRaw) - 1).toBeGreaterThan(1e-3);
    expect(rotationError(quatToRotmat(q), exact)).toBeLessThan(1e-2);
    expect(rotationError(quatToRotmat(qWorld), exact)).toBeLessThan(1e-2);
  });
  it("explicit Euler on C drifts in det C; re-orthonormalisation removes the drift", () => {
    let C = identity(3);
    let Co = identity(3);
    let Cw = identity(3);
    for (let k = 0; k < steps; k++) {
      C = integrateRotationEuler(C, omega, dt);
      Cw = integrateRotationEuler(Cw, omega, dt, "world");
      Co = integrateRotationEulerOrtho(Co, omega, dt);
    }
    expect(det(C) - 1).toBeGreaterThan(1e-2);
    expect(orthogonalityError(C)).toBeGreaterThan(1e-2);
    expect(det(Cw) - 1).toBeGreaterThan(1e-2);
    expect(isRotationMatrix(Co, 1e-12)).toBe(true);
    expect(orthogonalityError(Co)).toBeLessThan(1e-12);
  });
  it("body vs world ω differ for a non-identity start", () => {
    const C0 = rotX(1);
    const w = [0, 0, 1];
    const Cb = integrateExpMap(C0, w, 0.5, "body");
    const Cw = integrateExpMap(C0, w, 0.5, "world");
    expectMatClose(Cb, mat3Mul(C0, rotZ(0.5)), 1e-15);
    expectMatClose(Cw, mat3Mul(rotZ(0.5), C0), 1e-15);
  });
});
