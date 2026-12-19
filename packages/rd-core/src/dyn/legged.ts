// Module 5: planar (sagittal) floating-base legged robots.
//
// Plane: x forward, z up, gravity −z (3D z-up convention, P7); pitch θ is a rotation about +y.
// A body-frame vector (bx, bz) maps to the world as R(φ)(bx, bz) = (c·bx + s·bz, −s·bx + c·bz).
// Generalised coordinates q = [x, z, θ, (hip_i, knee_i) per leg]; u = q̇ (planar).
// EOM (P8): M u̇ + b + g = Sᵀ τ + Σ J_footᵀ λ_foot, λ = ground force on the robot (2D per foot).
// Knee angles are negative in the default posture (knee points backward).

import { solveQP, type QPStatus } from "./qp";
import { cholInPlace, cholSolveInPlace, mulM, solveSPD, transposeM, zerosM, type M, type V } from "./la";

export interface PlanarLegSpec {
  name: string;
  /** hip position in the base frame (x, z) */
  hip: [number, number];
  l1: number;
  l2: number;
  m1: number;
  m2: number;
}

export interface PlanarLeggedModel {
  name: string;
  baseMass: number;
  /** base pitch inertia about its COM (= base origin) */
  baseInertia: number;
  legs: PlanarLegSpec[];
  g: number;
}

/** Planar quadruped: legs FL, FR (front hip) and HL, HR (hind hip); left/right overlap in the plane. */
export function planarQuadrupedModel(p: { baseMass?: number; bodyLength?: number; l1?: number; l2?: number; m1?: number; m2?: number } = {}): PlanarLeggedModel {
  const bm = p.baseMass ?? 8;
  const L = p.bodyLength ?? 0.5;
  const leg = (name: string, x: number): PlanarLegSpec => ({ name, hip: [x, 0], l1: p.l1 ?? 0.25, l2: p.l2 ?? 0.25, m1: p.m1 ?? 0.6, m2: p.m2 ?? 0.3 });
  return {
    name: "planar-quadruped",
    baseMass: bm,
    baseInertia: (bm * ((L + 0.1) ** 2 + 0.1 ** 2)) / 12,
    legs: [leg("FL", L / 2), leg("FR", L / 2), leg("HL", -L / 2), leg("HR", -L / 2)],
    g: 9.81,
  };
}

/** Planar biped: two legs at the base origin. */
export function planarBipedModel(p: { baseMass?: number; l1?: number; l2?: number; m1?: number; m2?: number } = {}): PlanarLeggedModel {
  const bm = p.baseMass ?? 10;
  const leg = (name: string): PlanarLegSpec => ({ name, hip: [0, 0], l1: p.l1 ?? 0.4, l2: p.l2 ?? 0.4, m1: p.m1 ?? 1, m2: p.m2 ?? 0.5 });
  return { name: "planar-biped", baseMass: bm, baseInertia: (bm * (0.3 ** 2 + 0.4 ** 2)) / 12, legs: [leg("L"), leg("R")], g: 9.81 };
}

export function leggedDof(model: PlanarLeggedModel): number {
  return 3 + 2 * model.legs.length;
}

function rotP(phi: number, bx: number, bz: number): [number, number] {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  return [c * bx + s * bz, -s * bx + c * bz];
}

interface PointInfo {
  p: [number, number];
  J: number[][]; // 2×n
  Jr: number[]; // n (pitch-rate row)
  bias: [number, number]; // J̇ u
}

/**
 * Position, Jacobian and J̇u of a point on body `level` (0 base, 1 thigh, 2 shank) of leg `leg`,
 * given its offset in that body's frame.
 */
