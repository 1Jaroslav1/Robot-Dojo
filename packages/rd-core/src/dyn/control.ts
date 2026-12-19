// Module 4: fixed-base robot control. Every controller returns joint torques τ (number[]).
// Gains may be scalars (applied to every coordinate) or per-coordinate arrays.

import { chainEEBiasAcceleration, chainJacobian, chainKinematics, crba, gravityTorques, nonlinearEffects, rnea } from "./chain";
import { invSPD, mulM, mulMtV, mulMV, transposeM, zerosM, type M, type V } from "./la";
import type { ChainModel } from "./model";

export type Gain = number | ArrayLike<number>;
const gi = (k: Gain, i: number) => (typeof k === "number" ? k : k[i]);

/** Second-order gains from natural frequency and damping ratio: Kp = ωn², Kd = 2ζωn. */
export function gainsFromNaturalFrequency(omegaN: number, zeta: number): { kp: number; kd: number } {
  return { kp: omegaN * omegaN, kd: 2 * zeta * omegaN };
}

/** Joint PD: τ = Kp(q_d − q) + Kd(q̇_d − q̇). */
export function pdControl(q: ArrayLike<number>, qd: ArrayLike<number>, qDes: ArrayLike<number>, kp: Gain, kd: Gain, qdDes?: ArrayLike<number>): number[] {
  const out = new Array(q.length);
  for (let i = 0; i < q.length; i++) out[i] = gi(kp, i) * (qDes[i] - q[i]) + gi(kd, i) * ((qdDes ? qdDes[i] : 0) - qd[i]);
  return out;
}

/** PD with gravity compensation: τ = Kp(q_d − q) + Kd(q̇_d − q̇) + g(q). */
export function pdGravityControl(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, qDes: ArrayLike<number>, kp: Gain, kd: Gain, qdDes?: ArrayLike<number>): number[] {
  const g = gravityTorques(model, q);
  const pd = pdControl(q, qd, qDes, kp, kd, qdDes);
  return pd.map((v, i) => v + g[i]);
}

export interface PidGains {
  kp: number;
  ki: number;
  kd: number;
  /** output saturation; anti-windup by conditional integration (clamping) */
  uMin?: number;
  uMax?: number;
  /** clamp on the integral state ∫e itself */
  iMax?: number;
}

export interface PidController {
  /** u = kp e + ki ∫e + kd ė (ė = errorRate if given, else finite difference of e) */
  update(error: number, dt: number, errorRate?: number): number;
  reset(): void;
  readonly integral: number;
}

/**
 * Scalar PID with anti-windup: the integrator is frozen while the output is saturated and the
 * error would push it further into saturation (conditional integration), plus an optional |∫e| clamp.
 */
export function createPID(g: PidGains): PidController {
  let I = 0;
  let prev: number | undefined;
  const uMin = g.uMin ?? -Infinity;
  const uMax = g.uMax ?? Infinity;
  return {
    update(e, dt, rate) {
      const de = rate ?? (prev === undefined || dt <= 0 ? 0 : (e - prev) / dt);
      prev = e;
      const Inew = g.iMax !== undefined ? Math.min(g.iMax, Math.max(-g.iMax, I + e * dt)) : I + e * dt;
      const uTry = g.kp * e + g.ki * Inew + g.kd * de;
      const satHi = uTry > uMax && g.ki * e > 0;
      const satLo = uTry < uMin && g.ki * e < 0;
      if (!satHi && !satLo) I = Inew;
      const u = g.kp * e + g.ki * I + g.kd * de;
      return Math.min(uMax, Math.max(uMin, u));
    },
    reset() {
      I = 0;
      prev = undefined;
    },
    get integral() {
      return I;
    },
  };
}

/** Computed-torque (inverse dynamics) control: τ = M(q̈_d + Kd ė + Kp e) + b + g. */
export function computedTorqueControl(
  model: ChainModel,
  q: ArrayLike<number>,
  qd: ArrayLike<number>,
  ref: { q: ArrayLike<number>; qd?: ArrayLike<number>; qdd?: ArrayLike<number> },
  kp: Gain,
  kd: Gain,
): number[] {
  const n = q.length;
  const a = new Array(n);
  for (let i = 0; i < n; i++) {
    const e = ref.q[i] - q[i];
    const ed = (ref.qd ? ref.qd[i] : 0) - qd[i];
    a[i] = (ref.qdd ? ref.qdd[i] : 0) + gi(kd, i) * ed + gi(kp, i) * e;
  }
  return rnea(model, q, qd, a);
}

