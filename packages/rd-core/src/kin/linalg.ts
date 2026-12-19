/**
 * Small dense linear-algebra helpers for the kinematics core.
 *
 * Public API uses plain `number[]` (vectors) and row-major `number[][]` (matrices).
 * Decompositions (SVD, linear solves) are delegated to ml-matrix (DECISIONS E3).
 */
import { Matrix, SingularValueDecomposition, solve as mlSolve } from "ml-matrix";

export type Vec = number[];
export type Vec3 = number[];
export type Mat = number[][];
export type Mat3 = number[][];
export type Mat4 = number[][];

// ---------------------------------------------------------------- vectors

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return [x, y, z];
}

export function vadd(a: Vec, b: Vec): Vec {
  return a.map((v, i) => v + b[i]);
}

export function vsub(a: Vec, b: Vec): Vec {
  return a.map((v, i) => v - b[i]);
}

export function vscale(a: Vec, s: number): Vec {
  return a.map((v) => v * s);
}

export function dot(a: Vec, b: Vec): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function norm(a: Vec): number {
  return Math.sqrt(dot(a, a));
}

export function normalize(a: Vec): Vec {
  const n = norm(a);
  if (n === 0) throw new RangeError("normalize: zero-length vector");
  return vscale(a, 1 / n);
}

export function zerosVec(n: number): Vec {
  return new Array<number>(n).fill(0);
}

// ---------------------------------------------------------------- matrices

export function zeros(rows: number, cols: number): Mat {
  return Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
}

export function identity(n: number): Mat {
  const I = zeros(n, n);
  for (let i = 0; i < n; i++) I[i][i] = 1;
  return I;
}

export function cloneMat(A: Mat): Mat {
  return A.map((r) => r.slice());
}

export function transpose(A: Mat): Mat {
  const m = A.length;
  const n = m ? A[0].length : 0;
  const T = zeros(n, m);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) T[j][i] = A[i][j];
  return T;
}

/** General matrix product A·B. */
export function matmul(A: Mat, B: Mat): Mat {
  const m = A.length;
  const k = B.length;
  const n = k ? B[0].length : 0;
  if (m && A[0].length !== k) throw new RangeError(`matmul: ${m}x${A[0].length} · ${k}x${n}`);
  const C = zeros(m, n);
  for (let i = 0; i < m; i++) {
    const Ai = A[i];
    const Ci = C[i];
    for (let p = 0; p < k; p++) {
      const a = Ai[p];
      if (a === 0) continue;
      const Bp = B[p];
      for (let j = 0; j < n; j++) Ci[j] += a * Bp[j];
    }
  }
  return C;
}

/** 3×3 product (unrolled). */
export function mat3Mul(A: Mat3, B: Mat3): Mat3 {
  const C = zeros(3, 3);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
  return C;
}

/** 4×4 product (unrolled inner loop). */
export function mat4Mul(A: Mat4, B: Mat4): Mat4 {
  const C = zeros(4, 4);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j] + A[i][3] * B[3][j];
  return C;
}

export function matVec(A: Mat, v: Vec): Vec {
  return A.map((row) => dot(row, v));
}

export function matAdd(A: Mat, B: Mat): Mat {
  return A.map((r, i) => r.map((v, j) => v + B[i][j]));
}

export function matSub(A: Mat, B: Mat): Mat {
  return A.map((r, i) => r.map((v, j) => v - B[i][j]));
}

export function matScale(A: Mat, s: number): Mat {
  return A.map((r) => r.map((v) => v * s));
}

/** Frobenius norm. */
export function matNorm(A: Mat): number {
  let s = 0;
  for (const r of A) for (const v of r) s += v * v;
  return Math.sqrt(s);
}

/** Max absolute entry-wise difference. */
export function maxAbsDiff(A: Mat, B: Mat): number {
  let m = 0;
  for (let i = 0; i < A.length; i++)
    for (let j = 0; j < A[i].length; j++) m = Math.max(m, Math.abs(A[i][j] - B[i][j]));
  return m;
}

/** Extract rows [r0, r1) of A. */
export function rowsOf(A: Mat, r0: number, r1: number): Mat {
  return A.slice(r0, r1).map((r) => r.slice());
}