function pointInfo(model: PlanarLeggedModel, q: ArrayLike<number>, u: ArrayLike<number> | null, leg: number, level: 0 | 1 | 2, off: [number, number]): PointInfo {
  const n = leggedDof(model);
  const th = q[2];
  const base: [number, number] = [q[0], q[1]];
  const J = zerosM(2, n);
  const Jr = new Array(n).fill(0);
  J[0][0] = 1;
  J[1][1] = 1;
  Jr[2] = 1;
  const centers: { c: [number, number]; col: number }[] = [{ c: base, col: 2 }];
  // segments for bias: (vector, angular rate)
  const segs: { v: [number, number]; rate: number }[] = [];
  let p: [number, number];
  const ud = (i: number) => (u ? u[i] : 0);
  if (level === 0) {
    const r = rotP(th, off[0], off[1]);
    p = [base[0] + r[0], base[1] + r[1]];
    segs.push({ v: r, rate: ud(2) });
  } else {
    const L = model.legs[leg];
    const ih = 3 + 2 * leg;
    const hr = rotP(th, L.hip[0], L.hip[1]);
    const hip: [number, number] = [base[0] + hr[0], base[1] + hr[1]];
    segs.push({ v: hr, rate: ud(2) });
    centers.push({ c: hip, col: ih });
    Jr[ih] = 1;
    const phi1 = th + q[ih];
    if (level === 1) {
      const r = rotP(phi1, off[0], off[1]);
      p = [hip[0] + r[0], hip[1] + r[1]];
      segs.push({ v: r, rate: ud(2) + ud(ih) });
    } else {
      const kr = rotP(phi1, 0, -L.l1);
      const knee: [number, number] = [hip[0] + kr[0], hip[1] + kr[1]];
      segs.push({ v: kr, rate: ud(2) + ud(ih) });
      centers.push({ c: knee, col: ih + 1 });
      Jr[ih + 1] = 1;
      const phi2 = phi1 + q[ih + 1];
      const r = rotP(phi2, off[0], off[1]);
      p = [knee[0] + r[0], knee[1] + r[1]];
      segs.push({ v: r, rate: ud(2) + ud(ih) + ud(ih + 1) });
    }
  }
  for (const { c, col } of centers) {
    const rx = p[0] - c[0];
    const rz = p[1] - c[1];
    // ŷ × r = (r_z, −r_x)
    J[0][col] = rz;
    J[1][col] = -rx;
  }
  let bx = 0;
  let bz = 0;
  for (const s of segs) {
    bx -= s.rate * s.rate * s.v[0];
    bz -= s.rate * s.rate * s.v[1];
  }
  return { p, J, Jr, bias: [bx, bz] };
}

/** Positions of hips, knees and feet (world) for every leg. */
export function leggedKinematics(model: PlanarLeggedModel, q: ArrayLike<number>): { hips: number[][]; knees: number[][]; feet: number[][] } {
  const hips: V[] = [];
  const knees: V[] = [];
  const feet: V[] = [];
  model.legs.forEach((L, i) => {
    hips.push(pointInfo(model, q, null, i, 1, [0, 0]).p);
    knees.push(pointInfo(model, q, null, i, 1, [0, -L.l1]).p);
    feet.push(pointInfo(model, q, null, i, 2, [0, -L.l2]).p);
  });
  return { hips, knees, feet };
}

/** Foot point Jacobian (2×n) of leg i. */
export function leggedFootJacobian(model: PlanarLeggedModel, q: ArrayLike<number>, leg: number): number[][] {
  return pointInfo(model, q, null, leg, 2, [0, -model.legs[leg].l2]).J;
}

/** Foot velocity (world) of leg i. */
export function leggedFootVelocity(model: PlanarLeggedModel, q: ArrayLike<number>, u: ArrayLike<number>, leg: number): number[] {
  const J = leggedFootJacobian(model, q, leg);
  return J.map((r) => r.reduce((s, v, j) => s + v * u[j], 0));
}

/** Stacked contact Jacobian J_c (2k×n) of the given legs (default: all). */
export function leggedContactJacobian(model: PlanarLeggedModel, q: ArrayLike<number>, legs?: number[]): number[][] {
  const ls = legs ?? model.legs.map((_, i) => i);
  const out: M = [];
  for (const i of ls) out.push(...leggedFootJacobian(model, q, i));
  return out;
}

/** Selection matrix S (2L×n): τ acts on the joints only (underactuated base). */
export function leggedSelectionMatrix(model: PlanarLeggedModel): number[][] {
  const n = leggedDof(model);
  const S = zerosM(n - 3, n);
  for (let i = 0; i < n - 3; i++) S[i][3 + i] = 1;
  return S;
}

interface BodyDesc {
  leg: number;
  level: 0 | 1 | 2;
  off: [number, number];
  m: number;
  I: number;
}

function bodies(model: PlanarLeggedModel): BodyDesc[] {
  const out: BodyDesc[] = [{ leg: -1, level: 0, off: [0, 0], m: model.baseMass, I: model.baseInertia }];
  model.legs.forEach((L, i) => {
    out.push({ leg: i, level: 1, off: [0, -L.l1 / 2], m: L.m1, I: (L.m1 * L.l1 * L.l1) / 12 });
    out.push({ leg: i, level: 2, off: [0, -L.l2 / 2], m: L.m2, I: (L.m2 * L.l2 * L.l2) / 12 });
  });
  return out;
}

/**
 * Floating-base dynamics terms via projected Newton–Euler:
 * M = Σ m J_Sᵀ J_S + I J_Rᵀ J_R, b = Σ m J_Sᵀ (J̇_S u), g = Σ m g J_S,zᵀ.
 */
