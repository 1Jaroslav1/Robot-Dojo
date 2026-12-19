// Contacts (T3.4 L4, T3.5 L4, T4.4): soft spring-damper normal contact with regularised Coulomb
// friction against a plane (2D or 3D), a bouncing ball, EE–wall contact for arms, and
// constrained dynamics J_c q̈ + J̇_c q̇ = 0 solved for the contact force λ (force on the robot, P8).

import { chainEEPosition, chainEEVelocity, chainJacobian, crba, nonlinearEffects, chainEEBiasAcceleration } from "./chain";
import { solveGeneral, zerosM } from "./la";
import type { ChainModel } from "./model";
import { step, type IntegratorMethod } from "./integrators";

export interface SoftContactParams {
  /** normal stiffness (N/m) */
  k: number;
  /** normal damping (N·s/m) */
  d: number;
  /** Coulomb friction coefficient */
  mu: number;
  /** regularisation velocity for friction (m/s) */
  vEps?: number;
}

export interface ContactPlane {
  /** unit normal pointing out of the surface (2 or 3 components) */
  normal: number[];
  /** any point on the plane (same dimension) */
  point: number[];
}

/**
 * Contact force on a point at position p with velocity v against a plane: normal spring-damper
 * f_n = max(0, k δ − d v_n) (no pulling), regularised Coulomb f_t = −μ f_n v_t / √(|v_t|² + ε²).
 * Works for 2D or 3D vectors. Returns the force on the point and the penetration δ ≥ 0.
 */
export function softContactForce(p: ArrayLike<number>, v: ArrayLike<number>, plane: ContactPlane, c: SoftContactParams): { force: number[]; penetration: number; normalForce: number } {
  const dim = p.length;
  const n = plane.normal;
  let dist = 0;
  let vn = 0;
  for (let i = 0; i < dim; i++) {
    dist += (p[i] - plane.point[i]) * n[i];
    vn += v[i] * n[i];
  }
  const force = new Array(dim).fill(0);
  const pen = -dist;
  if (pen <= 0) return { force, penetration: 0, normalForce: 0 };
  const fn = Math.max(0, c.k * pen - c.d * vn);
  const vt = new Array(dim);
  let vt2 = 0;
  for (let i = 0; i < dim; i++) {
    vt[i] = v[i] - vn * n[i];
    vt2 += vt[i] * vt[i];
  }
  const eps = c.vEps ?? 1e-3;
  const sc = (c.mu * fn) / Math.sqrt(vt2 + eps * eps);
  for (let i = 0; i < dim; i++) force[i] = fn * n[i] - sc * vt[i];
  return { force, penetration: pen, normalForce: fn };
}

/** Ground plane through the origin, horizontal in 2D (x–y, y up) or 3D (z up). */
export function groundPlane(dim: 2 | 3 = 3): ContactPlane {
  return dim === 2 ? { normal: [0, 1], point: [0, 0] } : { normal: [0, 0, 1], point: [0, 0, 0] };
}

export interface BouncingBallOptions {
  mass?: number;
  radius?: number;
  /** initial position (centre) and velocity, 2D or 3D (vertical = last component... y in 2D, z in 3D) */
  p0?: number[];
  v0?: number[];
  contact?: SoftContactParams;
  duration?: number;
  dt?: number;
  method?: IntegratorMethod;
  g?: number;
}

/**
 * Time-stepping simulation of a ball on the ground with soft contact. State [p; v].
 * Returns sampled times, positions, velocities and contact normal force.
 */
