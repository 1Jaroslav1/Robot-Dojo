// T3.1 Rigid-body basics: inertia tensors, frame changes, Newton–Euler for one body,
// torque-free motion (Dzhanibekov T-handle), momentum and energy.
// Inertia tensors are 3x3 number[][] about the centre of mass unless stated.

import { addM, cross3, mulM, mulMV, qMul, qNormalize, qToR, skew3, solveGeneral, transposeM, type M, type V } from "./la";

/** Solid box of side lengths (a along x, b along y, c along z), about its centre. */
export function inertiaBox(m: number, a: number, b: number, c: number): M {
  return [
    [(m * (b * b + c * c)) / 12, 0, 0],
    [0, (m * (a * a + c * c)) / 12, 0],
    [0, 0, (m * (a * a + b * b)) / 12],
  ];
}

/** Solid cylinder of radius r and height h, axis along local z, about its centre. */
export function inertiaCylinder(m: number, r: number, h: number): M {
  const t = (m * (3 * r * r + h * h)) / 12;
  return [
    [t, 0, 0],
    [0, t, 0],
    [0, 0, (m * r * r) / 2],
  ];
}

/** Thin rod of length L along local `axis` ('x'|'y'|'z'), about its centre: mL²/12 transversally. */
export function inertiaRodCenter(m: number, L: number, axis: "x" | "y" | "z" = "x"): M {
  const t = (m * L * L) / 12;
  const d = axis === "x" ? [0, t, t] : axis === "y" ? [t, 0, t] : [t, t, 0];
  return [
    [d[0], 0, 0],
    [0, d[1], 0],
    [0, 0, d[2]],
  ];
}

/** Thin rod about one end: mL²/3 transversally (parallel-axis shift of the centre value). */
export function inertiaRodEnd(m: number, L: number, axis: "x" | "y" | "z" = "x"): M {
  const t = (m * L * L) / 3;
  const d = axis === "x" ? [0, t, t] : axis === "y" ? [t, 0, t] : [t, t, 0];
  return [
    [d[0], 0, 0],
    [0, d[1], 0],
    [0, 0, d[2]],
  ];
}

/** Solid sphere: 2/5 m r². */
export function inertiaSphere(m: number, r: number): M {
  const t = 0.4 * m * r * r;
  return [
    [t, 0, 0],
    [0, t, 0],
    [0, 0, t],
  ];
}

/** I_A = C_AB · I_B · C_ABᵀ (same reference point, frame change). */
export function inertiaRotate(I_B: M, C_AB: M): M {
  return mulM(mulM(C_AB, I_B), transposeM(C_AB));
}

/**
 * Parallel-axis (Steiner) shift: inertia about a point P given the inertia about the
 * centre of mass and r = r_P→COM (any sign; the term is quadratic): I_P = I_C + m(|r|²·1 − r rᵀ).
 */
export function inertiaShift(I_C: M, m: number, r: ArrayLike<number>): M {
  const rr = r[0] * r[0] + r[1] * r[1] + r[2] * r[2];
  const out: M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) out[i][j] = I_C[i][j] + m * ((i === j ? rr : 0) - r[i] * r[j]);
  return out;
}

/** Combined mass, COM and inertia about the combined COM of several bodies (all in one frame). */
export function inertiaCombine(bodies: { m: number; com: ArrayLike<number>; I: M }[]): { m: number; com: V; I: M } {
  let m = 0;
  const c = [0, 0, 0];
  for (const b of bodies) {
    m += b.m;
    for (let k = 0; k < 3; k++) c[k] += b.m * b.com[k];
  }
  for (let k = 0; k < 3; k++) c[k] /= m;
  let I: M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const b of bodies) I = addM(I, inertiaShift(b.I, b.m, [b.com[0] - c[0], b.com[1] - c[1], b.com[2] - c[2]]));
  return { m, com: c, I };
}

/** Newton–Euler for one rigid body about its COM: F = m a_c, N = I ω̇ + ω × (I ω) (gyroscopic term). */
export function newtonEulerWrench(m: number, I: M, aCom: ArrayLike<number>, omega: ArrayLike<number>, omegaDot: ArrayLike<number>): { force: V; torque: V } {
  const Iw = mulMV(I, omega);
  const Iwd = mulMV(I, omegaDot);
  const g = cross3(omega, Iw);
  return { force: [m * aCom[0], m * aCom[1], m * aCom[2]], torque: [Iwd[0] + g[0], Iwd[1] + g[1], Iwd[2] + g[2]] };
}

/** Euler's equation solved for ω̇ = I⁻¹(τ − ω × Iω) (body frame). */
export function eulerAngularAcceleration(I: M, omega: ArrayLike<number>, torque: ArrayLike<number> = [0, 0, 0]): V {
  const Iw = mulMV(I, omega);
  const g = cross3(omega, Iw);
  return solveGeneral(I, [torque[0] - g[0], torque[1] - g[1], torque[2] - g[2]]);
}

/**
 * Time derivative of a free rigid body's attitude state x = [q(w,x,y,z), ω_B(3)] (7 numbers),
 * torque-free unless body torque is given. q̇ = ½ q ⊗ (0, ω_B).
 */