export function leggedDynamics(model: PlanarLeggedModel, q: ArrayLike<number>, u: ArrayLike<number>): { M: number[][]; b: number[]; g: number[] } {
  const n = leggedDof(model);
  const Mx = zerosM(n, n);
  const b = new Array(n).fill(0);
  const g = new Array(n).fill(0);
  for (const B of bodies(model)) {
    const P = pointInfo(model, q, u, Math.max(B.leg, 0), B.level, B.off);
    for (let i = 0; i < n; i++) {
      const a0 = P.J[0][i];
      const a1 = P.J[1][i];
      const ar = P.Jr[i];
      if (a0 === 0 && a1 === 0 && ar === 0) continue;
      for (let j = 0; j < n; j++) Mx[i][j] += B.m * (a0 * P.J[0][j] + a1 * P.J[1][j]) + B.I * ar * P.Jr[j];
      b[i] += B.m * (a0 * P.bias[0] + a1 * P.bias[1]);
      g[i] += B.m * model.g * a1;
    }
  }
  return { M: Mx, b, g };
}

/** Whole-body centre of mass (world x, z), total mass and CoM Jacobian (2×n). */
export function leggedCoM(model: PlanarLeggedModel, q: ArrayLike<number>): { com: number[]; mass: number; J: number[][] } {
  const n = leggedDof(model);
  let m = 0;
  const c = [0, 0];
  const J = zerosM(2, n);
  for (const B of bodies(model)) {
    const P = pointInfo(model, q, null, Math.max(B.leg, 0), B.level, B.off);
    m += B.m;
    c[0] += B.m * P.p[0];
    c[1] += B.m * P.p[1];
    for (let r = 0; r < 2; r++) for (let j = 0; j < n; j++) J[r][j] += B.m * P.J[r][j];
  }
  return { com: [c[0] / m, c[1] / m], mass: m, J: J.map((r) => r.map((v) => v / m)) };
}

export function leggedTotalMass(model: PlanarLeggedModel): number {
  return model.baseMass + model.legs.reduce((s, L) => s + L.m1 + L.m2, 0);
}

/** Forward dynamics u̇ = M⁻¹(Sᵀτ + Σ J_iᵀ λ_i − b − g); footForces[i] = λ of leg i (2D, world). */
export function leggedForwardDynamics(model: PlanarLeggedModel, q: ArrayLike<number>, u: ArrayLike<number>, tau: ArrayLike<number>, footForces?: (ArrayLike<number> | null)[]): number[] {
  const n = leggedDof(model);
  const { M: Mx, b, g } = leggedDynamics(model, q, u);
  const rhs = new Array(n).fill(0);
  for (let i = 0; i < n; i++) rhs[i] = (i >= 3 ? tau[i - 3] : 0) - b[i] - g[i];
  if (footForces)
    footForces.forEach((f, i) => {
      if (!f) return;
      const J = leggedFootJacobian(model, q, i);
      for (let j = 0; j < n; j++) rhs[j] += J[0][j] * f[0] + J[1][j] * f[1];
    });
  return solveSPD(Mx, rhs);
}

/** Planar 2-link leg IK: joint angles placing the foot at (dx, dz) relative to the hip in the base frame. */
export function planarLegIK(leg: PlanarLegSpec, dx: number, dz: number, kneeBackward = true): [number, number] {
  const X = -dx;
  const Z = -dz;
  const c2 = Math.min(1, Math.max(-1, (X * X + Z * Z - leg.l1 * leg.l1 - leg.l2 * leg.l2) / (2 * leg.l1 * leg.l2)));
  const q2 = (kneeBackward ? -1 : 1) * Math.acos(c2);
  const q1 = Math.atan2(X, Z) - Math.atan2(leg.l2 * Math.sin(q2), leg.l1 + leg.l2 * Math.cos(q2));
  return [q1, q2];
}

/**
 * Standing configuration on a slope (angle α, rising toward +x, plane through the origin): base
 * parallel to the slope at `height` above it, feet straight below the hips in the base frame.
 */
export function leggedStandingConfiguration(model: PlanarLeggedModel, opts: { height?: number; slope?: number; x?: number } = {}): number[] {
  const h = opts.height ?? 0.35;
  const a = opts.slope ?? 0;
  const s = opts.x ?? 0;
  // base point: along slope distance s, then height along the normal n = (−sin α, cos α)
  const q = [s * Math.cos(a) - h * Math.sin(a), s * Math.sin(a) + h * Math.cos(a), -a];
  for (const L of model.legs) {
    const [q1, q2] = planarLegIK(L, 0, -h - L.hip[1]);
    q.push(q1, q2);
  }
  return q;
}