/** Determinant (closed form up to 3×3, LU with partial pivoting otherwise). */
export function det(A: Mat): number {
  const n = A.length;
  if (n === 0) return 1;
  if (A[0].length !== n) throw new RangeError("det: matrix must be square");
  if (n === 1) return A[0][0];
  if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
  if (n === 3)
    return (
      A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
      A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
      A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
    );
  const M = cloneMat(A);
  let d = 1;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (M[p][c] === 0) return 0;
    if (p !== c) {
      [M[p], M[c]] = [M[c], M[p]];
      d = -d;
    }
    d *= M[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k < n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return d;
}

/** Solve A·X = B for square A (B may be a vector or a matrix). */
export function solveLinear(A: Mat, b: Vec): Vec;
export function solveLinear(A: Mat, B: Mat): Mat;
export function solveLinear(A: Mat, B: Vec | Mat): Vec | Mat {
  const isVec = !Array.isArray(B[0]);
  const rhs = isVec ? (B as Vec).map((v) => [v]) : (B as Mat);
  const X = mlSolve(new Matrix(A), new Matrix(rhs)).to2DArray();
  return isVec ? X.map((r) => r[0]) : X;
}

// ---------------------------------------------------------------- SVD family

export interface SVDResult {
  /** m×k left singular vectors (columns), k = min(m, n). */
  U: Mat;
  /** k singular values, descending. */
  S: Vec;
  /** n×k right singular vectors (columns). */
  V: Mat;
}

/** Thin SVD A = U·diag(S)·Vᵀ with singular values sorted descending. */
export function svd(A: Mat): SVDResult {
  const m = A.length;
  const n = A[0].length;
  const k = Math.min(m, n);
  const d = new SingularValueDecomposition(new Matrix(A), { autoTranspose: true });
  const Uf = d.leftSingularVectors.to2DArray();
  const Vf = d.rightSingularVectors.to2DArray();
  const Sf = d.diagonal;
  const order = Sf.map((s, i) => [s, i] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, k)
    .map((x) => x[1]);
  return {
    U: Uf.map((row) => order.map((i) => row[i] ?? 0)),
    S: order.map((i) => Math.max(0, Sf[i] ?? 0)),
    V: Vf.map((row) => order.map((i) => row[i] ?? 0)),
  };
}

/** Singular values of A, descending. */
export function singularValues(A: Mat): Vec {
  return svd(A).S;
}

/**
 * Moore–Penrose pseudo-inverse via SVD. Singular values below `tol`
 * (default max(m,n)·eps·σ_max) are treated as zero.
 */
export function pinv(A: Mat, tol?: number): Mat {
  const m = A.length;
  const n = A[0].length;
  const { U, S, V } = svd(A);
  const t = tol ?? Math.max(m, n) * Number.EPSILON * (S[0] ?? 0);
  const P = zeros(n, m);
  for (let k = 0; k < S.length; k++) {
    if (S[k] <= t) continue;
    const inv = 1 / S[k];
    for (let i = 0; i < n; i++) {
      const vik = V[i][k] * inv;
      if (vik === 0) continue;
      for (let j = 0; j < m; j++) P[i][j] += vik * U[j][k];
    }
  }
  return P;
}

/**
 * Damped least-squares inverse J* = Jᵀ(JJᵀ + λ²I)⁻¹ (n×m).
 * λ = 0 falls back to the pseudo-inverse.
 */
export function dls(J: Mat, lambda: number): Mat {
  if (lambda === 0) return pinv(J);
  const m = J.length;
  const Jt = transpose(J);
  const A = matmul(J, Jt);
  const l2 = lambda * lambda;
  for (let i = 0; i < m; i++) A[i][i] += l2;
  // (JJᵀ+λ²I)⁻¹ J is m×n; its transpose is J*, since the bracket is symmetric.
  return transpose(solveLinear(A, J));
}

/** Null-space projector N = I − J⁺J (n×n). Pass a precomputed J⁺ to save work. */
export function nullSpaceProjector(J: Mat, Jpinv?: Mat): Mat {
  const n = J[0].length;
  const P = Jpinv ?? pinv(J);
  return matSub(identity(n), matmul(P, J));
}
