// Module 6: quadrotor model and control (DECISIONS P10: X configuration, f = kω², drag torque bω²,
// alternating spin, body z up; world z up, gravity −z; quaternions Hamilton (w,x,y,z)).
//
// Rotor layout (body frame, x forward, y left, z up): rotor i at angle 45°, 135°, 225°, 315°
// (1 front-left, 2 rear-left, 3 rear-right, 4 front-right). Rotors 1 and 3 spin counter-clockwise
// seen from above and produce a yaw reaction torque −bω²; rotors 2 and 4 spin clockwise (+bω²).

import { createPID, type PidController } from "./control";
import { invGeneral, qNormalize, qToR, solveGeneral, zerosM, type M, type V } from "./la";

export interface QuadParams {
  mass: number;
  /** distance from the centre to each rotor (m) */
  armLength: number;
  /** thrust coefficient: f = k ω² (N·s²) */
  k: number;
  /** drag-torque coefficient: m = b ω² (N·m·s²) */
  b: number;
  /** principal inertia [Ixx, Iyy, Izz] (kg·m²) */
  inertia: [number, number, number];
  /** first-order rotor time constant (s); 0 = instantaneous */
  motorTau: number;
  omegaMin: number;
  omegaMax: number;
  /** linear aerodynamic drag coefficient on the relative air velocity (N·s/m) */
  drag: number;
  g: number;
}

export const DEFAULT_QUAD: QuadParams = {
  mass: 1,
  armLength: 0.2,
  k: 1e-5,
  b: 1.6e-7,
  inertia: [0.01, 0.01, 0.018],
  motorTau: 0.02,
  omegaMin: 0,
  omegaMax: 1000,
  drag: 0.1,
  g: 9.81,
};

export function quadParams(p: Partial<QuadParams> = {}): QuadParams {
  return { ...DEFAULT_QUAD, ...p };
}

const SPIN = [-1, 1, -1, 1];
const ANG = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];

/** Rotor positions in the body frame. */
export function quadRotorPositions(p: QuadParams): number[][] {
  return ANG.map((a) => [p.armLength * Math.cos(a), p.armLength * Math.sin(a), 0]);
}

/** Hover thrust per rotor = m g / 4 (N). */
export function quadHoverThrust(p: QuadParams = DEFAULT_QUAD): number {
  return (p.mass * p.g) / 4;
}

/** Rotor speed at hover ω = √(mg / 4k). */
export function quadHoverSpeed(p: QuadParams = DEFAULT_QUAD): number {
  return Math.sqrt(quadHoverThrust(p) / p.k);
}

/**
 * Allocation (mixer) matrix A: [T; τx; τy; τz] = A f with rotor thrusts f (N). Rows: total thrust,
 * roll torque Σ y_i f_i, pitch torque −Σ x_i f_i, yaw torque Σ s_i (b/k) f_i.
 * Multiply by k (columns) to map ω² instead of thrusts.
 */
export function quadAllocationMatrix(p: QuadParams = DEFAULT_QUAD): number[][] {
  const r = quadRotorPositions(p);
  return [
    [1, 1, 1, 1],
    r.map((ri) => ri[1]),
    r.map((ri) => -ri[0]),
    SPIN.map((s) => (s * p.b) / p.k),
  ];
}

/** Inverse allocation matrix f = A⁻¹ [T; τ]. */
export function quadAllocationInverse(p: QuadParams = DEFAULT_QUAD): number[][] {
  return invGeneral(quadAllocationMatrix(p));
}

/** Rotor speeds for a commanded thrust and body torque, thrusts clamped to [k ωmin², k ωmax²]. */
export function quadMixer(p: QuadParams, thrust: number, torque: ArrayLike<number>): number[] {
  const f = solveGeneral(quadAllocationMatrix(p), [thrust, torque[0], torque[1], torque[2]]);
  const fmin = p.k * p.omegaMin * p.omegaMin;
  const fmax = p.k * p.omegaMax * p.omegaMax;
  return f.map((fi) => Math.sqrt(Math.min(fmax, Math.max(fmin, fi)) / p.k));
}

