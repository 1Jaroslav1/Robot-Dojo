// Rigid-body algorithms for serial chains (T3.2–T3.4):
// kinematics, geometric Jacobian, RNEA, CRBA, ABA, projected Newton–Euler, ∂M/∂q, Coriolis matrix,
// energies and the closed-form 2R point-mass model.
//
// Internally everything is expressed in the world frame. Spatial vectors are 6-vectors in
// (angular; linear) order referred to the world origin (Featherstone style); this is a private detail.
// Public Jacobians and wrenches follow DECISIONS P6: linear first, J = [J_P; J_R], F = [f; m].

import type { ChainModel } from "./model";
import { cholInPlace, cholSolveInPlace, zerosM, type M, type V } from "./la";

// ---------------------------------------------------------------------------------------------
// Workspace (allocation-free hot path)
// ---------------------------------------------------------------------------------------------

interface WS {
  n: number;
  rev: Uint8Array;
  axis: Float64Array; // 3n local
  oR: Float64Array; // 9n
  oP: Float64Array; // 3n
  mass: Float64Array; // n
  comL: Float64Array; // 3n
  IL: Float64Array; // 9n
  bR: Float64Array; // 9
  bP: Float64Array; // 3
  ee: Float64Array; // 3
  grav: Float64Array; // 3
  // kinematic state
  R: Float64Array; // 9n link rotations (world)
  p: Float64Array; // 3n joint/link origins (world)
  z: Float64Array; // 3n joint axes (world)
  c: Float64Array; // 3n COMs (world)
  Iw: Float64Array; // 9n inertias about COM (world)
  S: Float64Array; // 6n motion subspaces
  v: Float64Array; // 6n
  a: Float64Array; // 6n
  f: Float64Array; // 6n
  // ABA
  IA: Float64Array; // 36n
  pA: Float64Array; // 6n
  U: Float64Array; // 6n
  D: Float64Array; // n
  u: Float64Array; // n
  cb: Float64Array; // 6n
  t9: Float64Array;
  t9b: Float64Array;
  t6: Float64Array;
  t6b: Float64Array;
  // CRBA
  Ic: Float64Array; // 13n composite (m, h(3), I_O(9))
  L: Float64Array; // n*n chol
  tn: Float64Array; // n
  tn2: Float64Array; // n
}

const cache = new WeakMap<ChainModel, WS>();

function ws(model: ChainModel): WS {
  let w = cache.get(model);
  if (w) return w;
  const n = model.joints.length;
  const f = (k: number) => new Float64Array(k);
  w = {
    n,
    rev: new Uint8Array(n),
    axis: f(3 * n),
    oR: f(9 * n),
    oP: f(3 * n),
    mass: f(n),
    comL: f(3 * n),
    IL: f(9 * n),
    bR: f(9),
    bP: f(3),
    ee: f(3),
    grav: f(3),
    R: f(9 * n),
    p: f(3 * n),
    z: f(3 * n),
    c: f(3 * n),
    Iw: f(9 * n),
    S: f(6 * n),
    v: f(6 * n),
    a: f(6 * n),
    f: f(6 * n),
    IA: f(36 * n),
    pA: f(6 * n),
    U: f(6 * n),
    D: f(n),
    u: f(n),
    cb: f(6 * n),
    t9: f(9),
    t9b: f(9),
    t6: f(6),
    t6b: f(6),
    Ic: f(13 * n),
    L: f(n * n),
    tn: f(n),
    tn2: f(n),
  };
  for (let i = 0; i < n; i++) {
    const J = model.joints[i];
    const Lk = model.links[i];
    w.rev[i] = J.type === "revolute" ? 1 : 0;
    const an = Math.hypot(J.axis[0], J.axis[1], J.axis[2]);
    for (let k = 0; k < 3; k++) {
      w.axis[3 * i + k] = J.axis[k] / an;
      w.oP[3 * i + k] = J.originPos[k];
      w.comL[3 * i + k] = Lk.com[k];
      for (let l = 0; l < 3; l++) {
        w.oR[9 * i + 3 * k + l] = J.originRot[k][l];
        w.IL[9 * i + 3 * k + l] = Lk.inertia[k][l];
      }
    }
    w.mass[i] = Lk.mass;
  }
  const bR = model.baseRot;
  for (let k = 0; k < 3; k++) {
    for (let l = 0; l < 3; l++) w.bR[3 * k + l] = bR ? bR[k][l] : k === l ? 1 : 0;
    w.bP[k] = model.basePos ? model.basePos[k] : 0;
    w.ee[k] = model.eeOffset[k];
    w.grav[k] = model.gravity[k];
  }
  cache.set(model, w);
  return w;
}

// C = A*B for 3x3 packed matrices at offsets
function mm3(A: Float64Array, ao: number, B: Float64Array, bo: number, C: Float64Array, co: number): void {
  for (let i = 0; i < 3; i++) {
    const a0 = A[ao + 3 * i];
    const a1 = A[ao + 3 * i + 1];
    const a2 = A[ao + 3 * i + 2];
    for (let j = 0; j < 3; j++) C[co + 3 * i + j] = a0 * B[bo + j] + a1 * B[bo + 3 + j] + a2 * B[bo + 6 + j];
  }
}

