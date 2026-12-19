/**
 * Rotation representations and orientation kinematics.
 *
 * Conventions (DECISIONS.md):
 *  - P1: C_AB maps coordinates from B to A (_A r = C_AB · _B r).
 *  - P2: Hamilton quaternions, scalar first (w, x, y, z); conversions return the w ≥ 0 representative.
 *  - P3: ZYX Euler χ = (z, y, x), C = Rz(z)·Ry(y)·Rx(x); XYZ χ = (x, y, z), C = Rx(x)·Ry(y)·Rz(z).
 *  - P9: radians everywhere.
 */
import {
  type Mat3,
  type Vec3,
  det,
  identity,
  mat3Mul,
  matAdd,
  matScale,
  matVec,
  maxAbsDiff,
  norm,
  svd,
  transpose,
  vscale,
} from "./linalg";

/** Unit quaternion (w, x, y, z), Hamilton convention. */
export type Quat = number[];

export interface AngleAxis {
  angle: number;
  axis: Vec3;
}

export type AngularVelocityFrame = "body" | "world";

// ---------------------------------------------------------------- elementary rotations

export function rotX(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [1, 0, 0],
    [0, c, -s],
    [0, s, c],
  ];
}

export function rotY(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [c, 0, s],
    [0, 1, 0],
    [-s, 0, c],
  ];
}

export function rotZ(a: number): Mat3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

// ---------------------------------------------------------------- skew / exp / log

/** [v]× such that [v]×·u = v × u. */
export function skew(v: Vec3): Mat3 {
  return [
    [0, -v[2], v[1]],
    [v[2], 0, -v[0]],
    [-v[1], v[0], 0],
  ];
}

/** Inverse of skew (vee). Uses the antisymmetric part, so it tolerates noise. */
export function unskew(M: Mat3): Vec3 {
  return [(M[2][1] - M[1][2]) / 2, (M[0][2] - M[2][0]) / 2, (M[1][0] - M[0][1]) / 2];
}

/** Rodrigues: exp([φ]×) for a rotation vector φ. */
export function expSO3(phi: Vec3): Mat3 {
  const th2 = phi[0] * phi[0] + phi[1] * phi[1] + phi[2] * phi[2];
  const th = Math.sqrt(th2);
  let a: number;
  let b: number;
  if (th < 1e-6) {
    a = 1 - th2 / 6 + (th2 * th2) / 120;
    b = 0.5 - th2 / 24 + (th2 * th2) / 720;
  } else {
    a = Math.sin(th) / th;
    b = (1 - Math.cos(th)) / th2;
  }
  const K = skew(phi);
  const K2 = mat3Mul(K, K);
  return matAdd(matAdd(identity(3), matScale(K, a)), matScale(K2, b));
}

/** log of a rotation matrix as a rotation vector with angle in [0, π]. Robust near 0 and π. */
export function logSO3(C: Mat3): Vec3 {
  return quatToRotationVector(rotmatToQuat(C));
}

// ---------------------------------------------------------------- quaternions

export function quatCanonical(q: Quat): Quat {
  return q[0] < 0 ? [-q[0], -q[1], -q[2], -q[3]] : q.slice();
}

export function quatNorm(q: Quat): number {
  return Math.hypot(q[0], q[1], q[2], q[3]);
}

