// Dense strictly-convex QP solver: Goldfarb–Idnani dual active-set method (DECISIONS E4),
// following the structure of quadprog / eiquadprog (Gaspero), plus a hierarchical QP.
//
//   minimise ½ xᵀ H x + fᵀ x   s.t.   Aeq x = beq,   Ain x ≤ bin
//
// H must be symmetric positive definite.

import { cholInPlace, mulM, mulMV, nullBasis, transposeM, zerosM, type M, type V } from "./la";

export type QPStatus = "optimal" | "infeasible" | "max-iterations";

export interface QPResult {
  x: number[];
  /** objective value ½xᵀHx + fᵀx */
  value: number;
  status: QPStatus;
  iterations: number;
  /** multipliers of the equalities (sign per the Lagrangian ½xᵀHx + fᵀx + λᵀ(Aeq x − beq)) */
  lambdaEq: number[];
  /** multipliers of the inequalities (≥ 0, zero when inactive) */
  lambdaIn: number[];
  /** indices of active inequalities */
  active: number[];
}

function dist(a: number, b: number): number {
  const a1 = Math.abs(a);
  const b1 = Math.abs(b);
  if (a1 > b1) {
    const t = b1 / a1;
    return a1 * Math.sqrt(1 + t * t);
  }
  if (b1 > a1) {
    const t = a1 / b1;
    return b1 * Math.sqrt(1 + t * t);
  }
  return a1 * Math.SQRT2;
}

/**
 * Solve a dense convex QP with the Goldfarb–Idnani dual method.
 * Throws if H is not positive definite. Returns status 'infeasible' if the constraints cannot be met.
 */