/** Forward kinematics into the workspace: R, p, z, c, Iw, S. */
function kin(w: WS, q: ArrayLike<number>): void {
  const { n, t9, t9b } = w;
  for (let i = 0; i < n; i++) {
    // parent frame
    const PR = i === 0 ? w.bR : w.R;
    const pro = i === 0 ? 0 : 9 * (i - 1);
    const PP = i === 0 ? w.bP : w.p;
    const ppo = i === 0 ? 0 : 3 * (i - 1);
    // joint frame rotation RJ = PR*oR (into t9)
    mm3(PR, pro, w.oR, 9 * i, t9, 0);
    // joint frame origin pJ = PP + PR*oP
    const ox = w.oP[3 * i];
    const oy = w.oP[3 * i + 1];
    const oz = w.oP[3 * i + 2];
    let px = PP[ppo] + PR[pro] * ox + PR[pro + 1] * oy + PR[pro + 2] * oz;
    let py = PP[ppo + 1] + PR[pro + 3] * ox + PR[pro + 4] * oy + PR[pro + 5] * oz;
    let pz = PP[ppo + 2] + PR[pro + 6] * ox + PR[pro + 7] * oy + PR[pro + 8] * oz;
    const ax = w.axis[3 * i];
    const ay = w.axis[3 * i + 1];
    const az = w.axis[3 * i + 2];
    // world axis
    const zx = t9[0] * ax + t9[1] * ay + t9[2] * az;
    const zy = t9[3] * ax + t9[4] * ay + t9[5] * az;
    const zz = t9[6] * ax + t9[7] * ay + t9[8] * az;
    w.z[3 * i] = zx;
    w.z[3 * i + 1] = zy;
    w.z[3 * i + 2] = zz;
    const ro = 9 * i;
    if (w.rev[i]) {
      const th = q[i];
      const cth = Math.cos(th);
      const sth = Math.sin(th);
      const C = 1 - cth;
      t9b[0] = cth + ax * ax * C;
      t9b[1] = ax * ay * C - az * sth;
      t9b[2] = ax * az * C + ay * sth;
      t9b[3] = ay * ax * C + az * sth;
      t9b[4] = cth + ay * ay * C;
      t9b[5] = ay * az * C - ax * sth;
      t9b[6] = az * ax * C - ay * sth;
      t9b[7] = az * ay * C + ax * sth;
      t9b[8] = cth + az * az * C;
      mm3(t9, 0, t9b, 0, w.R, ro);
    } else {
      for (let k = 0; k < 9; k++) w.R[ro + k] = t9[k];
      px += zx * q[i];
      py += zy * q[i];
      pz += zz * q[i];
    }
    w.p[3 * i] = px;
    w.p[3 * i + 1] = py;
    w.p[3 * i + 2] = pz;
    const R = w.R;
    const cx = w.comL[3 * i];
    const cy = w.comL[3 * i + 1];
    const cz = w.comL[3 * i + 2];
    w.c[3 * i] = px + R[ro] * cx + R[ro + 1] * cy + R[ro + 2] * cz;
    w.c[3 * i + 1] = py + R[ro + 3] * cx + R[ro + 4] * cy + R[ro + 5] * cz;
    w.c[3 * i + 2] = pz + R[ro + 6] * cx + R[ro + 7] * cy + R[ro + 8] * cz;
    // Iw = R IL Rᵀ
    mm3(R, ro, w.IL, ro, t9b, 0);
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++)
        w.Iw[ro + 3 * a + b] = t9b[3 * a] * R[ro + 3 * b] + t9b[3 * a + 1] * R[ro + 3 * b + 1] + t9b[3 * a + 2] * R[ro + 3 * b + 2];
    const so = 6 * i;
    if (w.rev[i]) {
      w.S[so] = zx;
      w.S[so + 1] = zy;
      w.S[so + 2] = zz;
      // p × z
      w.S[so + 3] = py * zz - pz * zy;
      w.S[so + 4] = pz * zx - px * zz;
      w.S[so + 5] = px * zy - py * zx;
    } else {
      w.S[so] = 0;
      w.S[so + 1] = 0;
      w.S[so + 2] = 0;
      w.S[so + 3] = zx;
      w.S[so + 4] = zy;
      w.S[so + 5] = zz;
    }
  }
}

