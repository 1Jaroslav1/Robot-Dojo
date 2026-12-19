// T3.5 Simulation and integrators: explicit Euler, semi-implicit (symplectic) Euler, RK4,
// a generic step, a simulate helper with sub-stepping, joint friction and penalty limits.

import { aba, crba, gravityTorques, massMatrixPartials } from "./chain";
import { mulMV, solveSPD } from "./la";
import type { ChainModel } from "./model";

export type IntegratorMethod = "euler" | "semi-implicit" | "rk4";

/**
 * State derivative. `out` is a scratch buffer of the state length: write into it and return
 * nothing (allocation-free), or return a new array.
 */
export type Derivative = (x: ArrayLike<number>, t: number, out: Float64Array) => ArrayLike<number> | void;

interface Scratch {
  k1: Float64Array;
  k2: Float64Array;
  k3: Float64Array;
  k4: Float64Array;
  tmp: Float64Array;
}
const scratch = new Map<number, Scratch>();
function getScratch(n: number): Scratch {
  let s = scratch.get(n);
  if (!s) {
    s = { k1: new Float64Array(n), k2: new Float64Array(n), k3: new Float64Array(n), k4: new Float64Array(n), tmp: new Float64Array(n) };
    scratch.set(n, s);
  }
  return s;
}

function evalF(f: Derivative, x: ArrayLike<number>, t: number, out: Float64Array): Float64Array {
  const r = f(x, t, out);
  if (r && r !== out) for (let i = 0; i < out.length; i++) out[i] = r[i];
  return out;
}

/**
 * One integration step of size dt. For 'semi-implicit' the state must be laid out as
 * [positions (n); velocities (n)] with f returning [ṗositions; accelerations]: velocities are
 * updated first, then positions use the new velocities (f re-evaluated for the position rate).
 * Writes into `out` when given (may alias `state`), else returns a new array.
 */
