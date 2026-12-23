/**
 * Math Lab state and math. Pure: no React. Linear algebra comes from @robot-dojo/rd-core (kin); the small closed-form
 * pieces of the lessons (2×2 eigenvalues, line fit, integrators, centre of mass, broadcasting) are written out here.
 *
 *   system      : A x = b for a 2×2 A (two lines, rank, null space)
 *   lstsq       : a line fitted to six points
 *   eigen       : the unit circle under a 2×2 A: eigenvectors and singular values
 *   gradient    : f(x, y), its gradient and a directional derivative
 *   jacobian    : a small square under a nonlinear map and under its Jacobian
 *   integrators : ẍ = −ω²x by Euler, semi-implicit Euler and RK4 against the exact solution
 *   inertia     : two point masses on a line: centre of mass, I about it and about another axis
 *   broadcast   : the NumPy broadcasting rule for two shapes
 */
import { pinv, svd, type Mat } from "@robot-dojo/rd-core/src/kin";
import { meta } from "./meta";

export const LIMIT = 3;

export const DEFAULTS = {
  mode: "system",
  /** system and eigen: the matrix A */
  a11: 2,
  a12: 1,
  a21: 1,
  a22: -1,
  /** system: right-hand side */
  b1: 3,
  b2: 0,
  /** lstsq: y of the six points at x = 0 … 5 */
  y0: 0.5,
  y1: 1.2,
  y2: 1.4,
  y3: 3.1,
  y4: 3.2,
  y5: 4.6,
  /** gradient: which f, the point and the direction (rad) */
  fn: "bowl",
  px: 1,
  py: 0.5,
  dir: 0.6,
  /** jacobian: the point (u, v) and the patch size */
  u: 1,
  v: 0.8,
  patch: 0.5,
  /** integrators: ω (rad/s), step h (s), final time (s) */
  omega: 2,
  h: 0.25,
  tEnd: 6,
  /** inertia: masses (kg), positions (m) and the axis position (m) */
  m1: 3,
  m2: 1,
  x1: -0.5,
  x2: 1.5,
  axis: 1,
  /** broadcast: shape A = (sa0, sa1), shape B = (sb0, sb1); 0 = that axis is missing */
  sa0: 4,
  sa1: 1,
  sb0: 0,
  sb1: 3,
};

export type MathState = typeof DEFAULTS;

const PRESETS: Record<string, Partial<MathState>> = {
  eigen: { a11: 3, a12: 1, a21: 1, a22: 1 },
};

export function defaultsFor(mode: string): MathState {
  return { ...DEFAULTS, ...PRESETS[normalizeMode(mode)], mode: normalizeMode(mode) };
}

const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);

export function normalizeMode(m: unknown): string {
  const s = typeof m === "string" ? m : "";
  const a = meta.aliases[s] ?? s;
  return meta.modes.includes(a) ? a : meta.modes[0];
}

export const FUNCTIONS = ["bowl", "saddle", "wave"] as const;
export type FnId = (typeof FUNCTIONS)[number];

export function validate(s: MathState): MathState {
  const c = (v: number) => clamp(v, -LIMIT, LIMIT);
  const dim = (v: number, min: number) => Math.round(clamp(v, min, 5));
  return {
    ...s,
    mode: normalizeMode(s.mode),
    a11: c(s.a11),
    a12: c(s.a12),
    a21: c(s.a21),
    a22: c(s.a22),
    b1: clamp(s.b1, -5, 5),
    b2: clamp(s.b2, -5, 5),
    y0: clamp(s.y0, -1, 6),
    y1: clamp(s.y1, -1, 6),
    y2: clamp(s.y2, -1, 6),
    y3: clamp(s.y3, -1, 6),
    y4: clamp(s.y4, -1, 6),
    y5: clamp(s.y5, -1, 6),
    fn: (FUNCTIONS as readonly string[]).includes(s.fn) ? s.fn : "bowl",
    px: clamp(s.px, -2, 2),
    py: clamp(s.py, -2, 2),
    dir: clamp(s.dir, -Math.PI, Math.PI),
    u: clamp(s.u, -2, 2),
    v: clamp(s.v, -2, 2),
    patch: clamp(s.patch, 0.05, 1),
    omega: clamp(s.omega, 0.5, 6),
    h: clamp(s.h, 0.01, 1),
    tEnd: clamp(s.tEnd, 1, 12),
    m1: clamp(s.m1, 0.1, 5),
    m2: clamp(s.m2, 0.1, 5),
    x1: clamp(s.x1, -2, 2),
    x2: clamp(s.x2, -2, 2),
    axis: clamp(s.axis, -2, 2),
    sa0: dim(s.sa0, 1),
    sa1: dim(s.sa1, 1),
    sb0: dim(s.sb0, 0),
    sb1: dim(s.sb1, 1),
  };
}