/** out = I_i * x (rigid-body spatial inertia of link i at the world origin). */
function inertiaMul(w: WS, i: number, x: Float64Array, xo: number, out: Float64Array, oo: number): void {
  const m = w.mass[i];
  const cx = w.c[3 * i];
  const cy = w.c[3 * i + 1];
  const cz = w.c[3 * i + 2];
  const wx = x[xo];
  const wy = x[xo + 1];
  const wz = x[xo + 2];
  // vc = xv + w × c
  const vx = x[xo + 3] + wy * cz - wz * cy;
  const vy = x[xo + 4] + wz * cx - wx * cz;
  const vz = x[xo + 5] + wx * cy - wy * cx;
  const I = w.Iw;
  const io = 9 * i;
  const nx = I[io] * wx + I[io + 1] * wy + I[io + 2] * wz + m * (cy * vz - cz * vy);
  const ny = I[io + 3] * wx + I[io + 4] * wy + I[io + 5] * wz + m * (cz * vx - cx * vz);
  const nz = I[io + 6] * wx + I[io + 7] * wy + I[io + 8] * wz + m * (cx * vy - cy * vx);
  out[oo] = nx;
  out[oo + 1] = ny;
  out[oo + 2] = nz;
  out[oo + 3] = m * vx;
  out[oo + 4] = m * vy;
  out[oo + 5] = m * vz;
}

/** out = v ×* f (force cross product). */
function crf(v: Float64Array, vo: number, f: Float64Array, fo: number, out: Float64Array, oo: number): void {
  const wx = v[vo], wy = v[vo + 1], wz = v[vo + 2];
  const ux = v[vo + 3], uy = v[vo + 4], uz = v[vo + 5];
  const nx = f[fo], ny = f[fo + 1], nz = f[fo + 2];
  const fx = f[fo + 3], fy = f[fo + 4], fz = f[fo + 5];
  out[oo] = wy * nz - wz * ny + uy * fz - uz * fy;
  out[oo + 1] = wz * nx - wx * nz + uz * fx - ux * fz;
  out[oo + 2] = wx * ny - wy * nx + ux * fy - uy * fx;
  out[oo + 3] = wy * fz - wz * fy;
  out[oo + 4] = wz * fx - wx * fz;
  out[oo + 5] = wx * fy - wy * fx;
}

/** out = v × m scaled by s (motion cross product), m = S_i. */
function crm(v: Float64Array, vo: number, m: Float64Array, mo: number, s: number, out: Float64Array, oo: number): void {
  const wx = v[vo], wy = v[vo + 1], wz = v[vo + 2];
  const ux = v[vo + 3], uy = v[vo + 4], uz = v[vo + 5];
  const ax = m[mo], ay = m[mo + 1], az = m[mo + 2];
  const bx = m[mo + 3], by = m[mo + 4], bz = m[mo + 5];
  out[oo] = s * (wy * az - wz * ay);
  out[oo + 1] = s * (wz * ax - wx * az);
  out[oo + 2] = s * (wx * ay - wy * ax);
  out[oo + 3] = s * (wy * bz - wz * by + uy * az - uz * ay);
  out[oo + 4] = s * (wz * bx - wx * bz + uz * ax - ux * az);
  out[oo + 5] = s * (wx * by - wy * bx + ux * ay - uy * ax);
}

/** EE point (world) after kin(). */
function eePoint(w: WS, out: number[] | Float64Array): void {
  const i = w.n - 1;
  const ro = 9 * i;
  const e = w.ee;
  for (let k = 0; k < 3; k++) out[k] = w.p[3 * i + k] + w.R[ro + 3 * k] * e[0] + w.R[ro + 3 * k + 1] * e[1] + w.R[ro + 3 * k + 2] * e[2];
}

/** Subtract the spatial force of an EE wrench F=[f; m] (force on the robot) from f_n (world origin). */
function applyExt(w: WS, fExt: ArrayLike<number>, sign: number, target: Float64Array, to: number): void {
  const pe = w.t6b; // reuse 3 entries
  eePoint(w, pe);
  const fx = fExt[0], fy = fExt[1], fz = fExt[2];
  const mx = fExt[3] ?? 0, my = fExt[4] ?? 0, mz = fExt[5] ?? 0;
  target[to] += sign * (mx + pe[1] * fz - pe[2] * fy);
  target[to + 1] += sign * (my + pe[2] * fx - pe[0] * fz);
  target[to + 2] += sign * (mz + pe[0] * fy - pe[1] * fx);
  target[to + 3] += sign * fx;
  target[to + 4] += sign * fy;
  target[to + 5] += sign * fz;
}

// ---------------------------------------------------------------------------------------------
// Kinematics
// ---------------------------------------------------------------------------------------------

export interface ChainKinematics {
  /** link rotation matrices C_IL (world ← link) */
  R: number[][][];
  /** link frame origins (= joint positions) in world */
  p: number[][];
  /** joint axes in world */
  z: number[][];
  /** link COMs in world */
  com: number[][];
  eePos: number[];
  eeRot: number[][];
}

function unpack3x3(a: Float64Array, o: number): M {
  return [
    [a[o], a[o + 1], a[o + 2]],
    [a[o + 3], a[o + 4], a[o + 5]],
    [a[o + 6], a[o + 7], a[o + 8]],
  ];
}