/** State layout: [p(3), v(3), q(4: w,x,y,z), ω_B(3), rotor speeds Ω(4)] — 17 numbers. */
export const QUAD_STATE_SIZE = 17;

export function quadInitialState(opts: { p?: number[]; v?: number[]; q?: number[]; omega?: number[]; rotors?: number[]; params?: QuadParams } = {}): number[] {
  const hs = quadHoverSpeed(opts.params ?? DEFAULT_QUAD);
  return [
    ...(opts.p ?? [0, 0, 0]),
    ...(opts.v ?? [0, 0, 0]),
    ...(opts.q ?? [1, 0, 0, 0]),
    ...(opts.omega ?? [0, 0, 0]),
    ...(opts.rotors ?? [hs, hs, hs, hs]),
  ];
}

/**
 * 6-DoF quadrotor dynamics: m v̇ = C_IB [0,0,T] − m g e_z − c (v − v_wind), q̇ = ½ q ⊗ (0, ω_B),
 * I ω̇ = τ − ω × Iω, rotors Ω̇ = (sat(Ω_cmd) − Ω)/τ_m. Writes into `out` (length 17).
 */
export function quadDerivative(p: QuadParams, x: ArrayLike<number>, omegaCmd: ArrayLike<number>, wind: ArrayLike<number> | null, out: number[] | Float64Array): void {
  const qw = x[6], qx = x[7], qy = x[8], qz = x[9];
  const wx = x[10], wy = x[11], wz = x[12];
  const L = p.armLength / Math.SQRT2;
  const f0 = p.k * x[13] * x[13];
  const f1 = p.k * x[14] * x[14];
  const f2 = p.k * x[15] * x[15];
  const f3 = p.k * x[16] * x[16];
  const T = f0 + f1 + f2 + f3;
  // rotor positions (±L, ±L): 1 (+,+), 2 (−,+), 3 (−,−), 4 (+,−)
  const tx = L * (f0 + f1 - f2 - f3);
  const ty = -L * (f0 - f1 - f2 + f3);
  const tz = (p.b / p.k) * (-f0 + f1 - f2 + f3);
  // third column of R
  const r02 = 2 * (qx * qz + qw * qy);
  const r12 = 2 * (qy * qz - qw * qx);
  const r22 = 1 - 2 * (qx * qx + qy * qy);
  const vwx = wind ? wind[0] : 0, vwy = wind ? wind[1] : 0, vwz = wind ? wind[2] : 0;
  out[0] = x[3];
  out[1] = x[4];
  out[2] = x[5];
  out[3] = (r02 * T - p.drag * (x[3] - vwx)) / p.mass;
  out[4] = (r12 * T - p.drag * (x[4] - vwy)) / p.mass;
  out[5] = (r22 * T - p.drag * (x[5] - vwz)) / p.mass - p.g;
  out[6] = 0.5 * (-qx * wx - qy * wy - qz * wz);
  out[7] = 0.5 * (qw * wx + qy * wz - qz * wy);
  out[8] = 0.5 * (qw * wy - qx * wz + qz * wx);
  out[9] = 0.5 * (qw * wz + qx * wy - qy * wx);
  const [Ix, Iy, Iz] = p.inertia;
  out[10] = (tx - (wy * Iz * wz - wz * Iy * wy)) / Ix;
  out[11] = (ty - (wz * Ix * wx - wx * Iz * wz)) / Iy;
  out[12] = (tz - (wx * Iy * wy - wy * Ix * wx)) / Iz;
  for (let i = 0; i < 4; i++) {
    const c = Math.min(p.omegaMax, Math.max(p.omegaMin, omegaCmd[i]));
    out[13 + i] = p.motorTau > 0 ? (c - x[13 + i]) / p.motorTau : 0;
  }
}

const qk1 = new Float64Array(17), qk2 = new Float64Array(17), qk3 = new Float64Array(17), qk4 = new Float64Array(17), qtmp = new Float64Array(17);