/** Static torque to hold the arm while the environment applies F_ext on the EE: τ = g(q) − Jᵀ F_ext. */
export function staticHoldingTorque(model: ChainModel, q: ArrayLike<number>, fExt: ArrayLike<number>): number[] {
  const g = gravityTorques(model, q);
  const J = chainJacobian(model, q);
  const JtF = mulMtV(J.slice(0, fExt.length), fExt);
  return g.map((v, i) => v - JtF[i]);
}

/** Default task rows: planar → [x, y]; spatial → [x, y, z] (indices into [vx,vy,vz,ωx,ωy,ωz]). */
export function defaultTaskRows(model: ChainModel): number[] {
  return model.planar ? [0, 1] : [0, 1, 2];
}

/** Task-space quantities: Jacobian rows, Λ, μ, p, J̄ and M⁻¹. */
export function operationalSpaceTerms(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, rows?: number[]): {
  J: number[][];
  Minv: number[][];
  Lambda: number[][];
  mu: number[];
  p: number[];
  Jbar: number[][];
} {
  const r = rows ?? defaultTaskRows(model);
  const Jfull = chainJacobian(model, q);
  const J = r.map((i) => Jfull[i]);
  const Mx = crba(model, q);
  const Minv = invSPD(Mx);
  const JMinv = mulM(J, Minv);
  const Lambda = invSPD(mulM(JMinv, transposeM(J)));
  const g = gravityTorques(model, q);
  const h = nonlinearEffects(model, q, qd);
  const b = h.map((v, i) => v - g[i]);
  const dJqd = chainEEBiasAcceleration(model, q, qd);
  const t1 = mulMV(JMinv, b).map((v, i) => v - dJqd[r[i]]);
  const mu = mulMV(Lambda, t1);
  const p = mulMV(Lambda, mulMV(JMinv, g));
  const Jbar = mulM(mulM(Minv, transposeM(J)), Lambda);
  return { J, Minv, Lambda, mu, p, Jbar };
}

/** Current task coordinates for the given rows: position rows from the EE point, planar row 5 = Σ angles. */
export function taskCoordinates(model: ChainModel, q: ArrayLike<number>, rows?: number[]): number[] {
  const r = rows ?? defaultTaskRows(model);
  const k = chainKinematics(model, q);
  const phi = model.planar ? Math.atan2(k.eeRot[1][0], k.eeRot[0][0]) : 0;
  return r.map((i) => (i < 3 ? k.eePos[i] : i === 5 && model.planar ? phi : 0));
}

function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** Orientation error e_o = ½ Σ_i r_i × r_d,i (current → desired), world frame. */
function orientationError(R: M, Rd: M): V {
  const e = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const a = [R[0][i], R[1][i], R[2][i]];
    const b = [Rd[0][i], Rd[1][i], Rd[2][i]];
    e[0] += 0.5 * (a[1] * b[2] - a[2] * b[1]);
    e[1] += 0.5 * (a[2] * b[0] - a[0] * b[2]);
    e[2] += 0.5 * (a[0] * b[1] - a[1] * b[0]);
  }
  return e;
}

export interface OscReference {
  /** desired task position for the rows (position rows: metres; planar row 5: angle) */
  x: ArrayLike<number>;
  xd?: ArrayLike<number>;
  xdd?: ArrayLike<number>;
  /** desired EE rotation for spatial orientation rows 3..5 */
  R?: number[][];
}

export interface OscOptions {
  rows?: number[];
  kp: Gain;
  kd: Gain;
  /** null-space posture task τ0 = Kp_n(q_post − q) − Kd_n q̇ projected by (I − Jᵀ J̄ᵀ) */
  posture?: { q: ArrayLike<number>; kp: number; kd: number };
}

/**
 * Operational-space control: F = Λ ẍ* + μ + p, τ = Jᵀ F + (I − Jᵀ J̄ᵀ) τ0,
 * ẍ* = ẍ_d + Kd(ẋ_d − ẋ) + Kp(x_d − x).
 */