/** Forward kinematics of all links of the dynamics chain. */
export function chainKinematics(model: ChainModel, q: ArrayLike<number>): ChainKinematics {
  const w = ws(model);
  kin(w, q);
  const n = w.n;
  const R: M[] = [];
  const p: V[] = [];
  const z: V[] = [];
  const com: V[] = [];
  for (let i = 0; i < n; i++) {
    R.push(unpack3x3(w.R, 9 * i));
    p.push([w.p[3 * i], w.p[3 * i + 1], w.p[3 * i + 2]]);
    z.push([w.z[3 * i], w.z[3 * i + 1], w.z[3 * i + 2]]);
    com.push([w.c[3 * i], w.c[3 * i + 1], w.c[3 * i + 2]]);
  }
  const ee = [0, 0, 0];
  eePoint(w, ee);
  return { R, p, z, com, eePos: ee, eeRot: R[n - 1] };
}

/** End-effector position in world. */
export function chainEEPosition(model: ChainModel, q: ArrayLike<number>): number[] {
  const w = ws(model);
  kin(w, q);
  const ee = [0, 0, 0];
  eePoint(w, ee);
  return ee;
}

/**
 * Geometric Jacobian (6×n, linear rows first) of a point on link `link` (default: EE point on the
 * last link) in the world frame. Columns beyond `link` are zero.
 */
export function chainJacobian(model: ChainModel, q: ArrayLike<number>, link?: number, pointLocal?: ArrayLike<number>): number[][] {
  const w = ws(model);
  kin(w, q);
  return jacAfterKin(w, link ?? w.n - 1, pointLocal ?? w.ee);
}

function jacAfterKin(w: WS, k: number, pl: ArrayLike<number>): M {
  const n = w.n;
  const ro = 9 * k;
  const x = [0, 0, 0];
  for (let r = 0; r < 3; r++) x[r] = w.p[3 * k + r] + w.R[ro + 3 * r] * pl[0] + w.R[ro + 3 * r + 1] * pl[1] + w.R[ro + 3 * r + 2] * pl[2];
  return jacAtPoint(w, k, x);
}

function jacAtPoint(w: WS, k: number, x: ArrayLike<number>): M {
  const J = zerosM(6, w.n);
  for (let j = 0; j <= k; j++) {
    const zx = w.z[3 * j], zy = w.z[3 * j + 1], zz = w.z[3 * j + 2];
    if (w.rev[j]) {
      const rx = x[0] - w.p[3 * j], ry = x[1] - w.p[3 * j + 1], rz = x[2] - w.p[3 * j + 2];
      J[0][j] = zy * rz - zz * ry;
      J[1][j] = zz * rx - zx * rz;
      J[2][j] = zx * ry - zy * rx;
      J[3][j] = zx;
      J[4][j] = zy;
      J[5][j] = zz;
    } else {
      J[0][j] = zx;
      J[1][j] = zy;
      J[2][j] = zz;
    }
  }
  return J;
}

/** Jacobians of every link COM: translational J_S (3×n) and rotational J_R (3×n). */
export function chainComJacobians(model: ChainModel, q: ArrayLike<number>): { JS: number[][][]; JR: number[][][] } {
  const w = ws(model);
  kin(w, q);
  const JS: M[] = [];
  const JR: M[] = [];
  for (let k = 0; k < w.n; k++) {
    const J = jacAtPoint(w, k, [w.c[3 * k], w.c[3 * k + 1], w.c[3 * k + 2]]);
    JS.push(J.slice(0, 3));
    JR.push(J.slice(3, 6));
  }
  return { JS, JR };
}

/**
 * J̇(q,q̇)·q̇ for the EE point: the EE acceleration [linear; angular] when q̈ = 0 and gravity is off.
 */
export function chainEEBiasAcceleration(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>): number[] {
  const w = ws(model);
  kin(w, q);
  forwardVA(w, qd, null, false);
  const i = w.n - 1;
  const pe = [0, 0, 0];
  eePoint(w, pe);
  const v = w.v, a = w.a, o = 6 * i;
  const wx = v[o], wy = v[o + 1], wz = v[o + 2];
  // point velocity v_p = v_O + ω × p
  const vpx = v[o + 3] + wy * pe[2] - wz * pe[1];
  const vpy = v[o + 4] + wz * pe[0] - wx * pe[2];
  const vpz = v[o + 5] + wx * pe[1] - wy * pe[0];
  const awx = a[o], awy = a[o + 1], awz = a[o + 2];
  return [
    a[o + 3] + awy * pe[2] - awz * pe[1] + wy * vpz - wz * vpy,
    a[o + 4] + awz * pe[0] - awx * pe[2] + wz * vpx - wx * vpz,
    a[o + 5] + awx * pe[1] - awy * pe[0] + wx * vpy - wy * vpx,
    awx,
    awy,
    awz,
  ];
}

/** EE velocity [linear; angular] = J q̇. */
export function chainEEVelocity(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>): number[] {
  const J = chainJacobian(model, q);
  return J.map((r) => r.reduce((s, v, j) => s + v * qd[j], 0));
}

// ---------------------------------------------------------------------------------------------
// RNEA
// ---------------------------------------------------------------------------------------------