export function step(state: ArrayLike<number>, dt: number, f: Derivative, method: IntegratorMethod = "rk4", t = 0, out?: number[] | Float64Array): number[] {
  const n = state.length;
  const s = getScratch(n);
  const res = (out ?? new Array(n)) as number[];
  if (method === "euler") {
    const k1 = evalF(f, state, t, s.k1);
    for (let i = 0; i < n; i++) res[i] = state[i] + dt * k1[i];
  } else if (method === "semi-implicit") {
    const h = n >> 1;
    const k1 = evalF(f, state, t, s.k1);
    const tmp = s.tmp;
    for (let i = 0; i < n; i++) tmp[i] = state[i];
    for (let i = h; i < n; i++) tmp[i] = state[i] + dt * k1[i];
    const k2 = evalF(f, tmp, t, s.k2);
    for (let i = 0; i < h; i++) res[i] = state[i] + dt * k2[i];
    for (let i = h; i < n; i++) res[i] = tmp[i];
  } else {
    const { k1: a, k2: b, k3: c, k4: d, tmp } = s;
    evalF(f, state, t, a);
    for (let i = 0; i < n; i++) tmp[i] = state[i] + 0.5 * dt * a[i];
    evalF(f, tmp, t + 0.5 * dt, b);
    for (let i = 0; i < n; i++) tmp[i] = state[i] + 0.5 * dt * b[i];
    evalF(f, tmp, t + 0.5 * dt, c);
    for (let i = 0; i < n; i++) tmp[i] = state[i] + dt * c[i];
    evalF(f, tmp, t + dt, d);
    for (let i = 0; i < n; i++) res[i] = state[i] + (dt / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
  }
  return res;
}

export interface SimulateOptions {
  method?: IntegratorMethod;
  /** integration sub-steps per recorded sample interval `dt` (default 1) */
  substeps?: number;
  t0?: number;
  /** called after every recorded sample; return true to stop early */
  onSample?: (t: number, x: number[]) => boolean | void;
  /** optional projection after every sub-step (e.g. quaternion renormalisation) */
  post?: (x: number[]) => void;
}

/**
 * Integrate from x0 over `duration`, recording every `dt` (each split in `substeps` steps).
 */
export function simulate(x0: ArrayLike<number>, duration: number, dt: number, f: Derivative, opts: SimulateOptions = {}): { t: number[]; x: number[][] } {
  const sub = Math.max(1, Math.floor(opts.substeps ?? 1));
  const h = dt / sub;
  const method = opts.method ?? "rk4";
  let x = Array.from(x0);
  let t = opts.t0 ?? 0;
  const T: number[] = [t];
  const X: number[][] = [x.slice()];
  const steps = Math.round(duration / dt);
  for (let k = 0; k < steps; k++) {
    for (let s = 0; s < sub; s++) {
      step(x, h, f, method, t, x);
      if (opts.post) opts.post(x);
      t += h;
    }
    T.push(t);
    X.push(x.slice());
    if (opts.onSample && opts.onSample(t, x)) break;
  }
  return { t: T, x: X };
}

/** Smooth joint friction τ_f = −(b q̇ + F_c tanh(q̇/ε)). */
export function jointFrictionTorque(qd: number, viscous: number, coulomb: number, eps = 1e-3): number {
  return -(viscous * qd + coulomb * Math.tanh(qd / eps));
}

/** Penalty joint-limit torque: spring-damper pushing back when q leaves [lower, upper]. */
export function jointLimitTorque(q: number, qd: number, lower: number, upper: number, k = 1000, d = 10): number {
  if (q < lower) return k * (lower - q) - (qd < 0 ? d * qd : 0);
  if (q > upper) return -k * (q - upper) - (qd > 0 ? d * qd : 0);
  return 0;
}

export interface ChainDerivativeOptions {
  /** torque callback τ(t, q, q̇) or constant τ (default zero) */
  tau?: ArrayLike<number> | ((t: number, q: ArrayLike<number>, qd: ArrayLike<number>) => ArrayLike<number>);
  /** EE wrench on the robot, constant or callback */
  fExt?: ArrayLike<number> | ((t: number, q: ArrayLike<number>, qd: ArrayLike<number>) => ArrayLike<number> | undefined);
  /** use joint damping/coulomb from the model (default false) */
  friction?: boolean;
  /** use model joint limits with penalty (default false) */
  limits?: { k?: number; d?: number } | boolean;
}

/**
 * Build the state derivative f(x) for x = [q; q̇] of a chain using ABA forward dynamics.
 */
export function chainDerivative(model: ChainModel, opts: ChainDerivativeOptions = {}): Derivative {
  const n = model.joints.length;
  const q = new Float64Array(n);
  const qd = new Float64Array(n);
  const tauBuf = new Float64Array(n);
  const qdd = new Float64Array(n);
  const lk = typeof opts.limits === "object" ? opts.limits.k : undefined;
  const ld = typeof opts.limits === "object" ? opts.limits.d : undefined;
  return (x, t, out) => {
    for (let i = 0; i < n; i++) {
      q[i] = x[i];
      qd[i] = x[n + i];
    }
    const tauIn = typeof opts.tau === "function" ? opts.tau(t, q, qd) : opts.tau;
    for (let i = 0; i < n; i++) {
      let ti = tauIn ? tauIn[i] : 0;
      const J = model.joints[i];
      if (opts.friction) ti += jointFrictionTorque(qd[i], J.damping ?? 0, J.coulomb ?? 0);
      if (opts.limits && J.lower !== undefined && J.upper !== undefined) ti += jointLimitTorque(q[i], qd[i], J.lower, J.upper, lk, ld);
      tauBuf[i] = ti;
    }
    const fExt = typeof opts.fExt === "function" ? opts.fExt(t, q, qd) : opts.fExt;
    aba(model, q, qd, tauBuf, { fExt, out: qdd });
    for (let i = 0; i < n; i++) {
      out[i] = qd[i];
      out[n + i] = qdd[i];
    }
  };
}

// ---------------------------------------------------------------------------------------------
// Symplectic (momentum-form) integrators for chains
// ---------------------------------------------------------------------------------------------
//
// The generic 'semi-implicit' step updates velocities then positions. For M(q)-dependent systems
// that velocity form is not symplectic and its energy can drift by several percent (double
// pendulum, dt = 1 ms, 20 s: ~4%). The momentum form below is the true symplectic Euler: with
// p = M(q) q̇ and ∂L/∂q_i = ½ q̇ᵀ ∂_i M q̇ − g_i(q),
//   p⁺ = p + dt (τ + ∂L/∂q(q, M(q)⁻¹ p⁺))      (implicit in p⁺, fixed-point iteration)
//   q⁺ = q + dt M(q)⁻¹ p⁺,   q̇⁺ = M(q⁺)⁻¹ p⁺.

function dLdq(dM: number[][][], v: ArrayLike<number>, g: ArrayLike<number>, i: number): number {
  const D = dM[i];
  let s = 0;
  for (let a = 0; a < v.length; a++) {
    const Da = D[a];
    let t = 0;
    for (let b = 0; b < v.length; b++) t += Da[b] * v[b];
    s += v[a] * t;
  }
  return 0.5 * s - g[i];
}

/** One step of momentum-form symplectic Euler (semi-implicit) for a chain; τ held constant. */
export function chainSymplecticEulerStep(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, dt: number, tau?: ArrayLike<number>, maxIter = 20): { q: number[]; qd: number[] } {
  const n = q.length;
  const M = crba(model, q);
  const p = mulMV(M, qd);
  const g = gravityTorques(model, q);
  const dM = massMatrixPartials(model, q);
  let v = Array.from(qd);
  let pn = p;
  for (let it = 0; it < maxIter; it++) {
    pn = p.map((pi, i) => pi + dt * ((tau ? tau[i] : 0) + dLdq(dM, v, g, i)));
    const vn = solveSPD(M, pn);
    let d = 0;
    for (let i = 0; i < n; i++) d = Math.max(d, Math.abs(vn[i] - v[i]));
    v = vn;
    if (d < 1e-14) break;
  }
  const q1 = Array.from(q, (x, i) => x + dt * v[i]);
  return { q: q1, qd: solveSPD(crba(model, q1), pn) };
}

/**
 * One step of the generalised Störmer–Verlet (leapfrog) scheme for a chain — second-order,
 * symplectic, semi-implicit: half kick (implicit in p), drift (implicit in q), half kick (explicit).
 */
export function chainLeapfrogStep(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, dt: number, tau?: ArrayLike<number>, maxIter = 20): { q: number[]; qd: number[] } {
  const n = q.length;
  const h = dt / 2;
  const M0 = crba(model, q);
  const p = mulMV(M0, qd);
  const g0 = gravityTorques(model, q);
  const dM0 = massMatrixPartials(model, q);
  let v = Array.from(qd);
  let ph = p;
  for (let it = 0; it < maxIter; it++) {
    ph = p.map((pi, i) => pi + h * ((tau ? tau[i] : 0) + dLdq(dM0, v, g0, i)));
    const vn = solveSPD(M0, ph);
    let d = 0;
    for (let i = 0; i < n; i++) d = Math.max(d, Math.abs(vn[i] - v[i]));
    v = vn;
    if (d < 1e-14) break;
  }
  const v0 = v;
  let q1 = Array.from(q, (x, i) => x + dt * v0[i]);
  let v1 = v0;
  for (let it = 0; it < maxIter; it++) {
    v1 = solveSPD(crba(model, q1), ph);
    const qn = Array.from(q, (x, i) => x + h * (v0[i] + v1[i]));
    let d = 0;
    for (let i = 0; i < n; i++) d = Math.max(d, Math.abs(qn[i] - q1[i]));
    q1 = qn;
    if (d < 1e-15) break;
  }
  const M1 = crba(model, q1);
  v1 = solveSPD(M1, ph);
  const g1 = gravityTorques(model, q1);
  const dM1 = massMatrixPartials(model, q1);
  const p1 = ph.map((pi, i) => pi + h * ((tau ? tau[i] : 0) + dLdq(dM1, v1, g1, i)));
  return { q: q1, qd: solveSPD(M1, p1) };
}