/**
 * One RK4 step of the quadrotor (quaternion renormalised). With motorTau = 0 the rotors jump to
 * the saturated command. Writes into `out` if given (may alias x). Allocation-free with `out`.
 */
export function quadStep(p: QuadParams, x: ArrayLike<number>, omegaCmd: ArrayLike<number>, dt: number, wind: ArrayLike<number> | null = null, out?: number[] | Float64Array): number[] {
  const res = (out ?? new Array(17)) as number[];
  if (p.motorTau <= 0) {
    // instantaneous rotors
    for (let i = 0; i < 17; i++) qtmp[i] = x[i];
    for (let i = 0; i < 4; i++) qtmp[13 + i] = Math.min(p.omegaMax, Math.max(p.omegaMin, omegaCmd[i]));
    x = qtmp.slice();
  }
  quadDerivative(p, x, omegaCmd, wind, qk1);
  for (let i = 0; i < 17; i++) qtmp[i] = x[i] + 0.5 * dt * qk1[i];
  quadDerivative(p, qtmp, omegaCmd, wind, qk2);
  for (let i = 0; i < 17; i++) qtmp[i] = x[i] + 0.5 * dt * qk2[i];
  quadDerivative(p, qtmp, omegaCmd, wind, qk3);
  for (let i = 0; i < 17; i++) qtmp[i] = x[i] + dt * qk3[i];
  quadDerivative(p, qtmp, omegaCmd, wind, qk4);
  for (let i = 0; i < 17; i++) res[i] = x[i] + (dt / 6) * (qk1[i] + 2 * qk2[i] + 2 * qk3[i] + qk4[i]);
  qNormalize(res, 6);
  return res;
}

// ---------------------------------------------------------------------------------------------
// Control
// ---------------------------------------------------------------------------------------------

export interface QuadReference {
  p: ArrayLike<number>;
  v?: ArrayLike<number>;
  a?: ArrayLike<number>;
  yaw?: number;
}

/** Desired rotation from a desired thrust direction b3 and yaw (Lee et al. construction). */
function attitudeFromThrust(F: ArrayLike<number>, yaw: number): M {
  const n = Math.hypot(F[0], F[1], F[2]);
  const b3 = n > 1e-9 ? [F[0] / n, F[1] / n, F[2] / n] : [0, 0, 1];
  const b1c = [Math.cos(yaw), Math.sin(yaw), 0];
  let b2 = [b3[1] * b1c[2] - b3[2] * b1c[1], b3[2] * b1c[0] - b3[0] * b1c[2], b3[0] * b1c[1] - b3[1] * b1c[0]];
  const nb2 = Math.hypot(b2[0], b2[1], b2[2]);
  b2 = nb2 > 1e-9 ? b2.map((v) => v / nb2) : [0, 1, 0];
  const b1 = [b2[1] * b3[2] - b2[2] * b3[1], b2[2] * b3[0] - b2[0] * b3[2], b2[0] * b3[1] - b2[1] * b3[0]];
  return [
    [b1[0], b2[0], b3[0]],
    [b1[1], b2[1], b3[1]],
    [b1[2], b2[2], b3[2]],
  ];
}

/** Attitude error e_R = ½ vee(R_dᵀ R − Rᵀ R_d) (body frame). */
export function so3AttitudeError(R: number[][], Rd: number[][]): number[] {
  const E = zerosM(3, 3);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      let a = 0;
      let b = 0;
      for (let k = 0; k < 3; k++) {
        a += Rd[k][i] * R[k][j];
        b += R[k][i] * Rd[k][j];
      }
      E[i][j] = a - b;
    }
  return [0.5 * E[2][1], 0.5 * E[0][2], 0.5 * E[1][0]];
}

export interface GeometricGains {
  kx: number;
  kv: number;
  kR: number;
  kW: number;
}

export const DEFAULT_GEOMETRIC_GAINS: GeometricGains = { kx: 6, kv: 4, kR: 1.2, kW: 0.15 };