export function rigidBodyAttitudeDerivative(I_B: M, x: ArrayLike<number>, torqueB: ArrayLike<number> = [0, 0, 0]): V {
  const q = [x[0], x[1], x[2], x[3]];
  const w = [x[4], x[5], x[6]];
  const qd = qMul(q, [0, w[0], w[1], w[2]]);
  const wd = eulerAngularAcceleration(I_B, w, torqueB);
  return [0.5 * qd[0], 0.5 * qd[1], 0.5 * qd[2], 0.5 * qd[3], wd[0], wd[1], wd[2]];
}

/** Angular momentum in the world frame L = C_IB · I_B · ω_B for attitude state [q, ω_B]. */
export function angularMomentumWorld(I_B: M, x: ArrayLike<number>): V {
  const R = qToR([x[0], x[1], x[2], x[3]]);
  return mulMV(R, mulMV(I_B, [x[4], x[5], x[6]]));
}

/** Rotational kinetic energy ½ ωᵀ I ω. */
export function rotationalEnergy(I_B: M, omega: ArrayLike<number>): number {
  const Iw = mulMV(I_B, omega);
  return 0.5 * (omega[0] * Iw[0] + omega[1] * Iw[1] + omega[2] * Iw[2]);
}

export interface THandleParams {
  /** handle (cross bar) mass, length, along body y */
  handleMass: number;
  handleLength: number;
  /** stem mass, length, along body x, attached at the handle centre */
  stemMass: number;
  stemLength: number;
}

export const DEFAULT_T_HANDLE: THandleParams = { handleMass: 0.1, handleLength: 0.08, stemMass: 0.1, stemLength: 0.06 };

/**
 * Inertia of a T-handle about its COM (thin rods). Handle along y centred at the origin,
 * stem along +x from the origin. Principal axes = body axes; for the defaults I_x < I_y < I_z,
 * so y (the handle direction) is the intermediate axis (index returned in `intermediateAxis`).
 */
export function tHandleInertia(p: THandleParams = DEFAULT_T_HANDLE): { m: number; com: V; I: M; intermediateAxis: number } {
  const res = inertiaCombine([
    { m: p.handleMass, com: [0, 0, 0], I: inertiaRodCenter(p.handleMass, p.handleLength, "y") },
    { m: p.stemMass, com: [p.stemLength / 2, 0, 0], I: inertiaRodCenter(p.stemMass, p.stemLength, "x") },
  ]);
  const d = [res.I[0][0], res.I[1][1], res.I[2][2]];
  const order = [0, 1, 2].sort((a, b) => d[a] - d[b]);
  return { ...res, intermediateAxis: order[1] };
}

export interface THandleSimResult {
  t: number[];
  /** attitude states [q(4), ω_B(3)] */
  x: number[][];
  /** |L| and energy per sample */
  Lnorm: number[];
  energy: number[];
  /** body-frame angular velocity component about the intermediate axis */
  omegaIntermediate: number[];
}

/**
 * Torque-free simulation of a T-handle spinning mostly about its intermediate axis.
 * method: 'rk4' (default) | 'euler'. Quaternion is renormalised after each step.
 */
export function simulateTHandle(opts: {
  params?: THandleParams;
  spin?: number;
  perturbation?: number;
  duration?: number;
  dt?: number;
  method?: "rk4" | "euler";
  record?: number;
} = {}): THandleSimResult {
  const { I, intermediateAxis } = tHandleInertia(opts.params ?? DEFAULT_T_HANDLE);
  const spin = opts.spin ?? 10;
  const eps = opts.perturbation ?? 0.01;
  const T = opts.duration ?? 10;
  const dt = opts.dt ?? 1e-3;
  const rec = opts.record ?? 10;
  const w0 = [eps, eps, eps];
  w0[intermediateAxis] = spin;
  let x: V = [1, 0, 0, 0, w0[0], w0[1], w0[2]];
  const out: THandleSimResult = { t: [], x: [], Lnorm: [], energy: [], omegaIntermediate: [] };
  const f = (s: V) => rigidBodyAttitudeDerivative(I, s);
  const push = (t: number) => {
    out.t.push(t);
    out.x.push(x.slice());
    const L = angularMomentumWorld(I, x);
    out.Lnorm.push(Math.hypot(L[0], L[1], L[2]));
    out.energy.push(rotationalEnergy(I, [x[4], x[5], x[6]]));
    out.omegaIntermediate.push(x[4 + intermediateAxis]);
  };
  const steps = Math.round(T / dt);
  push(0);
  for (let k = 1; k <= steps; k++) {
    if (opts.method === "euler") {
      const d = f(x);
      x = x.map((v, i) => v + dt * d[i]);
    } else {
      const k1 = f(x);
      const k2 = f(x.map((v, i) => v + 0.5 * dt * k1[i]));
      const k3 = f(x.map((v, i) => v + 0.5 * dt * k2[i]));
      const k4 = f(x.map((v, i) => v + dt * k3[i]));
      x = x.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }
    qNormalize(x, 0);
    if (k % rec === 0) push(k * dt);
  }
  return out;
}

/** Skew matrix [a]× of a 3-vector (exported under a dyn-specific name). */
export function dynSkew(a: ArrayLike<number>): M {
  return skew3(a);
}