export function solveQP(H: number[][], f: number[], Aeq?: number[][] | null, beq?: number[] | null, Ain?: number[][] | null, bin?: number[] | null, opts: { maxIter?: number } = {}): QPResult {
  const n = H.length;
  const p = Aeq ? Aeq.length : 0;
  const m = Ain ? Ain.length : 0;
  const maxIter = opts.maxIter ?? 50 * (n + p + m) + 100;
  // constraint form of eiquadprog: CEᵀx + ce0 = 0, CIᵀx + ci0 ≥ 0
  // equality i: np = Aeq[i], ce0 = −beq[i]; inequality i: np = −Ain[i], ci0 = bin[i]
  const ceRow = (i: number) => Aeq![i];
  const ce0 = (i: number) => -beq![i];
  const ciRow = (i: number): V => Ain![i].map((v) => -v);
  const ci0 = (i: number) => bin![i];

  const Lf = new Float64Array(n * n);
  if (!cholInPlace(H, Lf, n)) throw new Error("solveQP: H is not positive definite");
  let c1 = 0;
  for (let i = 0; i < n; i++) c1 += H[i][i];
  // J = L^{-T}
  const J: M = zerosM(n, n);
  for (let col = 0; col < n; col++) {
    // solve Lᵀ x = e_col  → column of L^{-T}
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = i === col ? 1 : 0;
      for (let k = i + 1; k < n; k++) s -= Lf[k * n + i] * x[k];
      x[i] = s / Lf[i * n + i];
    }
    for (let i = 0; i < n; i++) J[i][col] = x[i];
  }
  let c2 = 0;
  for (let i = 0; i < n; i++) c2 += J[i][i];
  const R: M = zerosM(n, n);
  let Rnorm = 1;
  const eps = Number.EPSILON;

  // unconstrained minimum x = −H⁻¹ f = −J Jᵀ f
  const Jtf = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += J[i][j] * f[i];
    Jtf[j] = s;
  }
  const x = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += J[i][j] * Jtf[j];
    x[i] = -s;
  }
  const value = () => {
    const Hx = mulMV(H, x);
    let v = 0;
    for (let i = 0; i < n; i++) v += 0.5 * x[i] * Hx[i] + f[i] * x[i];
    return v;
  };

  const total = p + m;
  const A = new Array(total + 1).fill(0); // active set: eq encoded −i−1, ineq index ≥ 0
  const Aold = new Array(total + 1).fill(0);
  const u = new Array(total + 1).fill(0);
  const uold = new Array(total + 1).fill(0);
  const xold = new Array(n).fill(0);
  const d = new Array(n).fill(0);
  const z = new Array(n).fill(0);
  const r = new Array(total + 1).fill(0);
  const s = new Array(m).fill(0);
  const iai = new Array(m).fill(0);
  const iaexcl = new Array(m).fill(true);
  let iq = 0;
  let iter = 0;

  const computeD = (np: ArrayLike<number>) => {
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) sum += J[j][i] * np[j];
      d[i] = sum;
    }
  };
  const updateZ = () => {
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = iq; j < n; j++) sum += J[i][j] * d[j];
      z[i] = sum;
    }
  };
  const updateR = () => {
    for (let i = iq - 1; i >= 0; i--) {
      let sum = 0;
      for (let j = i + 1; j < iq; j++) sum += R[i][j] * r[j];
      r[i] = (d[i] - sum) / R[i][i];
    }
  };
  const addConstraint = (): boolean => {
    for (let j = n - 1; j >= iq + 1; j--) {
      let cc = d[j - 1];
      let ss = d[j];
      const h = dist(cc, ss);
      if (h === 0) continue;
      d[j] = 0;
      ss /= h;
      cc /= h;
      if (cc < 0) {
        cc = -cc;
        ss = -ss;
        d[j - 1] = -h;
      } else d[j - 1] = h;
      const xny = ss / (1 + cc);
      for (let k = 0; k < n; k++) {
        const t1 = J[k][j - 1];
        const t2 = J[k][j];
        J[k][j - 1] = t1 * cc + t2 * ss;
        J[k][j] = xny * (t1 + J[k][j - 1]) - t2;
      }
    }
    iq++;
    for (let i = 0; i < iq; i++) R[i][iq - 1] = d[i];
    if (Math.abs(d[iq - 1]) <= eps * Rnorm) return false;
    Rnorm = Math.max(Rnorm, Math.abs(d[iq - 1]));
    return true;
  };
  const deleteConstraint = (l: number) => {
    let qq = -1;
    for (let i = p; i < iq; i++)
      if (A[i] === l) {
        qq = i;
        break;
      }
    if (qq < 0) return;
    for (let i = qq; i < iq - 1; i++) {
      A[i] = A[i + 1];
      u[i] = u[i + 1];
      for (let j = 0; j < n; j++) R[j][i] = R[j][i + 1];
    }
    A[iq - 1] = A[iq];
    u[iq - 1] = u[iq];
    A[iq] = 0;
    u[iq] = 0;
    for (let j = 0; j < iq; j++) R[j][iq - 1] = 0;
    iq--;
    if (iq === 0) return;
    for (let j = qq; j < iq; j++) {
      let cc = R[j][j];
      let ss = R[j + 1][j];
      const h = dist(cc, ss);
      if (h === 0) continue;
      cc /= h;
      ss /= h;
      R[j + 1][j] = 0;
      if (cc < 0) {
        R[j][j] = -h;
        cc = -cc;
        ss = -ss;
      } else R[j][j] = h;
      const xny = ss / (1 + cc);
      for (let k = j + 1; k < iq; k++) {
        const t1 = R[j][k];
        const t2 = R[j + 1][k];
        R[j][k] = t1 * cc + t2 * ss;
        R[j + 1][k] = xny * (t1 + R[j][k]) - t2;
      }
      for (let k = 0; k < n; k++) {
        const t1 = J[k][j];
        const t2 = J[k][j + 1];
        J[k][j] = t1 * cc + t2 * ss;
        J[k][j + 1] = xny * (J[k][j] + t1) - t2;
      }
    }
  };

  const result = (status: QPStatus): QPResult => {
    const lambdaEq = new Array(p).fill(0);
    const lambdaIn = new Array(m).fill(0);
    const active: number[] = [];
    for (let i = 0; i < iq; i++) {
      if (A[i] < 0) lambdaEq[-A[i] - 1] = -u[i];
      else {
        lambdaIn[A[i]] = u[i];
        active.push(A[i]);
      }
    }
    return { x: x.slice(), value: value(), status, iterations: iter, lambdaEq, lambdaIn, active: active.sort((a, b) => a - b) };
  };

  // equality constraints
  for (let i = 0; i < p; i++) {
    const np = ceRow(i);
    computeD(np);
    updateZ();
    updateR();
    let zz = 0;
    let znp = 0;
    let npx = 0;
    for (let k = 0; k < n; k++) {
      zz += z[k] * z[k];
      znp += z[k] * np[k];
      npx += np[k] * x[k];
    }
    const t2 = Math.abs(zz) > eps ? (-npx - ce0(i)) / znp : 0;
    for (let k = 0; k < n; k++) x[k] += t2 * z[k];
    u[iq] = t2;
    for (let k = 0; k < iq; k++) u[k] -= t2 * r[k];
    A[i] = -i - 1;
    if (!addConstraint()) return result("infeasible"); // dependent equalities
  }

  for (let i = 0; i < m; i++) iai[i] = i;

  let ip = 0;
  let np: V = [];
  // main loop
  // eslint-disable-next-line no-constant-condition
  outer: while (true) {
    if (++iter > maxIter) return result("max-iterations");
    for (let i = p; i < iq; i++) iai[A[i]] = -1;
    let psi = 0;
    for (let i = 0; i < m; i++) {
      iaexcl[i] = true;
      const row = Ain![i];
      let sum = bin![i];
      for (let k = 0; k < n; k++) sum -= row[k] * x[k];
      s[i] = sum;
      psi += Math.min(0, sum);
    }
    if (Math.abs(psi) <= m * eps * c1 * c2 * 100) return result("optimal");
    for (let i = 0; i < iq; i++) {
      uold[i] = u[i];
      Aold[i] = A[i];
    }
    for (let k = 0; k < n; k++) xold[k] = x[k];

    // step 2: choose a violated constraint
    // eslint-disable-next-line no-constant-condition
    l2: while (true) {
      let ss = 0;
      for (let i = 0; i < m; i++) {
        if (s[i] < ss && iai[i] !== -1 && iaexcl[i]) {
          ss = s[i];
          ip = i;
        }
      }
      if (ss >= 0) return result("optimal");
      np = ciRow(ip);
      u[iq] = 0;
      A[iq] = ip;

      // step 2a
      // eslint-disable-next-line no-constant-condition
      while (true) {
        if (++iter > maxIter) return result("max-iterations");
        computeD(np);
        updateZ();
        updateR();
        let l = 0;
        let t1 = Infinity;
        for (let k = p; k < iq; k++) {
          if (r[k] > 0 && u[k] / r[k] < t1) {
            t1 = u[k] / r[k];
            l = A[k];
          }
        }
        let zz = 0;
        let znp = 0;
        for (let k = 0; k < n; k++) {
          zz += z[k] * z[k];
          znp += z[k] * np[k];
        }
        const t2 = Math.abs(zz) > eps ? -s[ip] / znp : Infinity;
        const t = Math.min(t1, t2);
        if (!Number.isFinite(t)) return result("infeasible");
        if (!Number.isFinite(t2)) {
          // step in dual space only
          for (let k = 0; k < iq; k++) u[k] -= t * r[k];
          u[iq] += t;
          iai[l] = l;
          deleteConstraint(l);
          continue;
        }
        for (let k = 0; k < n; k++) x[k] += t * z[k];
        for (let k = 0; k < iq; k++) u[k] -= t * r[k];
        u[iq] += t;
        if (t === t2) {
          // full step: add constraint ip
          if (!addConstraint()) {
            iaexcl[ip] = false;
            deleteConstraint(ip);
            for (let i = 0; i < m; i++) iai[i] = i;
            for (let i = p; i < iq; i++) {
              A[i] = Aold[i];
              u[i] = uold[i];
              iai[A[i]] = -1;
            }
            for (let k = 0; k < n; k++) x[k] = xold[k];
            continue l2;
          }
          iai[ip] = -1;
          continue outer;
        }
        // partial step: drop constraint l
        iai[l] = l;
        deleteConstraint(l);
        let sum = bin![ip];
        for (let k = 0; k < n; k++) sum -= Ain![ip][k] * x[k];
        s[ip] = sum;
      }
    }
  }
}