export function quatNormalize(q: Quat): Quat {
  const n = quatNorm(q);
  if (n === 0) throw new RangeError("quatNormalize: zero quaternion");
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

export function quatConj(q: Quat): Quat {
  return [q[0], -q[1], -q[2], -q[3]];
}

/** Hamilton product p ⊗ q. */
export function quatMul(p: Quat, q: Quat): Quat {
  const [pw, px, py, pz] = p;
  const [qw, qx, qy, qz] = q;
  return [
    pw * qw - px * qx - py * qy - pz * qz,
    pw * qx + px * qw + py * qz - pz * qy,
    pw * qy - px * qz + py * qw + pz * qx,
    pw * qz + px * qy - py * qx + pz * qw,
  ];
}

/** Rotate a vector: C(q)·v (equivalently q ⊗ (0,v) ⊗ q*). */
export function quatRotate(q: Quat, v: Vec3): Vec3 {
  const r = quatMul(quatMul(q, [0, v[0], v[1], v[2]]), quatConj(q));
  return [r[1], r[2], r[3]];
}

/** Quaternion → rotation matrix (input is normalised first). */
export function quatToRotmat(qIn: Quat): Mat3 {
  const [w, x, y, z] = quatNormalize(qIn);
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
}

/**
 * Naive rotation matrix → quaternion (w = ½√(1+tr C)). Divides by 4w, so it loses
 * accuracy near 180° and returns NaN at exactly 180°. Kept for teaching (T1.1 L4).
 */
export function rotmatToQuatNaive(C: Mat3): Quat {
  const w = 0.5 * Math.sqrt(1 + C[0][0] + C[1][1] + C[2][2]);
  const f = 1 / (4 * w);
  return [w, (C[2][1] - C[1][2]) * f, (C[0][2] - C[2][0]) * f, (C[1][0] - C[0][1]) * f];
}

/** Robust rotation matrix → quaternion (Shepperd 1978), w ≥ 0 representative. */
export function rotmatToQuat(C: Mat3): Quat {
  const tr = C[0][0] + C[1][1] + C[2][2];
  let q: Quat;
  if (tr >= C[0][0] && tr >= C[1][1] && tr >= C[2][2]) {
    const w = 0.5 * Math.sqrt(Math.max(0, 1 + tr));
    const f = 1 / (4 * w);
    q = [w, (C[2][1] - C[1][2]) * f, (C[0][2] - C[2][0]) * f, (C[1][0] - C[0][1]) * f];
  } else if (C[0][0] >= C[1][1] && C[0][0] >= C[2][2]) {
    const x = 0.5 * Math.sqrt(Math.max(0, 1 + C[0][0] - C[1][1] - C[2][2]));
    const f = 1 / (4 * x);
    q = [(C[2][1] - C[1][2]) * f, x, (C[0][1] + C[1][0]) * f, (C[0][2] + C[2][0]) * f];
  } else if (C[1][1] >= C[2][2]) {
    const y = 0.5 * Math.sqrt(Math.max(0, 1 - C[0][0] + C[1][1] - C[2][2]));
    const f = 1 / (4 * y);
    q = [(C[0][2] - C[2][0]) * f, (C[0][1] + C[1][0]) * f, y, (C[1][2] + C[2][1]) * f];
  } else {
    const z = 0.5 * Math.sqrt(Math.max(0, 1 - C[0][0] - C[1][1] + C[2][2]));
    const f = 1 / (4 * z);
    q = [(C[1][0] - C[0][1]) * f, (C[0][2] + C[2][0]) * f, (C[1][2] + C[2][1]) * f, z];
  }
  return quatCanonical(quatNormalize(q));
}

/** Spherical linear interpolation along the shortest arc, t ∈ [0, 1]. */
export function slerp(q0: Quat, q1In: Quat, t: number): Quat {
  let q1 = q1In;
  let d = q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3];
  if (d < 0) {
    q1 = [-q1[0], -q1[1], -q1[2], -q1[3]];
    d = -d;
  }
  if (d > 0.9995) {
    return quatNormalize(q0.map((v, i) => v + t * (q1[i] - v)));
  }
  const th = Math.acos(Math.min(1, d));
  const s = Math.sin(th);
  const a = Math.sin((1 - t) * th) / s;
  const b = Math.sin(t * th) / s;
  return q0.map((v, i) => a * v + b * q1[i]);
}

export function quatFromAngleAxis(angle: number, axis: Vec3): Quat {
  const n = norm(axis);
  if (n === 0) throw new RangeError("quatFromAngleAxis: zero axis");
  const s = Math.sin(angle / 2) / n;
  return quatCanonical([Math.cos(angle / 2), axis[0] * s, axis[1] * s, axis[2] * s]);
}

export function quatFromRotationVector(phi: Vec3): Quat {
  const th = norm(phi);
  if (th < 1e-12) return quatNormalize([1, phi[0] / 2, phi[1] / 2, phi[2] / 2]);
  return quatFromAngleAxis(th, phi);
}