export function simulateBouncingBall(o: BouncingBallOptions = {}): { t: number[]; p: number[][]; v: number[][]; fn: number[] } {
  const m = o.mass ?? 1;
  const r = o.radius ?? 0.05;
  const p0 = o.p0 ?? [0, 0, 1];
  const dim = p0.length as 2 | 3;
  const v0 = o.v0 ?? new Array(dim).fill(0);
  const c = o.contact ?? { k: 1e5, d: 50, mu: 0.5 };
  const g = o.g ?? 9.81;
  const T = o.duration ?? 3;
  const dt = o.dt ?? 1e-4;
  const plane = { normal: dim === 2 ? [0, 1] : [0, 0, 1], point: dim === 2 ? [0, r] : [0, 0, r] };
  const up = dim - 1;
  const f = (x: ArrayLike<number>, _t: number, out: Float64Array) => {
    const p = Array.from(x).slice(0, dim);
    const v = Array.from(x).slice(dim);
    const cf = softContactForce(p, v, plane, c).force;
    for (let i = 0; i < dim; i++) {
      out[i] = v[i];
      out[dim + i] = cf[i] / m - (i === up ? g : 0);
    }
  };
  let x = [...p0, ...v0];
  const res = { t: [0], p: [p0.slice()], v: [v0.slice()], fn: [0] };
  const steps = Math.round(T / dt);
  const every = Math.max(1, Math.round(1e-3 / dt));
  for (let k = 1; k <= steps; k++) {
    x = step(x, dt, f, o.method ?? "semi-implicit", k * dt);
    if (k % every === 0) {
      const p = x.slice(0, dim);
      const v = x.slice(dim);
      res.t.push(k * dt);
      res.p.push(p);
      res.v.push(v);
      res.fn.push(softContactForce(p, v, plane, c).normalForce);
    }
  }
  return res;
}

/**
 * EE–wall contact for an arm: the wrench on the robot [f; 0] (6-vector, P8) from a soft wall
 * (plane in world coordinates, 3D normal), ready for `aba(..., { fExt })` or `chainDerivative`.
 */
export function eeWallContactWrench(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, wall: ContactPlane, c: SoftContactParams): { wrench: number[]; normalForce: number; penetration: number } {
  const p = chainEEPosition(model, q);
  const v = chainEEVelocity(model, q, qd).slice(0, 3);
  const pl = wall.normal.length === 2 ? { normal: [...wall.normal, 0], point: [...wall.point, 0] } : wall;
  const res = softContactForce(p, v, pl, c);
  return { wrench: [res.force[0], res.force[1], res.force[2], 0, 0, 0], normalForce: res.normalForce, penetration: res.penetration };
}

/**
 * Constrained dynamics: solve [M −J_cᵀ; J_c 0][q̈; λ] = [τ − h; −J̇_c q̇] for
 * M q̈ + h = τ + J_cᵀ λ with J_c q̈ + J̇_c q̇ = 0 (λ = constraint force on the robot).
 * Optional Baumgarte stabilisation terms can be folded into `JcDotQd` by the caller.
 */
export function constrainedDynamics(M: number[][], h: ArrayLike<number>, tau: ArrayLike<number>, Jc: number[][], JcDotQd: ArrayLike<number>): { qdd: number[]; lambda: number[] } {
  const n = M.length;
  const k = Jc.length;
  const K = zerosM(n + k, n + k);
  const rhs = new Array(n + k).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) K[i][j] = M[i][j];
    for (let j = 0; j < k; j++) K[i][n + j] = -Jc[j][i];
    rhs[i] = tau[i] - h[i];
  }
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < n; j++) K[n + i][j] = Jc[i][j];
    rhs[n + i] = -JcDotQd[i];
  }
  const sol = solveGeneral(K, rhs);
  return { qdd: sol.slice(0, n), lambda: sol.slice(n) };
}

/**
 * Constrained forward dynamics of a chain whose EE point is held (rows = task rows of the EE
 * Jacobian, default planar [x, y] / spatial [x, y, z]). λ is the force on the robot at the EE.
 */
export function chainConstrainedDynamics(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, tau: ArrayLike<number>, rows?: number[]): { qdd: number[]; lambda: number[] } {
  const r = rows ?? (model.planar ? [0, 1] : [0, 1, 2]);
  const J = chainJacobian(model, q);
  const Jc = r.map((i) => J[i]);
  const bias = chainEEBiasAcceleration(model, q, qd);
  const Mx = crba(model, q);
  const h = nonlinearEffects(model, q, qd);
  return constrainedDynamics(Mx, h, tau, Jc, r.map((i) => bias[i]));
}