/** Forward pass: v_i, a_i (spatial, world origin). qdd null → zero. */
function forwardVA(w: WS, qd: ArrayLike<number>, qdd: ArrayLike<number> | null, gravity: boolean): void {
  const { n, v, a, S } = w;
  const t6 = w.t6;
  for (let i = 0; i < n; i++) {
    const o = 6 * i;
    const po = o - 6;
    const qdi = qd[i];
    const qddi = qdd ? qdd[i] : 0;
    for (let k = 0; k < 6; k++) {
      v[o + k] = (i === 0 ? 0 : v[po + k]) + S[o + k] * qdi;
    }
    crm(v, o, S, o, qdi, t6, 0);
    for (let k = 0; k < 6; k++) {
      let base: number;
      if (i === 0) base = k >= 3 && gravity ? -w.grav[k - 3] : 0;
      else base = a[po + k];
      a[o + k] = base + S[o + k] * qddi + t6[k];
    }
  }
}

export interface RneaOptions {
  /** EE wrench [f(3); m(3)] applied by the environment on the robot (P8). */
  fExt?: ArrayLike<number>;
  /** include gravity (default true) */
  gravity?: boolean;
  /** optional output buffer */
  out?: number[] | Float64Array;
}

/**
 * Recursive Newton–Euler inverse dynamics: τ = M q̈ + b + g − Jᵀ F_ext.
 * Allocation-free when `opts.out` is supplied.
 */
export function rnea(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, qdd: ArrayLike<number>, opts: RneaOptions = {}): number[] {
  const w = ws(model);
  kin(w, q);
  return rneaAfterKin(w, qd, qdd, opts);
}

function rneaAfterKin(w: WS, qd: ArrayLike<number>, qdd: ArrayLike<number> | null, opts: RneaOptions): number[] {
  const { n, v, a, f, S, t6 } = w;
  forwardVA(w, qd, qdd, opts.gravity !== false);
  for (let i = 0; i < n; i++) {
    const o = 6 * i;
    inertiaMul(w, i, a, o, f, o);
    inertiaMul(w, i, v, o, t6, 0);
    crf(v, o, t6, 0, w.t6b, 0);
    for (let k = 0; k < 6; k++) f[o + k] += w.t6b[k];
  }
  if (opts.fExt) applyExt(w, opts.fExt, -1, f, 6 * (n - 1));
  const out = (opts.out ?? new Array(n)) as number[];
  for (let i = n - 1; i >= 0; i--) {
    const o = 6 * i;
    let s = 0;
    for (let k = 0; k < 6; k++) s += S[o + k] * f[o + k];
    out[i] = s;
    if (i > 0) for (let k = 0; k < 6; k++) f[o - 6 + k] += f[o + k];
  }
  return out;
}

/** Gravity torques g(q). */
export function gravityTorques(model: ChainModel, q: ArrayLike<number>): number[] {
  const z = new Array(q.length).fill(0);
  return rnea(model, q, z, z);
}

/** Nonlinear effects h = b(q,q̇) + g(q). */
export function nonlinearEffects(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>): number[] {
  return rnea(model, q, qd, new Array(q.length).fill(0));
}

/** Coriolis and centrifugal vector b(q,q̇) (no gravity). */
export function coriolisCentrifugal(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>): number[] {
  return rnea(model, q, qd, new Array(q.length).fill(0), { gravity: false });
}

/** Mass matrix built column by column from RNEA with unit accelerations (no gravity, q̇ = 0). */
export function massMatrixFromRNEA(model: ChainModel, q: ArrayLike<number>): number[][] {
  const n = model.joints.length;
  const Mx = zerosM(n, n);
  const z = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    const e = new Array(n).fill(0);
    e[j] = 1;
    const col = rnea(model, q, z, e, { gravity: false });
    for (let i = 0; i < n; i++) Mx[i][j] = col[i];
  }
  return Mx;
}

// ---------------------------------------------------------------------------------------------
// CRBA
// ---------------------------------------------------------------------------------------------

