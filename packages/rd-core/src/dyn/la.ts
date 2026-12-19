// Private dense linear-algebra helpers for src/dyn (not exported from the barrel).
// Small fixed-size work is hand written; general factorisations use plain loops
// (Cholesky, LU) so hot paths do not allocate when given workspaces.

import { Matrix, SingularValueDecomposition } from "ml-matrix";

export type V = number[];
export type M = number[][];

export function zerosM(r: number, c: number): M {
  const out: M = new Array(r);
  for (let i = 0; i < r; i++) out[i] = new Array(c).fill(0);
  return out;
}

export function eyeM(n: number): M {
  const out = zerosM(n, n);
  for (let i = 0; i < n; i++) out[i][i] = 1;
  return out;
}

export function copyM(A: M): M {
  return A.map((r) => r.slice());
}

export function transposeM(A: M): M {
  const r = A.length;
  const c = r ? A[0].length : 0;
  const out = zerosM(c, r);
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) out[j][i] = A[i][j];
  return out;
}

export function mulM(A: M, B: M): M {
  const r = A.length;
  const k = B.length;
  const c = k ? B[0].length : 0;
  const out = zerosM(r, c);
  for (let i = 0; i < r; i++) {
    const Ai = A[i];
    const oi = out[i];
    for (let l = 0; l < k; l++) {
      const a = Ai[l];
      if (a === 0) continue;
      const Bl = B[l];
      for (let j = 0; j < c; j++) oi[j] += a * Bl[j];
    }
  }
  return out;
}

export function mulMV(A: M, x: ArrayLike<number>): V {
  const out = new Array(A.length).fill(0);
  for (let i = 0; i < A.length; i++) {
    let s = 0;
    const Ai = A[i];
    for (let j = 0; j < Ai.length; j++) s += Ai[j] * x[j];
    out[i] = s;
  }
  return out;
}

/** Aᵀ x */
export function mulMtV(A: M, x: ArrayLike<number>): V {
  const c = A.length ? A[0].length : 0;
  const out = new Array(c).fill(0);
  for (let i = 0; i < A.length; i++) {
    const xi = x[i];
    if (xi === 0) continue;
    const Ai = A[i];
    for (let j = 0; j < c; j++) out[j] += Ai[j] * xi;
  }
  return out;
}

export function addM(A: M, B: M): M {
  return A.map((r, i) => r.map((v, j) => v + B[i][j]));
}

export function subM(A: M, B: M): M {
  return A.map((r, i) => r.map((v, j) => v - B[i][j]));
}

export function scaleM(A: M, s: number): M {
  return A.map((r) => r.map((v) => v * s));
}

export function addV(a: ArrayLike<number>, b: ArrayLike<number>): V {
  const out = new Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] + b[i];
  return out;
}

export function subV(a: ArrayLike<number>, b: ArrayLike<number>): V {
  const out = new Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] - b[i];
  return out;
}

export function scaleV(a: ArrayLike<number>, s: number): V {
  const out = new Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] * s;
  return out;
}

export function dotV(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function normV(a: ArrayLike<number>): number {
  return Math.sqrt(dotV(a, a));
}

export function cross3(a: ArrayLike<number>, b: ArrayLike<number>): V {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function skew3(a: ArrayLike<number>): M {
  return [
    [0, -a[2], a[1]],
    [a[2], 0, -a[0]],
    [-a[1], a[0], 0],
  ];
}

/** Cholesky factor L (lower) of SPD A, in place into L. Returns false if not SPD. */
export function cholInPlace(A: ArrayLike<number>[] | M, L: Float64Array, n: number): boolean {
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = (A[i] as ArrayLike<number>)[j];
      for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      if (i === j) {
        if (!(s > 0)) return false;
        L[i * n + i] = Math.sqrt(s);
      } else {
        L[i * n + j] = s / L[j * n + j];
      }
    }
    for (let j = i + 1; j < n; j++) L[i * n + j] = 0;
  }
  return true;
}

/** Solve (L Lᵀ) x = b given packed Cholesky factor; writes into x. */
export function cholSolveInPlace(L: Float64Array, n: number, b: ArrayLike<number>, x: Float64Array | number[]): void {
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i * n + k] * x[k];
    x[i] = s / L[i * n + i];
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i];
    for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k];
    x[i] = s / L[i * n + i];
  }
}

/** Solve SPD system A x = b (Cholesky). Throws if A is not SPD. */
export function solveSPD(A: M, b: ArrayLike<number>): V {
  const n = A.length;
  const L = new Float64Array(n * n);
  if (!cholInPlace(A, L, n)) throw new Error("solveSPD: matrix is not positive definite");
  const x = new Array(n).fill(0);
  cholSolveInPlace(L, n, b, x);
  return x;
}