// ---------------------------------------------------------------------------------------------
// Support polygon, static stability, force distribution
// ---------------------------------------------------------------------------------------------

/** Support interval [min, max] of contact x positions (planar). */
export function supportInterval(contactXs: number[]): [number, number] {
  return [Math.min(...contactXs), Math.max(...contactXs)];
}

/** Planar static stability: CoM x (projected along gravity) inside the support interval (with margin). */
export function isStaticallyStablePlanar(comX: number, contactXs: number[], margin = 0): boolean {
  const [a, b] = supportInterval(contactXs);
  return comX >= a + margin && comX <= b - margin;
}

/** Convex hull (counter-clockwise) of 2D points (monotone chain). */
export function convexHull2D(points: number[][]): number[][] {
  const pts = points.map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length <= 2) return pts;
  const cr = (o: V, a: V, b: V) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: V[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cr(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: V[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cr(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

/**
 * Signed distance from a point to the boundary of a convex CCW polygon: positive inside.
 * For a degenerate polygon (≤ 2 points) returns −distance to the segment/point.
 */
export function supportPolygonMargin(pt: ArrayLike<number>, hull: number[][]): number {
  if (hull.length < 3) {
    if (hull.length === 0) return -Infinity;
    if (hull.length === 1) return -Math.hypot(pt[0] - hull[0][0], pt[1] - hull[0][1]);
    const [a, b] = hull;
    const ab = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * ab[0] + (pt[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2)));
    return -Math.hypot(pt[0] - a[0] - t * ab[0], pt[1] - a[1] - t * ab[1]);
  }
  let m = Infinity;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const len = Math.hypot(ex, ey);
    const d = (ex * (pt[1] - a[1]) - ey * (pt[0] - a[0])) / len;
    m = Math.min(m, d);
  }
  return m;
}

/** 3D static stability (z up): CoM projected on x–y inside the support polygon of the contact points. */
export function isStaticallyStable(com: ArrayLike<number>, contacts: number[][], margin = 0): boolean {
  return supportPolygonMargin([com[0], com[1]], convexHull2D(contacts.map((c) => [c[0], c[1]]))) >= margin;
}

/** Maximum slope angle a body can stand on without slipping: atan μ. */
export function maxSlopeAngle(mu: number): number {
  return Math.atan(mu);
}

export interface ContactPoint {
  /** contact position relative to the wrench reference point (usually the CoM); 2D (x, z) or 3D */
  r: number[];
  /** unit surface normal (2D or 3D) */
  n: number[];
  mu: number;
}

export interface ForceDistributionOptions {
  contacts: ContactPoint[];
  /**
   * desired total wrench the contact forces must produce on the robot: planar [Fx, Fz, My],
   * 3D [Fx, Fy, Fz, Mx, My, Mz] (moments about the reference point).
   */
  wrench: number[];
  /** 'equality': A f = w exactly, min ‖f‖²; 'least-squares': min ‖A f − w‖²_W + reg ‖f‖² */
  mode?: "equality" | "least-squares";
  /** per-row wrench weights for least squares (default 1) */
  weights?: number[];
  /** force regularisation (default 1e-3 for least squares, 1 for equality) */
  reg?: number;
  /** minimum and maximum normal force (N) */
  fMin?: number;
  fMax?: number;
  /** 3D pyramid: inner (μ/√2, conservative, default) or outer (μ) */
  pyramid?: "inner" | "outer";
}

export interface ForceDistributionResult {
  /** force per contact (2D or 3D), applied by the ground on the robot */
  forces: number[][];
  status: QPStatus;
  /** ‖A f − w‖ */
  residual: number;
  /** total force */
  total: number[];
}

function tangents3(n: V): [V, V] {
  const a = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  let t1 = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]];
  const l = Math.hypot(t1[0], t1[1], t1[2]);
  t1 = t1.map((v) => v / l);
  const t2 = [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]];
  return [t1, t2];
}

/** Grasp/contact map A (wrench rows × forces) for planar ([Fx,Fz,My]) or 3D contacts. */
export function contactWrenchMatrix(contacts: ContactPoint[]): number[][] {
  const planar = contacts[0].r.length === 2;
  const d = planar ? 2 : 3;
  const nv = d * contacts.length;
  if (planar) {
    const A = zerosM(3, nv);
    contacts.forEach((c, i) => {
      A[0][2 * i] = 1;
      A[1][2 * i + 1] = 1;
      // My = r_z f_x − r_x f_z
      A[2][2 * i] = c.r[1];
      A[2][2 * i + 1] = -c.r[0];
    });
    return A;
  }
  const A = zerosM(6, nv);
  contacts.forEach((c, i) => {
    const [rx, ry, rz] = c.r;
    for (let k = 0; k < 3; k++) A[k][3 * i + k] = 1;
    // r × f
    A[3][3 * i + 1] = -rz;
    A[3][3 * i + 2] = ry;
    A[4][3 * i] = rz;
    A[4][3 * i + 2] = -rx;
    A[5][3 * i] = -ry;
    A[5][3 * i + 1] = rx;
  });
  return A;
}

