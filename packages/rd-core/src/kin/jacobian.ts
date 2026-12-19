/**
 * Differential kinematics. Geometric Jacobian in the world frame, stacked linear first
 * J = [J_P; J_R] (DECISIONS P6), reference point = end-effector origin (tool included).
 */
import {
  type Mat,
  type Vec,
  type Vec3,
  cross,
  det,
  matmul,
  matVec,
  rowsOf,
  svd,
  transpose,
  vadd,
  vscale,
  vsub,
  zeros,
} from "./linalg";
import { type Chain, type FKResult, fk } from "./chain";
import { eulerZYXRateMatrixInverse, logSO3, rotmatToEulerZYX } from "./rotations";
import { rotationOf, translationOf, transformVector } from "./transforms";

interface JointGeometry {
  /** World joint axes n_i. */
  axes: Vec3[];
  /** World joint-frame origins p_i. */
  origins: Vec3[];
  pE: Vec3;
}

function jointGeometry(chain: Chain, f: FKResult): JointGeometry {
  return {
    axes: chain.joints.map((j, i) => transformVector(f.jointFrames[i], j.axis)),
    origins: f.jointFrames.map(translationOf),
    pE: translationOf(f.ee),
  };
}

/** Geometric Jacobian (6×n): revolute [n×(p_E−p_i); n], prismatic [n; 0]. */
export function geometricJacobian(chain: Chain, q: number[], fkResult?: FKResult): Mat {
  const f = fkResult ?? fk(chain, q);
  const { axes, origins, pE } = jointGeometry(chain, f);
  const n = chain.joints.length;
  const J = zeros(6, n);
  for (let i = 0; i < n; i++) {
    const a = axes[i];
    const col =
      chain.joints[i].type === "revolute" ? [...cross(a, vsub(pE, origins[i])), ...a] : [...a, 0, 0, 0];
    for (let r = 0; r < 6; r++) J[r][i] = col[r];
  }
  return J;
}

/**
 * Geometric Jacobian (6×n) of the origin of link frame k (fk().frames[k], 0 = base),
 * optionally offset by `pointLocal` expressed in that frame. Joints after k give zero columns.
 * Use it for secondary tasks such as an elbow position.
 */
export function frameJacobian(chain: Chain, q: number[], k: number, pointLocal: Vec3 = [0, 0, 0]): Mat {
  const n = chain.joints.length;
  if (k < 0 || k > n) throw new RangeError(`frameJacobian: frame index ${k} outside 0..${n}`);
  const f = fk(chain, q);
  const { axes, origins } = jointGeometry(chain, f);
  const Tk = f.frames[k];
  const p = vadd(translationOf(Tk), transformVector(Tk, pointLocal));
  const J = zeros(6, n);
  for (let i = 0; i < k; i++) {
    const a = axes[i];
    const col = chain.joints[i].type === "revolute" ? [...cross(a, vsub(p, origins[i])), ...a] : [...a, 0, 0, 0];
    for (let r = 0; r < 6; r++) J[r][i] = col[r];
  }
  return J;
}

/** Position Jacobian J_P (3×n). */
export function positionJacobian(chain: Chain, q: number[]): Mat {
  return rowsOf(geometricJacobian(chain, q), 0, 3);
}

/** Rotational Jacobian J_R (3×n). */
export function rotationJacobian(chain: Chain, q: number[]): Mat {
  return rowsOf(geometricJacobian(chain, q), 3, 6);
}

/**
 * Analytic Jacobian for ZYX Euler orientation: J_A = blockdiag(I, E(χ)⁻¹)·J, so that
 * [ṗ; χ̇] = J_A q̇. Throws at the ZYX singularity (cos y = 0).
 */
export function analyticJacobianZYX(chain: Chain, q: number[]): Mat {
  const f = fk(chain, q);
  const J = geometricJacobian(chain, q, f);
  const chi = rotmatToEulerZYX(rotationOf(f.ee));
  const Einv = eulerZYXRateMatrixInverse(chi);
  const JR = matmul(Einv, rowsOf(J, 3, 6));
  return [...rowsOf(J, 0, 3), ...JR];
}

/** Central finite-difference Jacobian of any map f: ℝⁿ → ℝᵐ. */
export function numericJacobian(f: (x: number[]) => number[], x: number[], h = 1e-6): Mat {
  const cols: Vec[] = [];
  for (let i = 0; i < x.length; i++) {
    const xp = x.slice();
    const xm = x.slice();
    xp[i] += h;
    xm[i] -= h;
    cols.push(vscale(vsub(f(xp), f(xm)), 1 / (2 * h)));
  }
  return transpose(cols);
}

/**
 * Finite-difference geometric Jacobian (6×n) from FK alone: linear rows from position
 * differences, rotational rows from log(C(q+h)·C(q−h)ᵀ)/(2h) (world-frame ω).
 */