/** Inverse of an SPD matrix via Cholesky. */
export function invSPD(A: M): M {
  const n = A.length;
  const L = new Float64Array(n * n);
  if (!cholInPlace(A, L, n)) throw new Error("invSPD: matrix is not positive definite");
  const out = zerosM(n, n);
  const e = new Array(n).fill(0);
  const x = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    e.fill(0);
    e[j] = 1;
    cholSolveInPlace(L, n, e, x);
    for (let i = 0; i < n; i++) out[i][j] = x[i];
  }
  return out;
}

/** General square solve with partial-pivot LU (Gaussian elimination). */
export function solveGeneral(A: M, b: ArrayLike<number>): V {
  const n = A.length;
  const a = copyM(A);
  const x = Array.from(b as ArrayLike<number>);
  for (let k = 0; k < n; k++) {
    let p = k;
    let mx = Math.abs(a[k][k]);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(a[i][k]);
      if (v > mx) {
        mx = v;
        p = i;
      }
    }
    if (mx === 0) throw new Error("solveGeneral: singular matrix");
    if (p !== k) {
      const t = a[k];
      a[k] = a[p];
      a[p] = t;
      const tb = x[k];
      x[k] = x[p];
      x[p] = tb;
    }
    const akk = a[k][k];
    for (let i = k + 1; i < n; i++) {
      const f = a[i][k] / akk;
      if (f === 0) continue;
      const ai = a[i];
      const ak = a[k];
      for (let j = k; j < n; j++) ai[j] -= f * ak[j];
      x[i] -= f * x[k];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = x[i];
    for (let j = i + 1; j < n; j++) s -= a[i][j] * x[j];
    x[i] = s / a[i][i];
  }
  return x;
}

export function invGeneral(A: M): M {
  const n = A.length;
  const out = zerosM(n, n);
  for (let j = 0; j < n; j++) {
    const e = new Array(n).fill(0);
    e[j] = 1;
    const col = solveGeneral(A, e);
    for (let i = 0; i < n; i++) out[i][j] = col[i];
  }
  return out;
}

/** Orthonormal basis of the null space of A (columns), via SVD. */
export function nullBasis(A: M, n: number, tol = 1e-10): M {
  if (A.length === 0) return eyeM(n);
  // pad rows so SVD gives full V (ml-matrix needs rows >= cols for full V in some versions)
  const rows = Math.max(A.length, n);
  const P = zerosM(rows, n);
  for (let i = 0; i < A.length; i++) for (let j = 0; j < n; j++) P[i][j] = A[i][j];
  const svd = new SingularValueDecomposition(new Matrix(P), { autoTranspose: false });
  const s = svd.diagonal;
  const Vm = svd.rightSingularVectors;
  const smax = Math.max(...s, 0);
  const cols: number[] = [];
  for (let j = 0; j < n; j++) if (!(s[j] > tol * Math.max(1, smax))) cols.push(j);
  const out = zerosM(n, cols.length);
  for (let i = 0; i < n; i++) for (let k = 0; k < cols.length; k++) out[i][k] = Vm.get(i, cols[k]);
  return out;
}

export function maxAbs(a: ArrayLike<number>): number {
  let m = 0;
  for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]));
  return m;
}

export function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

// ---- 3x3 rotation helpers (private; names prefixed to avoid clashing with src/kin) ----

export function rot3Axis(axis: ArrayLike<number>, angle: number): M {
  const n = normV(axis);
  const x = axis[0] / n;
  const y = axis[1] / n;
  const z = axis[2] / n;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const C = 1 - c;
  return [
    [c + x * x * C, x * y * C - z * s, x * z * C + y * s],
    [y * x * C + z * s, c + y * y * C, y * z * C - x * s],
    [z * x * C - y * s, z * y * C + x * s, c + z * z * C],
  ];
}

/** Hamilton product (w,x,y,z). */
export function qMul(a: ArrayLike<number>, b: ArrayLike<number>): V {
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
}

/** Rotation matrix C_IB of unit quaternion (w,x,y,z). Writes into out (row-major 9) if given. */
export function qToR(q: ArrayLike<number>, out?: Float64Array): M {
  const w = q[0];
  const x = q[1];
  const y = q[2];
  const z = q[3];
  const R = [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
  if (out) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out[i * 3 + j] = R[i][j];
  return R;
}

export function qFromAxisAngle(axis: ArrayLike<number>, angle: number): V {
  const n = normV(axis);
  const s = Math.sin(angle / 2) / n;
  return [Math.cos(angle / 2), axis[0] * s, axis[1] * s, axis[2] * s];
}

export function qNormalize(q: number[] | Float64Array, off = 0): void {
  const n = Math.hypot(q[off], q[off + 1], q[off + 2], q[off + 3]);
  for (let i = 0; i < 4; i++) q[off + i] /= n;
}
