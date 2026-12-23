/**
 * Matrix Lab state and math. Pure: no React. Products, determinants and the condition number come from
 * @robot-dojo/rd-core (kin); only the 2×2 adjugate formula of the lesson is written out here.
 *
 *   product      : A and B, the unit square under AB (B first) and BA (A first)
 *   determinant  : A, the unit square under A
 *   inverse      : A, the unit circle under A, a point x and y = A x
 */
import { conditionNumber, det, matmul, matNorm, matSub, matVec, type Mat } from "@robot-dojo/rd-core/src/kin";
import { meta } from "./meta";

/** slider range of every matrix entry */
export const LIMIT = 2;

export const DEFAULTS = {
  mode: "product",
  a11: 2,
  a12: 0,
  a21: 0,
  a22: 1,
  b11: 1,
  b12: 0,
  b21: 1,
  b22: 1,
  /** inverse mode: the point x */
  x1: 1,
  x2: 0.5,
};

export type MatrixState = typeof DEFAULTS;

/** Starting matrices of a lesson figure (they replace the defaults of the product mode). */
const PRESETS: Record<string, Partial<MatrixState>> = {
  determinant: { a11: 1.5, a12: 0.5, a21: 0.5, a22: 1 },
  inverse: { a11: 3, a12: 1, a21: 2, a22: 4 },
};

/** Defaults for a content mode name (the playground, with no mode, starts with the product). */
export function defaultsFor(mode: string): MatrixState {
  return { ...DEFAULTS, ...PRESETS[normalizeMode(mode)], mode: normalizeMode(mode) };
}

const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);

/** Content mode name or alias → a known mode (unknown → the default mode). */
export function normalizeMode(m: unknown): string {
  const s = typeof m === "string" ? m : "";
  const a = meta.aliases[s] ?? s;
  return meta.modes.includes(a) ? a : meta.modes[0];
}

/** Clamp every entry to ±LIMIT and map mode aliases. */
export function validate(s: MatrixState): MatrixState {
  const c = (v: number) => clamp(v, -LIMIT, LIMIT);
  return {
    ...s,
    mode: normalizeMode(s.mode),
    a11: c(s.a11),
    a12: c(s.a12),
    a21: c(s.a21),
    a22: c(s.a22),
    b11: c(s.b11),
    b12: c(s.b12),
    b21: c(s.b21),
    b22: c(s.b22),
    x1: c(s.x1),
    x2: c(s.x2),
  };
}

export const matA = (s: MatrixState): Mat => [
  [s.a11, s.a12],
  [s.a21, s.a22],
];
export const matB = (s: MatrixState): Mat => [
  [s.b11, s.b12],
  [s.b21, s.b22],
];

export type Point = [number, number];

/** the unit square, counter-clockwise from the origin, closed */
export const UNIT_SQUARE: Point[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
  [0, 0],
];

/** Points of the unit circle (closed polyline). */
export function unitCircle(n = 64): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => [Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n)]);
}

/** Image of points under M. */
export function mapPoints(M: Mat, pts: Point[]): Point[] {
  return pts.map((p) => {
    const q = matVec(M, p);
    return [q[0], q[1]];
  });
}

/** One-row table of named numbers for Export CSV; a matrix becomes its entries `A11, A12, A21, A22`. */
export function csvColumns(values: Record<string, number | Mat>): { name: string; values: number[] }[] {
  const cols: { name: string; values: number[] }[] = [];
  for (const [name, v] of Object.entries(values)) {
    if (typeof v === "number") cols.push({ name, values: [v] });
    else v.forEach((row, i) => row.forEach((x, j) => cols.push({ name: `${name}${i + 1}${j + 1}`, values: [x] })));
  }
  return cols;
}

export interface Composition {
  /** AB: first B, then A */
  ab: Mat;
  /** BA: first A, then B */
  ba: Mat;
  /** ‖AB − BA‖ (Frobenius); 0 when A and B commute */
  commutator: number;
}

export function compose(A: Mat, B: Mat): Composition {
  const ab = matmul(A, B);
  const ba = matmul(B, A);
  return { ab, ba, commutator: matNorm(matSub(ab, ba)) };
}

/** a determinant this small counts as zero in the lab (the sliders move in steps of 0.1) */
export const SINGULAR = 1e-9;

export function isSingular(A: Mat): boolean {
  return Math.abs(det(A)) < SINGULAR;
}

/** The 2×2 inverse by the adjugate formula (1/det) [[d, −b], [−c, a]]; null when A is singular. */
export function inverse2(A: Mat): Mat | null {
  const d = det(A);
  if (Math.abs(d) < SINGULAR) return null;
  return [
    [A[1][1] / d, -A[0][1] / d],
    [-A[1][0] / d, A[0][0] / d],
  ];
}

export interface Conditioning {
  /** κ = σ_max / σ_min; Infinity for a singular matrix */
  kappa: number;
  /** about log10 κ decimal digits are lost when solving with A */
  digitsLost: number;
}

export function conditioning(A: Mat): Conditioning {
  const kappa = conditionNumber(A);
  return { kappa, digitsLost: Number.isFinite(kappa) ? Math.log10(kappa) : Infinity };
}