export function operationalSpaceControl(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, ref: OscReference, opts: OscOptions): number[] {
  const rows = opts.rows ?? defaultTaskRows(model);
  const T = operationalSpaceTerms(model, q, qd, rows);
  const xdot = mulMV(T.J, qd);
  const x = taskCoordinates(model, q, rows);
  const k = rows.some((r) => r >= 3 && r <= 5) && !model.planar ? chainKinematics(model, q) : null;
  const eo = k && ref.R ? orientationError(k.eeRot, ref.R) : [0, 0, 0];
  const xs = rows.map((r, i) => {
    let e: number;
    if (r < 3) e = ref.x[i] - x[i];
    else if (model.planar && r === 5) e = wrapAngle(ref.x[i] - x[i]);
    else e = eo[r - 3];
    const ed = (ref.xd ? ref.xd[i] : 0) - xdot[i];
    return (ref.xdd ? ref.xdd[i] : 0) + gi(opts.kd, i) * ed + gi(opts.kp, i) * e;
  });
  const F = mulMV(T.Lambda, xs).map((v, i) => v + T.mu[i] + T.p[i]);
  const tau = mulMtV(T.J, F);
  if (opts.posture) {
    const n = q.length;
    const t0 = new Array(n);
    for (let i = 0; i < n; i++) t0[i] = opts.posture.kp * (opts.posture.q[i] - q[i]) - opts.posture.kd * qd[i];
    // N^T = I − Jᵀ J̄ᵀ
    const JbT = transposeM(T.Jbar);
    const JtJbT = mulM(transposeM(T.J), JbT);
    for (let i = 0; i < n; i++) {
      let s = t0[i];
      for (let j = 0; j < n; j++) s -= JtJbT[i][j] * t0[j];
      tau[i] += s;
    }
  }
  return tau;
}

/**
 * Cartesian impedance control (no inertia shaping): τ = Jᵀ(K(x_d − x) + D(ẋ_d − ẋ)) + g(q).
 * Position rows only (default task rows).
 */
export function impedanceControl(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, ref: { x: ArrayLike<number>; xd?: ArrayLike<number> }, K: Gain, D: Gain, rows?: number[]): number[] {
  const r = rows ?? defaultTaskRows(model);
  const Jf = chainJacobian(model, q);
  const J = r.map((i) => Jf[i]);
  const x = taskCoordinates(model, q, r);
  const xdot = mulMV(J, qd);
  const F = r.map((_, i) => gi(K, i) * (ref.x[i] - x[i]) + gi(D, i) * ((ref.xd ? ref.xd[i] : 0) - xdot[i]));
  const g = gravityTorques(model, q);
  return mulMtV(J, F).map((v, i) => v + g[i]);
}

export interface HybridOptions {
  /** unit surface normal (task space, same length as rows); force is controlled along it */
  normal: ArrayLike<number>;
  /** desired force the robot exerts on the environment along `normal` (N) */
  forceDes: number;
  /** measured force the robot exerts along `normal` (N), e.g. −(λ·n) from the contact model */
  forceMeasured?: number;
  /** force feedback gain (dimensionless) and integral term accumulator (optional) */
  kf?: number;
  /** motion gains for the tangential directions */
  kp: number;
  kd: number;
  /** extra damping along the normal (N·s/m) */
  kdNormal?: number;
  rows?: number[];
}

/**
 * Hybrid force/position control in operational space: selection Ω = I − n nᵀ for motion,
 * F = Ω Λ Ω ẍ* + n (f_d + k_f (f_d − f_meas) − kdNormal (n·ẋ)) + μ + p, τ = Jᵀ F.
 * The outer Ω removes the normal component that Λ's coupling would otherwise add to the force channel.
 */
export function hybridForcePositionControl(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, ref: { x: ArrayLike<number>; xd?: ArrayLike<number>; xdd?: ArrayLike<number> }, o: HybridOptions): number[] {
  const rows = o.rows ?? defaultTaskRows(model);
  const T = operationalSpaceTerms(model, q, qd, rows);
  const x = taskCoordinates(model, q, rows);
  const xdot = mulMV(T.J, qd);
  const m = rows.length;
  const n = o.normal;
  const xs = rows.map((_, i) => (ref.xdd ? ref.xdd[i] : 0) + o.kd * ((ref.xd ? ref.xd[i] : 0) - xdot[i]) + o.kp * (ref.x[i] - x[i]));
  // Ω ẍ*
  let ndx = 0;
  for (let i = 0; i < m; i++) ndx += n[i] * xs[i];
  const xsT = xs.map((v, i) => v - ndx * n[i]);
  const Fm0 = mulMV(T.Lambda, xsT);
  let nF = 0;
  for (let i = 0; i < m; i++) nF += n[i] * Fm0[i];
  const Fm = Fm0.map((v, i) => v - nF * n[i]);
  const fCmd = o.forceDes + (o.kf ?? 0) * (o.forceDes - (o.forceMeasured ?? o.forceDes));
  let vn = 0;
  for (let i = 0; i < m; i++) vn += n[i] * xdot[i];
  const F = Fm.map((v, i) => v + n[i] * (fCmd - (o.kdNormal ?? 0) * vn) + T.mu[i] + T.p[i]);
  return mulMtV(T.J, F);
}