/**
 * Geometric tracking controller on SE(3) (T. Lee, M. Leok, N. H. McClamroch, CDC 2010), adapted to
 * z-up: F_d = −kx e_x − kv e_v + m g e_z + m ẍ_d, f = F_d · R e_z, M = −kR e_R − kW e_Ω + Ω × JΩ.
 * Returns rotor speed commands plus thrust/torque.
 */
export function geometricController(p: QuadParams, x: ArrayLike<number>, ref: QuadReference, gains: GeometricGains = DEFAULT_GEOMETRIC_GAINS): { omegaCmd: number[]; thrust: number; torque: number[]; Rd: number[][] } {
  const R = qToR([x[6], x[7], x[8], x[9]]);
  const ex = [x[0] - ref.p[0], x[1] - ref.p[1], x[2] - ref.p[2]];
  const rv = ref.v ?? [0, 0, 0];
  const ra = ref.a ?? [0, 0, 0];
  const ev = [x[3] - rv[0], x[4] - rv[1], x[5] - rv[2]];
  const F = [0, 1, 2].map((i) => -gains.kx * ex[i] - gains.kv * ev[i] + p.mass * ra[i] + (i === 2 ? p.mass * p.g : 0));
  const Rd = attitudeFromThrust(F, ref.yaw ?? 0);
  const thrust = Math.max(0, F[0] * R[0][2] + F[1] * R[1][2] + F[2] * R[2][2]);
  const eR = so3AttitudeError(R, Rd);
  const W = [x[10], x[11], x[12]];
  const I = p.inertia;
  const JW = [I[0] * W[0], I[1] * W[1], I[2] * W[2]];
  const gyro = [W[1] * JW[2] - W[2] * JW[1], W[2] * JW[0] - W[0] * JW[2], W[0] * JW[1] - W[1] * JW[0]];
  const torque = [0, 1, 2].map((i) => -gains.kR * eR[i] - gains.kW * W[i] + gyro[i]);
  return { omegaCmd: quadMixer(p, thrust, torque), thrust, torque, Rd };
}

export interface CascadedGains {
  /** position P (1/s) → velocity setpoint, clamped to vMax */
  posP: number;
  vMax: number;
  /** velocity PID → acceleration (per axis xy, z) */
  velXY: { kp: number; ki: number; kd: number };
  velZ: { kp: number; ki: number; kd: number };
  /** max tilt (rad) */
  maxTilt: number;
  /** attitude P (1/s) → body-rate setpoint */
  attP: [number, number, number];
  /** body-rate PID (1/s², multiplied by inertia) */
  rate: { kp: [number, number, number]; ki: [number, number, number]; kd: [number, number, number] };
}

export const DEFAULT_CASCADED_GAINS: CascadedGains = {
  posP: 1.5,
  vMax: 3,
  velXY: { kp: 3, ki: 1, kd: 0 },
  velZ: { kp: 4, ki: 2, kd: 0 },
  maxTilt: 0.6,
  attP: [8, 8, 4],
  rate: { kp: [25, 25, 10], ki: [5, 5, 2], kd: [0, 0, 0] },
};

export interface CascadedController {
  /** returns rotor speed commands for state x and reference */
  update(x: ArrayLike<number>, ref: QuadReference, dt: number): number[];
  reset(): void;
  /** last internal setpoints (for plotting) */
  readonly last: { accSp: number[]; Rd: number[][]; rateSp: number[]; thrust: number; torque: number[] };
}

/**
 * Cascaded PID: position P → velocity PID (with anti-windup) → thrust vector → attitude P (on SO(3)
 * error) → body-rate PID → torque → mixer.
 */