export const matA = (s: MathState): Mat => [
  [s.a11, s.a12],
  [s.a21, s.a22],
];

export type Point = [number, number];

export function csvColumns(values: Record<string, number | Mat>): { name: string; values: number[] }[] {
  const cols: { name: string; values: number[] }[] = [];
  for (const [name, v] of Object.entries(values)) {
    if (typeof v === "number") cols.push({ name, values: [v] });
    else v.forEach((row, i) => row.forEach((x, j) => cols.push({ name: `${name}${i + 1}${j + 1}`, values: [x] })));
  }
  return cols;
}

// ------------------------------------------------------------------ system

export const RANK_TOL = 1e-9;

export interface SystemSolution {
  rank: number;
  /** minimum-norm least-squares solution A⁺b */
  x: Point;
  /** ‖Ax − b‖; 0 when the system is consistent */
  residual: number;
  consistent: boolean;
  /** unit vector spanning the null space when rank = 1 */
  nullDir: Point | null;
}

export function solveSystem(A: Mat, b: Point): SystemSolution {
  const { S, V } = svd(A);
  const rank = S.filter((s) => s > RANK_TOL).length;
  const P = pinv(A, RANK_TOL);
  const x: Point = [P[0][0] * b[0] + P[0][1] * b[1], P[1][0] * b[0] + P[1][1] * b[1]];
  const residual = Math.hypot(A[0][0] * x[0] + A[0][1] * x[1] - b[0], A[1][0] * x[0] + A[1][1] * x[1] - b[1]);
  return { rank, x, residual, consistent: residual < 1e-7, nullDir: rank === 1 ? [V[0][1], V[1][1]] : null };
}

// ------------------------------------------------------------------ lstsq

export const FIT_X = [0, 1, 2, 3, 4, 5];
export const fitYs = (s: MathState): number[] => [s.y0, s.y1, s.y2, s.y3, s.y4, s.y5];

export interface LineFit {
  slope: number;
  intercept: number;
  residuals: number[];
  /** sum of squared residuals */
  rss: number;
}

/** Least-squares line y = slope·x + intercept through (FIT_X[i], ys[i]) from the normal equations. */
export function fitLine(ys: number[]): LineFit {
  const n = ys.length;
  const sx = FIT_X.reduce((a, b) => a + b, 0);
  const sxx = FIT_X.reduce((a, b) => a + b * b, 0);
  const sy = ys.reduce((a, b) => a + b, 0);
  const sxy = FIT_X.reduce((a, x, i) => a + x * ys[i], 0);
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const intercept = (sy - slope * sx) / n;
  const residuals = ys.map((y, i) => y - (slope * FIT_X[i] + intercept));
  return { slope, intercept, residuals, rss: residuals.reduce((a, r) => a + r * r, 0) };
}

// ------------------------------------------------------------------ eigen

export interface Eigen2 {
  real: boolean;
  /** eigenvalues (real parts when complex) */
  values: Point;
  /** imaginary part of the first eigenvalue */
  imag: number;
  /** unit eigenvectors (columns of the pair), only when real and distinct enough */
  vectors: Point[] | null;
}