/** Rotation vector of a quaternion (angle in [0, π]). */
export function quatToRotationVector(qIn: Quat): Vec3 {
  const q = quatCanonical(quatNormalize(qIn));
  const v: Vec3 = [q[1], q[2], q[3]];
  const s = norm(v);
  const f = s < 1e-8 ? (2 / q[0]) * (1 - (s * s) / (3 * q[0] * q[0])) : (2 * Math.atan2(s, q[0])) / s;
  return vscale(v, f);
}

// ---------------------------------------------------------------- angle-axis / rotation vector

/** Rodrigues from angle and (not necessarily unit) axis. */
export function angleAxisToRotmat(angle: number, axis: Vec3): Mat3 {
  const n = norm(axis);
  if (n === 0) throw new RangeError("angleAxisToRotmat: zero axis");
  return expSO3(vscale(axis, angle / n));
}

/** Angle in [0, π] and unit axis. At angle 0 the axis is arbitrary and returned as (1,0,0). */
export function rotmatToAngleAxis(C: Mat3): AngleAxis {
  const phi = logSO3(C);
  const angle = norm(phi);
  if (angle < 1e-15) return { angle: 0, axis: [1, 0, 0] };
  return { angle, axis: vscale(phi, 1 / angle) };
}

export function rotationVectorToRotmat(phi: Vec3): Mat3 {
  return expSO3(phi);
}

export function rotmatToRotationVector(C: Mat3): Vec3 {
  return logSO3(C);
}

// ---------------------------------------------------------------- Euler angles

/** ZYX Euler χ = (z, y, x) → C = Rz(z)·Ry(y)·Rx(x). */
export function eulerZYXToRotmat(chi: Vec3): Mat3 {
  return mat3Mul(mat3Mul(rotZ(chi[0]), rotY(chi[1])), rotX(chi[2]));
}

/**
 * C → ZYX Euler χ = (z, y, x) with y ∈ [−π/2, π/2]. At gimbal lock (cos y ≈ 0)
 * x is set to 0 and z absorbs the remaining rotation.
 */
export function rotmatToEulerZYX(C: Mat3): Vec3 {
  const cy = Math.hypot(C[0][0], C[1][0]);
  const y = Math.atan2(-C[2][0], cy);
  if (cy < 1e-12) return [Math.atan2(-C[0][1], C[1][1]), y, 0];
  return [Math.atan2(C[1][0], C[0][0]), y, Math.atan2(C[2][1], C[2][2])];
}

/** XYZ Euler χ = (x, y, z) → C = Rx(x)·Ry(y)·Rz(z). */
export function eulerXYZToRotmat(chi: Vec3): Mat3 {
  return mat3Mul(mat3Mul(rotX(chi[0]), rotY(chi[1])), rotZ(chi[2]));
}

/** C → XYZ Euler χ = (x, y, z) with y ∈ [−π/2, π/2]; at gimbal lock z = 0. */
export function rotmatToEulerXYZ(C: Mat3): Vec3 {
  const cy = Math.hypot(C[0][0], C[0][1]);
  const y = Math.atan2(C[0][2], cy);
  if (cy < 1e-12) return [Math.atan2(C[2][1], C[1][1]), y, 0];
  return [Math.atan2(-C[1][2], C[2][2]), y, Math.atan2(-C[0][1], C[0][0])];
}

/**
 * E(χ) for ZYX Euler angles: ω_world = E(χ)·χ̇ (χ = (z, y, x)).
 * E = [e_z, Rz e_y, Rz Ry e_x]; det E = −cos y, singular at y = ±π/2.
 */
export function eulerZYXRateMatrix(chi: Vec3): Mat3 {
  const [z, y] = chi;
  const cz = Math.cos(z);
  const sz = Math.sin(z);
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  return [
    [0, -sz, cz * cy],
    [0, cz, sz * cy],
    [1, 0, -sy],
  ];
}

/** Alias with the lecture-note name E_zyx(χ). */
export const E_zyx = eulerZYXRateMatrix;

/** E(χ)⁻¹ in closed form (χ̇ = E⁻¹ω). Throws at the gimbal-lock singularity. */
export function eulerZYXRateMatrixInverse(chi: Vec3, tol = 1e-12): Mat3 {
  const [z, y] = chi;
  const cy = Math.cos(y);
  if (Math.abs(cy) < tol) throw new RangeError("eulerZYXRateMatrixInverse: singular at y = ±π/2");
  const cz = Math.cos(z);
  const sz = Math.sin(z);
  const ty = Math.sin(y) / cy;
  return [
    [cz * ty, sz * ty, 1],
    [-sz, cz, 0],
    [cz / cy, sz / cy, 0],
  ];
}