function crbaAfterKin(w: WS, out: M): M {
  const { n, Ic, S } = w;
  // rigid-body inertia params at world origin: m, h = m c, I_O = Ic + m(|c|²1 − c cᵀ)
  for (let i = 0; i < n; i++) {
    const o = 13 * i;
    const m = w.mass[i];
    const cx = w.c[3 * i], cy = w.c[3 * i + 1], cz = w.c[3 * i + 2];
    Ic[o] = m;
    Ic[o + 1] = m * cx;
    Ic[o + 2] = m * cy;
    Ic[o + 3] = m * cz;
    const cc = cx * cx + cy * cy + cz * cz;
    const c = [cx, cy, cz];
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) Ic[o + 4 + 3 * a + b] = w.Iw[9 * i + 3 * a + b] + m * ((a === b ? cc : 0) - c[a] * c[b]);
  }
  for (let i = n - 2; i >= 0; i--) for (let k = 0; k < 13; k++) Ic[13 * i + k] += Ic[13 * (i + 1) + k];
  const F = w.t6;
  for (let j = 0; j < n; j++) {
    // F = I^C_j S_j
    const o = 13 * j;
    const so = 6 * j;
    const m = Ic[o], hx = Ic[o + 1], hy = Ic[o + 2], hz = Ic[o + 3];
    const sw0 = S[so], sw1 = S[so + 1], sw2 = S[so + 2], sv0 = S[so + 3], sv1 = S[so + 4], sv2 = S[so + 5];
    F[0] = Ic[o + 4] * sw0 + Ic[o + 5] * sw1 + Ic[o + 6] * sw2 + (hy * sv2 - hz * sv1);
    F[1] = Ic[o + 7] * sw0 + Ic[o + 8] * sw1 + Ic[o + 9] * sw2 + (hz * sv0 - hx * sv2);
    F[2] = Ic[o + 10] * sw0 + Ic[o + 11] * sw1 + Ic[o + 12] * sw2 + (hx * sv1 - hy * sv0);
    F[3] = m * sv0 - (hy * sw2 - hz * sw1);
    F[4] = m * sv1 - (hz * sw0 - hx * sw2);
    F[5] = m * sv2 - (hx * sw1 - hy * sw0);
    for (let i = 0; i <= j; i++) {
      let s = 0;
      for (let k = 0; k < 6; k++) s += S[6 * i + k] * F[k];
      out[i][j] = s;
      out[j][i] = s;
    }
  }
  return out;
}

/** Composite rigid-body algorithm: joint-space mass matrix M(q). */
export function crba(model: ChainModel, q: ArrayLike<number>, out?: number[][]): number[][] {
  const w = ws(model);
  kin(w, q);
  return crbaAfterKin(w, out ?? zerosM(w.n, w.n));
}

/** Projected Newton–Euler: M = Σ (J_Sᵀ m J_S + J_Rᵀ I J_R) (ETH form). */
export function massMatrixProjectedNE(model: ChainModel, q: ArrayLike<number>): number[][] {
  const w = ws(model);
  const { JS, JR } = chainComJacobians(model, q);
  const n = w.n;
  const Mx = zerosM(n, n);
  for (let k = 0; k < n; k++) {
    const m = w.mass[k];
    const I = unpack3x3(w.Iw, 9 * k);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        let s = 0;
        for (let r = 0; r < 3; r++) {
          s += m * JS[k][r][i] * JS[k][r][j];
          let t = 0;
          for (let c = 0; c < 3; c++) t += I[r][c] * JR[k][c][j];
          s += JR[k][r][i] * t;
        }
        Mx[i][j] += s;
      }
  }
  return Mx;
}

/** Gravity vector from the projected Newton–Euler form: g = −Σ J_Sᵀ m g_vec. */
export function gravityProjectedNE(model: ChainModel, q: ArrayLike<number>): number[] {
  const { JS } = chainComJacobians(model, q);
  const n = model.joints.length;
  const out = new Array(n).fill(0);
  for (let k = 0; k < n; k++)
    for (let j = 0; j < n; j++)
      for (let r = 0; r < 3; r++) out[j] -= JS[k][r][j] * model.links[k].mass * model.gravity[r];
  return out;
}

// ---------------------------------------------------------------------------------------------
// Forward dynamics
// ---------------------------------------------------------------------------------------------

export interface FdOptions {
  fExt?: ArrayLike<number>;
  out?: number[] | Float64Array;
}

/**
 * Articulated-body algorithm, O(n) forward dynamics: q̈ = FD(q, q̇, τ, F_ext).
 * Allocation-free when `opts.out` is supplied.
 */