/**
 * Contact-force distribution as a QP with linearised friction cones (pyramids): every force
 * satisfies |f·t| ≤ μ f·n and fMin ≤ f·n ≤ fMax.
 */
export function distributeContactForces(o: ForceDistributionOptions): ForceDistributionResult {
  const cs = o.contacts;
  const planar = cs[0].r.length === 2;
  const d = planar ? 2 : 3;
  const nv = d * cs.length;
  const A = contactWrenchMatrix(cs);
  const w = o.wrench;
  const mode = o.mode ?? "equality";
  const reg = o.reg ?? (mode === "equality" ? 1 : 1e-3);
  const Ain: M = [];
  const bin: V = [];
  const fMin = o.fMin ?? 0;
  cs.forEach((c, i) => {
    const nrm = Math.hypot(...c.n);
    const n = c.n.map((v) => v / nrm);
    const row = () => new Array(nv).fill(0);
    const put = (r: V, vec: V, s: number) => {
      for (let k = 0; k < d; k++) r[d * i + k] += s * vec[k];
    };
    const tans: V[] = planar ? [[n[1], -n[0]]] : tangents3(n);
    const mu = planar ? c.mu : (o.pyramid ?? "inner") === "inner" ? c.mu / Math.SQRT2 : c.mu;
    for (const t of tans) {
      for (const sg of [1, -1]) {
        const r = row();
        put(r, t, sg);
        put(r, n, -mu);
        Ain.push(r);
        bin.push(0);
      }
    }
    const rmin = row();
    put(rmin, n, -1);
    Ain.push(rmin);
    bin.push(-fMin);
    if (o.fMax !== undefined) {
      const rmax = row();
      put(rmax, n, 1);
      Ain.push(rmax);
      bin.push(o.fMax);
    }
  });
  let res;
  if (mode === "equality") {
    const H = zerosM(nv, nv);
    for (let i = 0; i < nv; i++) H[i][i] = reg;
    res = solveQP(H, new Array(nv).fill(0), A, w, Ain, bin);
  } else {
    const W = o.weights ?? new Array(A.length).fill(1);
    const AtW = transposeM(A).map((r) => r.map((v, k) => v * W[k]));
    const H = mulM(AtW, A).map((r, i) => r.map((v, j) => v + (i === j ? reg : 0)));
    const f = AtW.map((r) => -r.reduce((s, v, k) => s + v * w[k], 0));
    res = solveQP(H, f, null, null, Ain, bin);
  }
  const forces: V[] = [];
  for (let i = 0; i < cs.length; i++) forces.push(res.x.slice(d * i, d * i + d));
  const Af = A.map((r) => r.reduce((s, v, k) => s + v * res.x[k], 0));
  const residual = Math.hypot(...Af.map((v, k) => v - w[k]));
  const total = new Array(d).fill(0);
  forces.forEach((f) => f.forEach((v, k) => (total[k] += v)));
  return { forces, status: res.status, residual, total };
}

/**
 * Joint rates that move the base with velocity u_b = (ẋ, ż, θ̇) while the given feet stay fixed:
 * J_c,b u_b + J_c,j u_j = 0 → u_j = −J_c,j⁺ J_c,b u_b (least-squares, damped).
 */
export function fixedFeetJointRates(model: PlanarLeggedModel, q: ArrayLike<number>, baseVel: ArrayLike<number>, legs?: number[]): number[] {
  const Jc = leggedContactJacobian(model, q, legs);
  const n = leggedDof(model);
  const nj = n - 3;
  const rhs = Jc.map((r) => -(r[0] * baseVel[0] + r[1] * baseVel[1] + r[2] * baseVel[2]));
  const Jj = Jc.map((r) => r.slice(3));
  // u_j = Jjᵀ (Jj Jjᵀ + λI)⁻¹ rhs  (minimum norm)
  const JJt = mulM(Jj, transposeM(Jj)).map((r, i) => r.map((v, j) => v + (i === j ? 1e-12 : 0)));
  const y = solveSPD(JJt, rhs);
  const out = new Array(nj).fill(0);
  for (let i = 0; i < Jj.length; i++) for (let j = 0; j < nj; j++) out[j] += Jj[i][j] * y[i];
  return out;
}