/** KKT residual check helper (useful in tests and labs): max violation of Aeq x = beq and Ain x ≤ bin. */
export function qpConstraintViolation(x: number[], Aeq?: number[][] | null, beq?: number[] | null, Ain?: number[][] | null, bin?: number[] | null): number {
  let v = 0;
  if (Aeq) Aeq.forEach((row, i) => (v = Math.max(v, Math.abs(row.reduce((s, a, k) => s + a * x[k], 0) - beq![i]))));
  if (Ain) Ain.forEach((row, i) => (v = Math.max(v, row.reduce((s, a, k) => s + a * x[k], 0) - bin![i])));
  return v;
}

export interface HqpTask {
  /** least-squares task ‖A x − b‖² */
  A: number[][];
  b: number[];
  weight?: number;
}

/**
 * Hierarchical (lexicographic) QP: tasks are solved in priority order; each level minimises its
 * residual within the optimal set of the levels above (null-space parametrisation x = x* + Z w),
 * subject to shared inequalities Ain x ≤ bin. `reg` adds damping ‖w‖² at each level.
 */
export function solveHierarchicalQP(tasks: HqpTask[], n: number, Ain?: number[][] | null, bin?: number[] | null, reg = 1e-9): { x: number[]; levels: { residual: number; status: QPStatus }[]; status: QPStatus } {
  let xs = new Array(n).fill(0);
  let Z: M = zerosM(n, n);
  for (let i = 0; i < n; i++) Z[i][i] = 1;
  const stacked: M = [];
  const levels: { residual: number; status: QPStatus }[] = [];
  let status: QPStatus = "optimal";
  for (const task of tasks) {
    const k = Z[0]?.length ?? 0;
    if (k === 0) {
      const res = task.A.map((row, i) => row.reduce((s, a, j) => s + a * xs[j], 0) - task.b[i]);
      levels.push({ residual: Math.hypot(...res), status: "optimal" });
      continue;
    }
    const AZ = mulM(task.A, Z);
    const r0 = task.b.map((bi, i) => bi - task.A[i].reduce((s, a, j) => s + a * xs[j], 0));
    const w = task.weight ?? 1;
    const Hq = mulM(transposeM(AZ), AZ).map((row, i) => row.map((v, j) => w * v + (i === j ? reg : 0)));
    const fq = transposeM(AZ).map((row) => -w * row.reduce((s, a, i) => s + a * r0[i], 0));
    let AinZ: M | null = null;
    let binZ: V | null = null;
    if (Ain && Ain.length) {
      AinZ = mulM(Ain, Z);
      binZ = bin!.map((bi, i) => bi - Ain[i].reduce((s, a, j) => s + a * xs[j], 0));
    }
    const sol = solveQP(Hq, fq, null, null, AinZ, binZ);
    if (sol.status !== "optimal") status = sol.status;
    const dx = mulMV(Z, sol.x);
    xs = xs.map((v, i) => v + dx[i]);
    const res = task.A.map((row, i) => row.reduce((s, a, j) => s + a * xs[j], 0) - task.b[i]);
    levels.push({ residual: Math.hypot(...res), status: sol.status });
    for (const row of task.A) stacked.push(row);
    Z = nullBasis(stacked, n);
  }
  return { x: xs, levels, status };
}