export function createCascadedController(p: QuadParams = DEFAULT_QUAD, gains: CascadedGains = DEFAULT_CASCADED_GAINS): CascadedController {
  const accLim = 2 * p.g;
  const vel: PidController[] = [
    createPID({ ...gains.velXY, uMin: -accLim, uMax: accLim, iMax: 5 }),
    createPID({ ...gains.velXY, uMin: -accLim, uMax: accLim, iMax: 5 }),
    createPID({ ...gains.velZ, uMin: -accLim, uMax: accLim, iMax: 5 }),
  ];
  const rate: PidController[] = [0, 1, 2].map((i) => createPID({ kp: gains.rate.kp[i], ki: gains.rate.ki[i], kd: gains.rate.kd[i], iMax: 1 }));
  const last = { accSp: [0, 0, 0], Rd: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as M, rateSp: [0, 0, 0], thrust: 0, torque: [0, 0, 0] };
  return {
    update(x, ref, dt) {
      const rv = ref.v ?? [0, 0, 0];
      const ra = ref.a ?? [0, 0, 0];
      // position → velocity setpoint
      const vsp = [0, 1, 2].map((i) => rv[i] + gains.posP * (ref.p[i] - x[i]));
      const vn = Math.hypot(vsp[0], vsp[1], vsp[2]);
      if (vn > gains.vMax) for (let i = 0; i < 3; i++) vsp[i] *= gains.vMax / vn;
      // velocity PID → acceleration setpoint
      const acc = [0, 1, 2].map((i) => ra[i] + vel[i].update(vsp[i] - x[3 + i], dt));
      // thrust vector with tilt limit
      const F = [p.mass * acc[0], p.mass * acc[1], p.mass * (acc[2] + p.g)];
      F[2] = Math.max(F[2], 0.1 * p.mass * p.g);
      const horiz = Math.hypot(F[0], F[1]);
      const maxH = F[2] * Math.tan(gains.maxTilt);
      if (horiz > maxH) {
        F[0] *= maxH / horiz;
        F[1] *= maxH / horiz;
      }
      const R = qToR([x[6], x[7], x[8], x[9]]);
      const Rd = attitudeFromThrust(F, ref.yaw ?? 0);
      const thrust = Math.max(0, F[0] * R[0][2] + F[1] * R[1][2] + F[2] * R[2][2]);
      // attitude P → rate setpoint
      const eR = so3AttitudeError(R, Rd);
      const rateSp = eR.map((e, i) => -gains.attP[i] * e);
      // rate PID → torque
      const w = [x[10], x[11], x[12]];
      const I = p.inertia;
      const torque = [0, 1, 2].map((i) => I[i] * rate[i].update(rateSp[i] - w[i], dt));
      torque[0] += w[1] * I[2] * w[2] - w[2] * I[1] * w[1];
      torque[1] += w[2] * I[0] * w[0] - w[0] * I[2] * w[2];
      torque[2] += w[0] * I[1] * w[1] - w[1] * I[0] * w[0];
      last.accSp = acc;
      last.Rd = Rd;
      last.rateSp = rateSp;
      last.thrust = thrust;
      last.torque = torque;
      return quadMixer(p, thrust, torque);
    },
    reset() {
      vel.forEach((c) => c.reset());
      rate.forEach((c) => c.reset());
    },
    get last() {
      return last;
    },
  };
}

/** Linearised hover: horizontal acceleration ≈ g·θ for a small pitch θ (x) and −g·φ for roll (y). */
export function quadHoverLinearAcceleration(pitch: number, roll: number, g = 9.81): number[] {
  return [g * pitch, -g * roll, 0];
}

// ---------------------------------------------------------------------------------------------
// Minimum-snap trajectory
// ---------------------------------------------------------------------------------------------

export interface MinSnapTrajectory {
  /** segment durations */
  times: number[];
  /** coeffs[axis][segment] = c0..c7, p(τ) = Σ c_k τ^k on τ ∈ [0, T_seg] */
  coeffs: number[][][];
  duration: number;
  /** evaluate derivative `order` (0..7) of every axis at time t (clamped to [0, duration]) */
  evaluate(t: number, order?: number): number[];
}