// ---------------------------------------------------------------------------------------------
// Simulation with soft ground contact
// ---------------------------------------------------------------------------------------------

export interface GroundContactParams {
  /** normal stiffness / damping */
  k: number;
  d: number;
  /** tangential (stiction spring) stiffness / damping */
  kt: number;
  dt: number;
  mu: number;
}

export const DEFAULT_GROUND: GroundContactParams = { k: 2e4, d: 400, kt: 2e4, dt: 200, mu: 0.8 };

export interface LeggedSim {
  model: PlanarLeggedModel;
  q: number[];
  u: number[];
  t: number;
  /** slope angle α of the ground (rising toward +x), plane through the origin */
  slope: number;
  ground: GroundContactParams;
  /** stiction anchors (tangential coordinate) per foot, null when not in contact */
  anchors: (number | null)[];
  /** last ground forces on each foot (world, on the robot) */
  footForces: number[][];
  /** advance one semi-implicit Euler step with joint torques τ */
  step(tau: ArrayLike<number>, dt: number): void;
  /** foot positions (world) */
  feet(): number[][];
  inContact(leg: number): boolean;
}

/**
 * Create a planar legged-robot simulation on a (sloped) ground with spring-damper normal contact
 * and a stiction-spring Coulomb friction model (anchor slides when |f_t| > μ f_n).
 */
export function createLeggedSim(model: PlanarLeggedModel, opts: { q0: number[]; u0?: number[]; slope?: number; ground?: Partial<GroundContactParams> }): LeggedSim {
  const n = leggedDof(model);
  const slope = opts.slope ?? 0;
  const ground = { ...DEFAULT_GROUND, ...(opts.ground ?? {}) };
  const nrm = [-Math.sin(slope), Math.cos(slope)];
  const tan = [Math.cos(slope), Math.sin(slope)];
  const L = new Float64Array(n * n);
  const qdd = new Array(n).fill(0);
  const sim: LeggedSim = {
    model,
    q: opts.q0.slice(),
    u: opts.u0 ? opts.u0.slice() : new Array(n).fill(0),
    t: 0,
    slope,
    ground,
    anchors: model.legs.map(() => null),
    footForces: model.legs.map(() => [0, 0]),
    step(tau, dt) {
      const q = sim.q;
      const u = sim.u;
      const { M: Mx, b, g } = leggedDynamics(model, q, u);
      const rhs = new Array(n).fill(0);
      for (let i = 0; i < n; i++) rhs[i] = (i >= 3 ? tau[i - 3] : 0) - b[i] - g[i];
      model.legs.forEach((Lg, i) => {
        const P = pointInfo(model, q, null, i, 2, [0, -Lg.l2]);
        const v = [0, 0];
        for (let j = 0; j < n; j++) {
          v[0] += P.J[0][j] * u[j];
          v[1] += P.J[1][j] * u[j];
        }
        const dist = P.p[0] * nrm[0] + P.p[1] * nrm[1];
        const f = [0, 0];
        if (dist < 0) {
          const vn = v[0] * nrm[0] + v[1] * nrm[1];
          const vt = v[0] * tan[0] + v[1] * tan[1];
          const s = P.p[0] * tan[0] + P.p[1] * tan[1];
          const fn = Math.max(0, -ground.k * dist - ground.d * vn);
          if (sim.anchors[i] === null) sim.anchors[i] = s;
          let ft = -ground.kt * (s - (sim.anchors[i] as number)) - ground.dt * vt;
          const lim = ground.mu * fn;
          if (Math.abs(ft) > lim) {
            ft = Math.sign(ft) * lim;
            sim.anchors[i] = s + ft / ground.kt;
          }
          f[0] = fn * nrm[0] + ft * tan[0];
          f[1] = fn * nrm[1] + ft * tan[1];
        } else sim.anchors[i] = null;
        sim.footForces[i] = f;
        if (f[0] !== 0 || f[1] !== 0) for (let j = 0; j < n; j++) rhs[j] += P.J[0][j] * f[0] + P.J[1][j] * f[1];
      });
      if (!cholInPlace(Mx, L, n)) throw new Error("legged sim: M not positive definite");
      cholSolveInPlace(L, n, rhs, qdd);
      for (let i = 0; i < n; i++) {
        u[i] += dt * qdd[i];
        q[i] += dt * u[i];
      }
      sim.t += dt;
    },
    feet() {
      return leggedKinematics(model, sim.q).feet;
    },
    inContact(leg) {
      return sim.anchors[leg] !== null;
    },
  };
  return sim;
}