export function eigen2(A: Mat): Eigen2 {
  const [[a, b], [c, d]] = A;
  const tr = a + d;
  const dt = a * d - b * c;
  const disc = (tr * tr) / 4 - dt;
  if (disc < -1e-12) return { real: false, values: [tr / 2, tr / 2], imag: Math.sqrt(-disc), vectors: null };
  const r = Math.sqrt(Math.max(0, disc));
  const l1 = tr / 2 + r;
  const l2 = tr / 2 - r;
  const vec = (l: number): Point | null => {
    const cand: Point[] = [
      [b, l - a],
      [l - d, c],
    ];
    const best = cand.sort((p, q) => Math.hypot(q[0], q[1]) - Math.hypot(p[0], p[1]))[0];
    const n = Math.hypot(best[0], best[1]);
    return n < 1e-9 ? null : [best[0] / n, best[1] / n];
  };
  const v1 = vec(l1);
  const v2 = vec(l2);
  const distinct = Math.abs(l1 - l2) > 1e-9;
  return { real: true, values: [l1, l2], imag: 0, vectors: distinct && v1 && v2 ? [v1, v2] : null };
}

export interface SvdPair {
  sigma: Point;
  /** left singular vectors u1, u2 */
  u: Point[];
  /** right singular vectors v1, v2 */
  v: Point[];
}

export function svd2(A: Mat): SvdPair {
  const { U, S, V } = svd(A);
  return {
    sigma: [S[0], S[1] ?? 0],
    u: [0, 1].map((k) => [U[0][k], U[1][k]] as Point),
    v: [0, 1].map((k) => [V[0][k], V[1][k]] as Point),
  };
}

// ------------------------------------------------------------------ gradient

export function fieldValue(fn: string, x: number, y: number): number {
  if (fn === "saddle") return x * x - y * y;
  if (fn === "wave") return Math.sin(x) * Math.cos(y);
  return x * x + 2 * y * y;
}

export function fieldGradient(fn: string, x: number, y: number): Point {
  if (fn === "saddle") return [2 * x, -2 * y];
  if (fn === "wave") return [Math.cos(x) * Math.cos(y), -Math.sin(x) * Math.sin(y)];
  return [2 * x, 4 * y];
}

/** Central-difference gradient (used to check the analytic one). */
export function numericGradient(fn: string, x: number, y: number, h = 1e-5): Point {
  return [(fieldValue(fn, x + h, y) - fieldValue(fn, x - h, y)) / (2 * h), (fieldValue(fn, x, y + h) - fieldValue(fn, x, y - h)) / (2 * h)];
}

// ------------------------------------------------------------------ jacobian

/** The nonlinear map of the lab, (u, v) → (u + 0.4 v², v + 0.4 u²). */
export function warp(u: number, v: number): Point {
  return [u + 0.4 * v * v, v + 0.4 * u * u];
}

export function warpJacobian(u: number, v: number): Mat {
  return [
    [1, 0.8 * v],
    [0.8 * u, 1],
  ];
}

/** Outline of the image of the square [u, u+p] × [v, v+p] under the map (curved) and under its linearisation. */
export function patchOutlines(u: number, v: number, p: number, n = 12): { exact: Point[]; linear: Point[] } {
  const ring: Point[] = [];
  for (let i = 0; i <= n; i++) ring.push([i / n, 0]);
  for (let i = 1; i <= n; i++) ring.push([1, i / n]);
  for (let i = 1; i <= n; i++) ring.push([1 - i / n, 1]);
  for (let i = 1; i <= n; i++) ring.push([0, 1 - i / n]);
  const f0 = warp(u, v);
  const J = warpJacobian(u, v);
  return {
    exact: ring.map(([s, t]) => warp(u + s * p, v + t * p)),
    linear: ring.map(([s, t]) => [f0[0] + J[0][0] * s * p + J[0][1] * t * p, f0[1] + J[1][0] * s * p + J[1][1] * t * p] as Point),
  };
}

// ------------------------------------------------------------------ integrators