export function aba(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, tau: ArrayLike<number>, opts: FdOptions = {}): number[] {
  const w = ws(model);
  kin(w, q);
  const { n, v, S, IA, pA, U, D, u, cb, t6 } = w;
  // pass 1: velocities, bias accelerations, rigid inertias, bias forces
  for (let i = 0; i < n; i++) {
    const o = 6 * i;
    for (let k = 0; k < 6; k++) v[o + k] = (i === 0 ? 0 : v[o - 6 + k]) + S[o + k] * qd[i];
    crm(v, o, S, o, qd[i], cb, o);
    // IA_i = spatial inertia (6x6, row-major)
    const m = w.mass[i];
    const cx = w.c[3 * i], cy = w.c[3 * i + 1], cz = w.c[3 * i + 2];
    const cc = cx * cx + cy * cy + cz * cz;
    const c = [cx, cy, cz];
    const ia = 36 * i;
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++) {
        IA[ia + 6 * r + s] = w.Iw[9 * i + 3 * r + s] + m * ((r === s ? cc : 0) - c[r] * c[s]);
        IA[ia + 6 * (r + 3) + (s + 3)] = r === s ? m : 0;
      }
    // TR = m[c]x, BL = TRᵀ
    const sk = [
      [0, -cz, cy],
      [cz, 0, -cx],
      [-cy, cx, 0],
    ];
    for (let r = 0; r < 3; r++)
      for (let s = 0; s < 3; s++) {
        IA[ia + 6 * r + (s + 3)] = m * sk[r][s];
        IA[ia + 6 * (s + 3) + r] = m * sk[r][s];
      }
    inertiaMul(w, i, v, o, t6, 0);
    crf(v, o, t6, 0, pA, o);
  }
  if (opts.fExt) applyExt(w, opts.fExt, -1, pA, 6 * (n - 1));
  // pass 2
  for (let i = n - 1; i >= 0; i--) {
    const o = 6 * i;
    const ia = 36 * i;
    for (let r = 0; r < 6; r++) {
      let s = 0;
      for (let k = 0; k < 6; k++) s += IA[ia + 6 * r + k] * S[o + k];
      U[o + r] = s;
    }
    let d = 0;
    let sp = 0;
    for (let k = 0; k < 6; k++) {
      d += S[o + k] * U[o + k];
      sp += S[o + k] * pA[o + k];
    }
    D[i] = d;
    u[i] = tau[i] - sp;
    if (i > 0) {
      const pa = ia - 36;
      const po = o - 6;
      // Ia = IA − U Uᵀ / D ; pa = pA + Ia c + U u / D
      for (let r = 0; r < 6; r++) {
        let s = 0;
        for (let k = 0; k < 6; k++) {
          const Iark = IA[ia + 6 * r + k] - (U[o + r] * U[o + k]) / d;
          IA[pa + 6 * r + k] += Iark;
          s += Iark * cb[o + k];
        }
        pA[po + r] += pA[o + r] + s + (U[o + r] * u[i]) / d;
      }
    }
  }
  // pass 3
  const out = (opts.out ?? new Array(n)) as number[];
  const a = w.a;
  for (let i = 0; i < n; i++) {
    const o = 6 * i;
    for (let k = 0; k < 6; k++) a[o + k] = (i === 0 ? (k >= 3 ? -w.grav[k - 3] : 0) : a[o - 6 + k]) + cb[o + k];
    let s = 0;
    for (let k = 0; k < 6; k++) s += U[o + k] * a[o + k];
    const qdd = (u[i] - s) / D[i];
    out[i] = qdd;
    for (let k = 0; k < 6; k++) a[o + k] += S[o + k] * qdd;
  }
  return out;
}

/** Forward dynamics via the mass matrix: q̈ = M⁻¹(τ + Jᵀ F_ext − b − g) (CRBA + Cholesky). */
export function forwardDynamicsMinv(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>, tau: ArrayLike<number>, opts: FdOptions = {}): number[] {
  const w = ws(model);
  const n = w.n;
  kin(w, q);
  const h = rneaAfterKin(w, qd, null, { fExt: opts.fExt, out: w.tn });
  for (let i = 0; i < n; i++) w.tn2[i] = tau[i] - h[i];
  const Mx = crbaAfterKin(w, zerosM(n, n));
  if (!cholInPlace(Mx, w.L, n)) throw new Error("forwardDynamicsMinv: M not positive definite");
  const out = (opts.out ?? new Array(n)) as number[];
  cholSolveInPlace(w.L, n, w.tn2, out);
  return out;
}

// ---------------------------------------------------------------------------------------------
// ∂M/∂q, Ṁ, Coriolis matrix, energies
// ---------------------------------------------------------------------------------------------

/**
 * Analytic partial derivatives of the mass matrix: dM[l][i][j] = ∂M_ij/∂q_l, from
 * M = Σ J_Sᵀ m J_S + J_Rᵀ I J_R.
 */
export function massMatrixPartials(model: ChainModel, q: ArrayLike<number>): number[][][] {
  const w = ws(model);
  kin(w, q);
  const n = w.n;
  const out: M[] = [];
  for (let l = 0; l < n; l++) out.push(zerosM(n, n));
  const zv = (j: number) => [w.z[3 * j], w.z[3 * j + 1], w.z[3 * j + 2]];
  const pv = (j: number) => [w.p[3 * j], w.p[3 * j + 1], w.p[3 * j + 2]];
  const cr = (a: V, b: V) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let k = 0; k < n; k++) {
    const m = w.mass[k];
    const c = [w.c[3 * k], w.c[3 * k + 1], w.c[3 * k + 2]];
    const I = unpack3x3(w.Iw, 9 * k);
    const J = jacAtPoint(w, k, c);
    const JS = J.slice(0, 3);
    const JR = J.slice(3, 6);
    for (let l = 0; l < n; l++) {
      if (l > k) continue; // body k does not depend on later joints
      const zl = zv(l);
      // dJ
      const dJS = zerosM(3, n);
      const dJR = zerosM(3, n);
      for (let j = 0; j <= k; j++) {
        const zj = zv(j);
        const dz = l < j && w.rev[l] ? cr(zl, zj) : [0, 0, 0];
        if (w.rev[j]) {
          const r = c.map((cv, t) => cv - pv(j)[t]);
          let dr: V;
          if (w.rev[l]) {
            if (l < j) dr = cr(zl, r);
            else dr = cr(zl, c.map((cv, t) => cv - pv(l)[t]));
          } else {
            dr = l < j ? [0, 0, 0] : zl;
          }
          const a1 = cr(dz, r);
          const a2 = cr(zj, dr);
          for (let t = 0; t < 3; t++) {
            dJS[t][j] = a1[t] + a2[t];
            dJR[t][j] = dz[t];
          }
        } else {
          for (let t = 0; t < 3; t++) dJS[t][j] = dz[t];
        }
      }
      // dI = [z]x I − I [z]x  (revolute l only)
      const dI = zerosM(3, 3);
      if (w.rev[l]) {
        const Z = [
          [0, -zl[2], zl[1]],
          [zl[2], 0, -zl[0]],
          [-zl[1], zl[0], 0],
        ];
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 3; b++) {
            let s = 0;
            for (let t = 0; t < 3; t++) s += Z[a][t] * I[t][b] - I[a][t] * Z[t][b];
            dI[a][b] = s;
          }
      }
      const D = out[l];
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          let s = 0;
          for (let r = 0; r < 3; r++) {
            s += m * (dJS[r][i] * JS[r][j] + JS[r][i] * dJS[r][j]);
            for (let t = 0; t < 3; t++) {
              s += dJR[r][i] * I[r][t] * JR[t][j] + JR[r][i] * I[r][t] * dJR[t][j] + JR[r][i] * dI[r][t] * JR[t][j];
            }
          }
          D[i][j] += s;
        }
    }
  }
  return out;
}