// ---------------------------------------------------------------------------------------------
// Gaits, swing trajectories, Raibert footsteps, controllers
// ---------------------------------------------------------------------------------------------

export interface Gait {
  name: string;
  period: number;
  /** fraction of the cycle in stance */
  duty: number;
  /** phase offset per leg (order FL, FR, HL, HR) */
  offsets: number[];
}

export const TROT_GAIT: Gait = { name: "trot", period: 0.36, duty: 0.5, offsets: [0, 0.5, 0.5, 0] };
export const WALK_GAIT: Gait = { name: "walk", period: 0.8, duty: 0.75, offsets: [0, 0.5, 0.75, 0.25] };

/** Phase of each leg at time t: stance flag and progress s ∈ [0, 1) within the current stance or swing. */
export function gaitSchedule(gait: Gait, t: number): { stance: boolean; phase: number }[] {
  return gait.offsets.map((off) => {
    let ph = (t / gait.period + off) % 1;
    if (ph < 0) ph += 1;
    if (ph < gait.duty) return { stance: true, phase: ph / gait.duty };
    return { stance: false, phase: (ph - gait.duty) / (1 - gait.duty) };
  });
}

/**
 * Swing-foot spline from p0 to p1 (x, z) with apex `height` above the straight line: x/z blend by
 * the cubic 3s² − 2s³ and a lift 64 h s³(1−s)³; zero velocity at both ends. Velocity is d/ds.
 */
export function swingFootTrajectory(p0: ArrayLike<number>, p1: ArrayLike<number>, height: number, s: number): { p: number[]; dp: number[] } {
  const c = Math.min(1, Math.max(0, s));
  const bl = 3 * c * c - 2 * c * c * c;
  const dbl = 6 * c - 6 * c * c;
  const lift = 64 * height * c ** 3 * (1 - c) ** 3;
  const dlift = 64 * height * (3 * c * c * (1 - c) ** 3 - 3 * c ** 3 * (1 - c) ** 2);
  return {
    p: [p0[0] + (p1[0] - p0[0]) * bl, p0[1] + (p1[1] - p0[1]) * bl + lift],
    dp: [(p1[0] - p0[0]) * dbl, (p1[1] - p0[1]) * dbl + dlift],
  };
}

/** Raibert footstep: x_foot = x_hip + v·T_stance/2 + k_v (v − v_des). */
export function raibertFootstep(hipX: number, v: number, vDes: number, stanceDuration: number, kv = 0.05): number {
  return hipX + (v * stanceDuration) / 2 + kv * (v - vDes);
}

export interface StanceControlGains {
  kpX: number;
  kdX: number;
  kpZ: number;
  kdZ: number;
  kpTh: number;
  kdTh: number;
}

const DEFAULT_STANCE_GAINS: StanceControlGains = { kpX: 60, kdX: 15, kpZ: 300, kdZ: 30, kpTh: 300, kdTh: 30 };

/**
 * Stance controller: base PD → desired wrench about the CoM, distributed over the stance feet by
 * the friction-cone QP, mapped to joint torques τ_leg = g_leg(q) − J_legᵀ λ (static joint rows of
 * the EOM, so the realised ground forces equal the commanded ones in equilibrium).
 */
export function stanceTorques(
  model: PlanarLeggedModel,
  q: ArrayLike<number>,
  u: ArrayLike<number>,
  stanceLegs: number[],
  ref: { x?: number; vx?: number; z: number; pitch: number; ax?: number },
  opts: { mu: number; slope?: number; gains?: Partial<StanceControlGains>; fMax?: number },
): { tau: number[]; forces: number[][]; status: QPStatus } {
  const n = leggedDof(model);
  const G = { ...DEFAULT_STANCE_GAINS, ...(opts.gains ?? {}) };
  const { com, mass, J: Jcom } = leggedCoM(model, q);
  const vcom = Jcom.map((r) => r.reduce((s, v, j) => s + v * u[j], 0));
  const Ib = model.baseInertia + model.legs.reduce((s, L) => s + (L.m1 + L.m2) * (L.hip[0] ** 2 + 0.1), 0);
  const axDes = (ref.ax ?? 0) + (ref.x !== undefined ? G.kpX * (ref.x - com[0]) : 0) + G.kdX * ((ref.vx ?? 0) - vcom[0]);
  const azDes = G.kpZ * (ref.z - com[1]) - G.kdZ * vcom[1];
  const thDD = G.kpTh * (ref.pitch - q[2]) - G.kdTh * u[2];
  const wrench = [mass * axDes, mass * (azDes + model.g), Ib * thDD];
  const tau = new Array(n - 3).fill(0);
  const forces: V[] = model.legs.map(() => [0, 0]);
  if (stanceLegs.length === 0) return { tau, forces, status: "optimal" };
  const feet = leggedKinematics(model, q).feet;
  const a = opts.slope ?? 0;
  const nrm = [-Math.sin(a), Math.cos(a)];
  const res = distributeContactForces({
    contacts: stanceLegs.map((i) => ({ r: [feet[i][0] - com[0], feet[i][1] - com[1]], n: nrm, mu: opts.mu })),
    wrench,
    mode: "least-squares",
    weights: [1, 1, 1],
    reg: 1e-4,
    fMin: 1,
    fMax: opts.fMax,
  });
  const { g } = leggedDynamics(model, q, u);
  stanceLegs.forEach((leg, k) => {
    const lam = res.forces[k];
    forces[leg] = lam;
    const J = leggedFootJacobian(model, q, leg);
    const ih = 3 + 2 * leg;
    for (const j of [ih, ih + 1]) tau[j - 3] += g[j] - (J[0][j] * lam[0] + J[1][j] * lam[1]);
  });
  return { tau, forces, status: res.status };
}