export function finiteDifferenceJacobian(chain: Chain, q: number[], h = 1e-6): Mat {
  const n = q.length;
  const J = zeros(6, n);
  for (let i = 0; i < n; i++) {
    const qp = q.slice();
    const qm = q.slice();
    qp[i] += h;
    qm[i] -= h;
    const Tp = fk(chain, qp).ee;
    const Tm = fk(chain, qm).ee;
    const v = vscale(vsub(translationOf(Tp), translationOf(Tm)), 1 / (2 * h));
    const w = vscale(logSO3(matmul(rotationOf(Tp), transpose(rotationOf(Tm)))), 1 / (2 * h));
    for (let r = 0; r < 3; r++) {
      J[r][i] = v[r];
      J[r + 3][i] = w[r];
    }
  }
  return J;
}

/**
 * Analytic J̇(q, q̇) (6×n). With ω_i the angular velocity of the body carrying axis i
 * (sum of preceding revolute contributions), ṅ_i = ω_i × n_i and ṗ_i the velocity of p_i:
 *   revolute:  [ṅ_i × (p_E − p_i) + n_i × (ṗ_E − ṗ_i); ṅ_i]
 *   prismatic: [ṅ_i; 0]
 */
export function jacobianDot(chain: Chain, q: number[], qd: number[]): Mat {
  const f = fk(chain, q);
  const { axes, origins, pE } = jointGeometry(chain, f);
  const n = chain.joints.length;
  const Jd = zeros(6, n);
  // velocity of an arbitrary point p due to joints j < k
  const pointVel = (p: Vec3, k: number): Vec3 => {
    let v: Vec3 = [0, 0, 0];
    for (let j = 0; j < k; j++) {
      const c = chain.joints[j].type === "revolute" ? cross(axes[j], vsub(p, origins[j])) : axes[j];
      v = vadd(v, vscale(c, qd[j]));
    }
    return v;
  };
  const pEd = pointVel(pE, n);
  let omega: Vec3 = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const a = axes[i];
    const nd = cross(omega, a);
    let col: number[];
    if (chain.joints[i].type === "revolute") {
      const pid = pointVel(origins[i], i);
      col = [...vadd(cross(nd, vsub(pE, origins[i])), cross(a, vsub(pEd, pid))), ...nd];
      omega = vadd(omega, vscale(a, qd[i]));
    } else {
      col = [...nd, 0, 0, 0];
    }
    for (let r = 0; r < 6; r++) Jd[r][i] = col[r];
  }
  return Jd;
}

/** J̇ by central differences along q̇: (J(q + h q̇) − J(q − h q̇)) / 2h. */
export function jacobianDotFD(chain: Chain, q: number[], qd: number[], h = 1e-6): Mat {
  const Jp = geometricJacobian(chain, vadd(q, vscale(qd, h)));
  const Jm = geometricJacobian(chain, vsub(q, vscale(qd, h)));
  return Jp.map((r, i) => r.map((v, j) => (v - Jm[i][j]) / (2 * h)));
}

/** Yoshikawa manipulability w = √det(J·Jᵀ) (0 when J has fewer columns than rows). */
export function manipulability(J: Mat): number {
  if (J.length > J[0].length) return 0;
  return Math.sqrt(Math.max(0, det(matmul(J, transpose(J)))));
}

/** Smallest singular value σ_min of J (over min(m, n) values). */
export function smallestSingularValue(J: Mat): number {
  const S = svd(J).S;
  return S[S.length - 1];
}

/** Condition number σ_max/σ_min (Infinity at a singularity). */
export function conditionNumber(J: Mat): number {
  const S = svd(J).S;
  const smin = S[S.length - 1];
  return smin === 0 ? Infinity : S[0] / smin;
}

export interface Ellipsoid {
  /** Unit principal directions (columns of U), task space. */
  directions: Vec[];
  /** Semi-axis lengths along `directions`. */
  radii: Vec;
  /** directions[k]·radii[k]. */
  axes: Vec[];
}

/** Velocity ellipsoid {Jq̇ : ‖q̇‖ ≤ 1}: directions U_k, radii σ_k. */
export function velocityEllipsoid(J: Mat): Ellipsoid {
  const { U, S } = svd(J);
  const directions = S.map((_, k) => U.map((r) => r[k]));
  return { directions, radii: S.slice(), axes: directions.map((d, k) => vscale(d, S[k])) };
}

/** Force ellipsoid {F : ‖JᵀF‖ ≤ 1}: same directions, radii 1/σ_k (Infinity at σ_k = 0). */
export function forceEllipsoid(J: Mat): Ellipsoid {
  const v = velocityEllipsoid(J);
  const radii = v.radii.map((s) => (s === 0 ? Infinity : 1 / s));
  return { directions: v.directions, radii, axes: v.directions.map((d, k) => vscale(d, radii[k])) };
}

/** End-effector twist [v; ω] = J q̇. */
export function eeVelocity(chain: Chain, q: number[], qd: number[]): Vec {
  return matVec(geometricJacobian(chain, q), qd);
}