function fact(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
/** k-th derivative coefficient factor of τ^i: i!/(i−k)! */
function dcoef(i: number, k: number): number {
  return i < k ? 0 : fact(i) / fact(i - k);
}
function polyDeriv(c: ArrayLike<number>, t: number, k: number): number {
  let s = 0;
  for (let i = k; i < c.length; i++) s += dcoef(i, k) * Math.pow(t, i - k) * c[i];
  return s;
}

/**
 * Minimum-snap piecewise 7th-order polynomial through waypoints (one per row, any dimension), with
 * given segment durations. Per axis: min Σ ∫ (p⁗)² s.t. waypoint positions, rest at both ends
 * (velocity, acceleration, jerk = 0) and continuity of derivatives 1..4 at interior waypoints,
 * solved in closed form from the KKT system.
 */
export function minimumSnapTrajectory(waypoints: number[][], times: number[]): MinSnapTrajectory {
  const N = waypoints.length - 1;
  if (N < 1 || times.length !== N) throw new Error("minimumSnapTrajectory: need K ≥ 2 waypoints and K−1 durations");
  const dim = waypoints[0].length;
  const nv = 8 * N;
  // cost Hessian
  const H = zerosM(nv, nv);
  for (let s = 0; s < N; s++) {
    const T = times[s];
    for (let i = 4; i < 8; i++)
      for (let j = 4; j < 8; j++) {
        const pw = i + j - 7;
        H[8 * s + i][8 * s + j] = (dcoef(i, 4) * dcoef(j, 4) * Math.pow(T, pw)) / pw;
      }
  }
  const coeffs: number[][][] = [];
  for (let ax = 0; ax < dim; ax++) {
    const Arows: V[] = [];
    const b: V = [];
    const row = () => new Array(nv).fill(0);
    for (let s = 0; s < N; s++) {
      const T = times[s];
      const r0 = row();
      r0[8 * s] = 1;
      Arows.push(r0);
      b.push(waypoints[s][ax]);
      const r1 = row();
      for (let i = 0; i < 8; i++) r1[8 * s + i] = Math.pow(T, i);
      Arows.push(r1);
      b.push(waypoints[s + 1][ax]);
    }
    for (let k = 1; k <= 3; k++) {
      const r0 = row();
      r0[k] = dcoef(k, k);
      Arows.push(r0);
      b.push(0);
      const r1 = row();
      const T = times[N - 1];
      for (let i = k; i < 8; i++) r1[8 * (N - 1) + i] = dcoef(i, k) * Math.pow(T, i - k);
      Arows.push(r1);
      b.push(0);
    }
    for (let s = 0; s < N - 1; s++) {
      const T = times[s];
      for (let k = 1; k <= 4; k++) {
        const r = row();
        for (let i = k; i < 8; i++) r[8 * s + i] = dcoef(i, k) * Math.pow(T, i - k);
        r[8 * (s + 1) + k] -= dcoef(k, k);
        Arows.push(r);
        b.push(0);
      }
    }
    const nc = Arows.length;
    const K = zerosM(nv + nc, nv + nc);
    const rhs = new Array(nv + nc).fill(0);
    for (let i = 0; i < nv; i++) for (let j = 0; j < nv; j++) K[i][j] = H[i][j];
    for (let c = 0; c < nc; c++) {
      for (let j = 0; j < nv; j++) {
        K[nv + c][j] = Arows[c][j];
        K[j][nv + c] = Arows[c][j];
      }
      rhs[nv + c] = b[c];
    }
    const sol = solveGeneral(K, rhs);
    const segs: number[][] = [];
    for (let s = 0; s < N; s++) segs.push(sol.slice(8 * s, 8 * s + 8));
    coeffs.push(segs);
  }
  const duration = times.reduce((a, c) => a + c, 0);
  return {
    times,
    coeffs,
    duration,
    evaluate(t, order = 0) {
      let tt = Math.min(Math.max(t, 0), duration);
      let s = 0;
      while (s < N - 1 && tt > times[s]) {
        tt -= times[s];
        s++;
      }
      tt = Math.min(tt, times[s]);
      return coeffs.map((ax) => polyDeriv(ax[s], tt, order));
    },
  };
}

/** Rotation matrix of the quadrotor state's quaternion. */
export function quadRotation(x: ArrayLike<number>): number[][] {
  return qToR([x[6], x[7], x[8], x[9]]);
}