/** True when ZYX Euler rates cannot represent every ω (|cos y| < tol). */
export function isEulerZYXSingular(chi: Vec3, tol = 1e-6): boolean {
  return Math.abs(Math.cos(chi[1])) < tol;
}

// ---------------------------------------------------------------- checks and errors

export function isRotationMatrix(C: Mat3, tol = 1e-9): boolean {
  return maxAbsDiff(mat3Mul(transpose(C), C), identity(3)) < tol && Math.abs(det(C) - 1) < tol;
}

/** Orthogonality error ‖CᵀC − I‖_max (for drift plots). */
export function orthogonalityError(C: Mat3): number {
  return maxAbsDiff(mat3Mul(transpose(C), C), identity(3));
}

/** Angle (rad, in [0, π]) of the relative rotation Caᵀ·Cb. */
export function rotationError(Ca: Mat3, Cb: Mat3): number {
  return norm(logSO3(mat3Mul(transpose(Ca), Cb)));
}

/** Nearest rotation matrix (polar decomposition U·Vᵀ, det forced to +1). */
export function orthonormalize(C: Mat3): Mat3 {
  const { U, V } = svd(C);
  let R = mat3Mul(U, transpose(V));
  if (det(R) < 0) {
    const U2 = U.map((r) => [r[0], r[1], -r[2]]);
    R = mat3Mul(U2, transpose(V));
  }
  return R;
}

// ---------------------------------------------------------------- orientation integration (Frame Lab)
//
// `frame = "body"`: ω is expressed in the body frame, Ċ = C[ω]×, q̇ = ½ q ⊗ (0, ω).
// `frame = "world"`: ω is expressed in the world frame, Ċ = [ω]×C, q̇ = ½ (0, ω) ⊗ q.

/** One explicit-Euler step on C (drifts off SO(3)). */
export function integrateRotationEuler(C: Mat3, omega: Vec3, dt: number, frame: AngularVelocityFrame = "body"): Mat3 {
  const W = skew(omega);
  const Cd = frame === "body" ? mat3Mul(C, W) : mat3Mul(W, C);
  return matAdd(C, matScale(Cd, dt));
}

/** Explicit-Euler step on C followed by re-orthonormalisation. */
export function integrateRotationEulerOrtho(
  C: Mat3,
  omega: Vec3,
  dt: number,
  frame: AngularVelocityFrame = "body",
): Mat3 {
  return orthonormalize(integrateRotationEuler(C, omega, dt, frame));
}

/** Explicit-Euler step on the quaternion; normalised afterwards unless `normalize` is false. */
export function integrateQuaternion(
  q: Quat,
  omega: Vec3,
  dt: number,
  frame: AngularVelocityFrame = "body",
  normalize = true,
): Quat {
  const w: Quat = [0, omega[0], omega[1], omega[2]];
  const qd = frame === "body" ? quatMul(q, w) : quatMul(w, q);
  const next = q.map((v, i) => v + 0.5 * dt * qd[i]);
  return normalize ? quatNormalize(next) : next;
}

/** Exponential-map step C⁺ = C·exp([ω]×dt) (body) or exp([ω]×dt)·C (world). Exact for constant ω. */
export function integrateExpMap(C: Mat3, omega: Vec3, dt: number, frame: AngularVelocityFrame = "body"): Mat3 {
  const E = expSO3(vscale(omega, dt));
  return frame === "body" ? mat3Mul(C, E) : mat3Mul(E, C);
}

/** Angular velocity from a rotation pair by finite difference: ω_world ≈ log(C1·C0ᵀ)/dt. */
export function angularVelocityFromRotations(C0: Mat3, C1: Mat3, dt: number): Vec3 {
  return vscale(logSO3(mat3Mul(C1, transpose(C0))), 1 / dt);
}

/** C·v (alias kept explicit for lesson code). */
export function rotateVector(C: Mat3, v: Vec3): Vec3 {
  return matVec(C, v);
}