// ---------------------------------------------------------------------------------------------
// Adaptive control (Slotine–Li) for the planar 2R point-mass arm with unknown masses
// ---------------------------------------------------------------------------------------------

/**
 * Regressor Y(q, q̇, q̇_r, q̈_r) of the 2R point-mass arm with θ = [m1, m2] (m2 includes the payload):
 * M(q) q̈_r + C(q,q̇) q̇_r + g(q) = Y θ.
 */
export function twoLinkRegressor(l1: number, l2: number, q: ArrayLike<number>, qd: ArrayLike<number>, qdr: ArrayLike<number>, qddr: ArrayLike<number>, g0 = 9.81): number[][] {
  const c1 = Math.cos(q[0]);
  const c2 = Math.cos(q[1]);
  const s2 = Math.sin(q[1]);
  const c12 = Math.cos(q[0] + q[1]);
  const h = l1 * l2 * s2;
  const Y00 = l1 * l1 * qddr[0] + g0 * l1 * c1;
  const Y01 =
    (l1 * l1 + l2 * l2 + 2 * l1 * l2 * c2) * qddr[0] +
    (l2 * l2 + l1 * l2 * c2) * qddr[1] +
    h * (-qd[1] * qdr[0] - (qd[0] + qd[1]) * qdr[1]) +
    g0 * (l1 * c1 + l2 * c12);
  const Y11 = (l2 * l2 + l1 * l2 * c2) * qddr[0] + l2 * l2 * qddr[1] + h * qd[0] * qdr[0] + g0 * l2 * c12;
  return [
    [Y00, Y01],
    [0, Y11],
  ];
}

/**
 * Slotine–Li adaptive controller for the 2R arm: q̇_r = q̇_d + Λ(q_d − q), s = q̇ − q̇_r,
 * τ = Y θ̂ − K_D s, θ̂̇ = −Γ Yᵀ s. Returns τ and θ̂̇ (integrate θ̂ yourself).
 */
export function slotineLiControl(
  p: { l1: number; l2: number; g?: number },
  q: ArrayLike<number>,
  qd: ArrayLike<number>,
  ref: { q: ArrayLike<number>; qd?: ArrayLike<number>; qdd?: ArrayLike<number> },
  thetaHat: ArrayLike<number>,
  gains: { lambda: number; kd: number; gamma: number | ArrayLike<number> },
): { tau: number[]; thetaDot: number[]; s: number[] } {
  const e = [ref.q[0] - q[0], ref.q[1] - q[1]];
  const rqd = ref.qd ?? [0, 0];
  const rqdd = ref.qdd ?? [0, 0];
  const ed = [rqd[0] - qd[0], rqd[1] - qd[1]];
  const qdr = [rqd[0] + gains.lambda * e[0], rqd[1] + gains.lambda * e[1]];
  const qddr = [rqdd[0] + gains.lambda * ed[0], rqdd[1] + gains.lambda * ed[1]];
  const s = [qd[0] - qdr[0], qd[1] - qdr[1]];
  const Y = twoLinkRegressor(p.l1, p.l2, q, qd, qdr, qddr, p.g ?? 9.81);
  const Yth = mulMV(Y, thetaHat);
  const tau = [Yth[0] - gains.kd * s[0], Yth[1] - gains.kd * s[1]];
  const Yts = mulMtV(Y, s);
  const thetaDot = Yts.map((v, i) => -gi(gains.gamma, i) * v);
  return { tau, thetaDot, s };
}

/** Lyapunov function of PD+g: V = ½ q̇ᵀ M q̇ + ½ eᵀ Kp e. */
export function pdLyapunov(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, qDes: ArrayLike<number>, kp: Gain): number {
  const Mx = crba(model, q);
  const Mqd = mulMV(Mx, qd);
  let V = 0;
  for (let i = 0; i < q.length; i++) V += 0.5 * qd[i] * Mqd[i] + 0.5 * gi(kp, i) * (qDes[i] - q[i]) ** 2;
  return V;
}

/** Joint-space null-space projector Nᵀ = I − Jᵀ J̄ᵀ (dynamically consistent). */
export function dynamicNullspaceProjector(model: ChainModel, q: ArrayLike<number>, rows?: number[]): number[][] {
  const T = operationalSpaceTerms(model, q, new Array(q.length).fill(0), rows);
  const n = q.length;
  const P = zerosM(n, n);
  const JtJbT = mulM(transposeM(T.J), transposeM(T.Jbar));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) P[i][j] = (i === j ? 1 : 0) - JtJbT[i][j];
  return P;
}