export interface TrotControllerOptions {
  gait?: Gait;
  vDes?: number;
  height?: number;
  swingHeight?: number;
  mu?: number;
  slope?: number;
  swingKp?: number;
  swingKd?: number;
  raibertKv?: number;
  stanceGains?: Partial<StanceControlGains>;
}

export interface TrotController {
  /** joint torques for the current sim state */
  update(q: ArrayLike<number>, u: ArrayLike<number>, t: number): number[];
  readonly schedule: { stance: boolean; phase: number }[];
}

/**
 * Simple trot controller for the planar quadruped: gait scheduler, stance-force QP, swing-foot
 * spline tracked by Cartesian PD (τ = Jᵀ F + g_leg), Raibert footstep placement.
 */
export function createTrotController(model: PlanarLeggedModel, o: TrotControllerOptions = {}): TrotController {
  const gait = o.gait ?? TROT_GAIT;
  const vDes = o.vDes ?? 0.3;
  const height = o.height ?? 0.35;
  const sh = o.swingHeight ?? 0.08;
  const mu = o.mu ?? 0.8;
  const a = o.slope ?? 0;
  const kp = o.swingKp ?? 800;
  const kd = o.swingKd ?? 40;
  const kvR = o.raibertKv ?? 0.05;
  const Tst = gait.period * gait.duty;
  const Tsw = gait.period * (1 - gait.duty);
  const nL = model.legs.length;
  const wasStance: boolean[] = new Array(nL).fill(true);
  const liftoff: V[] = new Array(nL).fill(null).map(() => [0, 0]);
  let schedule = gaitSchedule(gait, 0);
  const groundZ = (x: number) => x * Math.tan(a);
  return {
    update(q, u, t) {
      schedule = gaitSchedule(gait, t);
      const stanceLegs: number[] = [];
      schedule.forEach((s, i) => s.stance && stanceLegs.push(i));
      const { com } = leggedCoM(model, q);
      // height reference measured along the vertical above the ground under the CoM
      const st = stanceTorques(model, q, u, stanceLegs, { vx: vDes, z: groundZ(com[0]) + height, pitch: -a }, { mu, slope: a, gains: o.stanceGains });
      const tau = st.tau;
      const kinm = leggedKinematics(model, q);
      const { g } = leggedDynamics(model, q, u);
      schedule.forEach((s, i) => {
        if (s.stance) {
          wasStance[i] = true;
          return;
        }
        if (wasStance[i]) {
          liftoff[i] = kinm.feet[i].slice();
          wasStance[i] = false;
        }
        const hip = kinm.hips[i];
        const vx = u[0];
        const tx = raibertFootstep(hip[0] + vx * Tsw * (1 - s.phase), vx, vDes, Tst, kvR);
        const target = [tx, groundZ(tx)];
        const tr = swingFootTrajectory(liftoff[i], target, sh, s.phase);
        const pf = kinm.feet[i];
        const J = leggedFootJacobian(model, q, i);
        const vf = J.map((r) => r.reduce((acc, v, j) => acc + v * u[j], 0));
        const F = [kp * (tr.p[0] - pf[0]) + kd * (tr.dp[0] / Tsw - vf[0]), kp * (tr.p[1] - pf[1]) + kd * (tr.dp[1] / Tsw - vf[1])];
        const ih = 3 + 2 * i;
        for (const j of [ih, ih + 1]) tau[j - 3] += J[0][j] * F[0] + J[1][j] * F[1] + g[j];
      });
      return tau;
    },
    get schedule() {
      return schedule;
    },
  };
}