export interface OdeRun {
  t: number[];
  exact: number[];
  euler: number[];
  semi: number[];
  rk4: number[];
  /** energy ½v² + ½ω²x² of each method, relative to the start */
  eEuler: number[];
  eSemi: number[];
  eRk4: number[];
  /** largest |x − exact| over the run */
  errEuler: number;
  errSemi: number;
  errRk4: number;
}

/** ẍ = −ω²x from x = 1, v = 0, by explicit Euler, semi-implicit Euler and RK4 with step h until tEnd. */
export function runIntegrators(omega: number, h: number, tEnd: number): OdeRun {
  const n = Math.max(1, Math.round(tEnd / h));
  const w2 = omega * omega;
  const energy = (x: number, v: number) => (0.5 * v * v + 0.5 * w2 * x * x) / (0.5 * w2);
  const f = (x: number, v: number): Point => [v, -w2 * x];
  let [xe, ve] = [1, 0];
  let [xs, vs] = [1, 0];
  let [xr, vr] = [1, 0];
  const out: OdeRun = { t: [], exact: [], euler: [], semi: [], rk4: [], eEuler: [], eSemi: [], eRk4: [], errEuler: 0, errSemi: 0, errRk4: 0 };
  for (let i = 0; i <= n; i++) {
    const t = i * h;
    const ex = Math.cos(omega * t);
    out.t.push(t);
    out.exact.push(ex);
    out.euler.push(xe);
    out.semi.push(xs);
    out.rk4.push(xr);
    out.eEuler.push(energy(xe, ve));
    out.eSemi.push(energy(xs, vs));
    out.eRk4.push(energy(xr, vr));
    out.errEuler = Math.max(out.errEuler, Math.abs(xe - ex));
    out.errSemi = Math.max(out.errSemi, Math.abs(xs - ex));
    out.errRk4 = Math.max(out.errRk4, Math.abs(xr - ex));
    // explicit Euler
    const [dx, dv] = f(xe, ve);
    xe += h * dx;
    ve += h * dv;
    // semi-implicit Euler: velocity first, then position with the new velocity
    vs += h * -w2 * xs;
    xs += h * vs;
    // RK4
    const k1 = f(xr, vr);
    const k2 = f(xr + (h / 2) * k1[0], vr + (h / 2) * k1[1]);
    const k3 = f(xr + (h / 2) * k2[0], vr + (h / 2) * k2[1]);
    const k4 = f(xr + h * k3[0], vr + h * k3[1]);
    xr += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    vr += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
  }
  return out;
}

// ------------------------------------------------------------------ inertia

export interface Inertia {
  mass: number;
  com: number;
  /** I about the centre of mass (kg·m²) */
  iCom: number;
  /** I about the axis at `axis` computed directly from the masses */
  iAxis: number;
  /** I_com + M d² (parallel-axis theorem) */
  iParallel: number;
  d: number;
}

export function inertia(m1: number, x1: number, m2: number, x2: number, axis: number): Inertia {
  const mass = m1 + m2;
  const com = (m1 * x1 + m2 * x2) / mass;
  const iCom = m1 * (x1 - com) ** 2 + m2 * (x2 - com) ** 2;
  const iAxis = m1 * (x1 - axis) ** 2 + m2 * (x2 - axis) ** 2;
  const d = axis - com;
  return { mass, com, iCom, iAxis, iParallel: iCom + mass * d * d, d };
}

// ------------------------------------------------------------------ broadcast

/** The NumPy rule: align shapes on the right; sizes must be equal or one of them 1. null when they do not fit. */
export function broadcastShapes(a: number[], b: number[]): number[] | null {
  const n = Math.max(a.length, b.length);
  const out: number[] = [];
  for (let i = 1; i <= n; i++) {
    const x = a[a.length - i] ?? 1;
    const y = b[b.length - i] ?? 1;
    if (x !== y && x !== 1 && y !== 1) return null;
    out.unshift(Math.max(x, y));
  }
  return out;
}

export const shapeA = (s: MathState): number[] => [s.sa0, s.sa1];
export const shapeB = (s: MathState): number[] => (s.sb0 > 0 ? [s.sb0, s.sb1] : [s.sb1]);