/** Ṁ(q, q̇) = Σ_l ∂M/∂q_l q̇_l. */
export function massMatrixDot(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>): number[][] {
  const dM = massMatrixPartials(model, q);
  const n = qd.length;
  const out = zerosM(n, n);
  for (let l = 0; l < n; l++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out[i][j] += dM[l][i][j] * qd[l];
  return out;
}

/** Coriolis matrix from Christoffel symbols: C_ij = Σ_k ½(∂_k M_ij + ∂_j M_ik − ∂_i M_jk) q̇_k; b = C q̇. */
export function coriolisMatrix(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>): number[][] {
  const dM = massMatrixPartials(model, q);
  const n = qd.length;
  const C = zerosM(n, n);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let k = 0; k < n; k++) s += 0.5 * (dM[k][i][j] + dM[j][i][k] - dM[i][j][k]) * qd[k];
      C[i][j] = s;
    }
  return C;
}

/** Kinetic energy ½ Σ (m |v_c|² + ωᵀ I ω). */
export function kineticEnergy(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>): number {
  const w = ws(model);
  kin(w, q);
  forwardVA(w, qd, null, false);
  let T = 0;
  for (let i = 0; i < w.n; i++) {
    inertiaMul(w, i, w.v, 6 * i, w.t6, 0);
    let s = 0;
    for (let k = 0; k < 6; k++) s += w.v[6 * i + k] * w.t6[k];
    T += 0.5 * s;
  }
  return T;
}

/** Potential energy −Σ m gᵀ c (zero at the world origin). */
export function potentialEnergy(model: ChainModel, q: ArrayLike<number>): number {
  const w = ws(model);
  kin(w, q);
  let U = 0;
  for (let i = 0; i < w.n; i++) U -= w.mass[i] * (w.grav[0] * w.c[3 * i] + w.grav[1] * w.c[3 * i + 1] + w.grav[2] * w.c[3 * i + 2]);
  return U;
}

export function totalEnergy(model: ChainModel, q: ArrayLike<number>, qd: ArrayLike<number>): number {
  return kineticEnergy(model, q, qd) + potentialEnergy(model, q);
}

// ---------------------------------------------------------------------------------------------
// Closed-form 2R with point masses (plan T3.2)
// ---------------------------------------------------------------------------------------------

export interface TwoLinkParams {
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  g?: number;
}

/**
 * Closed-form EOM of the planar 2R arm with point masses at the link ends (q from +x, gravity −y):
 * M11 = (m1+m2)l1² + m2 l2² + 2 m2 l1 l2 cos q2, M12 = m2 l2² + m2 l1 l2 cos q2, M22 = m2 l2².
 */
export function twoLinkPointMassDynamics(p: TwoLinkParams, q: ArrayLike<number>, qd: ArrayLike<number>): { M: number[][]; b: number[]; g: number[] } {
  const { m1, m2, l1, l2 } = p;
  const g0 = p.g ?? 9.81;
  const c2 = Math.cos(q[1]);
  const s2 = Math.sin(q[1]);
  const c1 = Math.cos(q[0]);
  const c12 = Math.cos(q[0] + q[1]);
  const M11 = (m1 + m2) * l1 * l1 + m2 * l2 * l2 + 2 * m2 * l1 * l2 * c2;
  const M12 = m2 * l2 * l2 + m2 * l1 * l2 * c2;
  const M22 = m2 * l2 * l2;
  const h = m2 * l1 * l2 * s2;
  return {
    M: [
      [M11, M12],
      [M12, M22],
    ],
    b: [-h * (2 * qd[0] * qd[1] + qd[1] * qd[1]), h * qd[0] * qd[0]],
    g: [(m1 + m2) * g0 * l1 * c1 + m2 * g0 * l2 * c12, m2 * g0 * l2 * c12],
  };
}
