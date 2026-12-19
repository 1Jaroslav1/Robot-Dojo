/**
 * Inverse kinematics: analytic 2R, iterative (DLS / Levenberg–Marquardt) IK,
 * redundancy resolution, task priority and a kinematic trajectory controller.
 * Orientation errors are world-frame rotation vectors (consistent with J_R, P6).
 */
import {
  type Mat,
  type Mat3,
  type Mat4,
  type Vec,
  type Vec3,
  dls,
  identity,
  matmul,
  matSub,
  matVec,
  norm,
  pinv,
  rowsOf,
  transpose,
  vadd,
  vscale,
  vsub,
  zerosVec,
} from "./linalg";
import { type Chain, clampToLimits, fk, jointLimits } from "./chain";
import { mulberry32, randomConfiguration } from "./workspace";
import { geometricJacobian, smallestSingularValue } from "./jacobian";
import { type Quat, logSO3, quatConj, quatMul } from "./rotations";
import { rotationOf, translationOf } from "./transforms";

// ---------------------------------------------------------------- analytic 2R

export interface TwoRSolutions {
  /** q2 ≤ 0: elbow on the counter-clockwise side of the base→target line (above it for targets on +x). */
  elbowUp: number[];
  /** q2 ≥ 0. */
  elbowDown: number[];
}

/** Both analytic IK solutions of a planar 2R arm, or null if (x, y) is unreachable. */
export function ik2R(x: number, y: number, l1 = 1, l2 = 1): TwoRSolutions | null {
  const c2 = (x * x + y * y - l1 * l1 - l2 * l2) / (2 * l1 * l2);
  if (c2 > 1 + 1e-12 || c2 < -1 - 1e-12) return null;
  const q2 = Math.acos(Math.min(1, Math.max(-1, c2)));
  const sol = (q2s: number) => [Math.atan2(y, x) - Math.atan2(l2 * Math.sin(q2s), l1 + l2 * Math.cos(q2s)), q2s];
  return { elbowUp: sol(-q2), elbowDown: sol(q2) };
}

// ---------------------------------------------------------------- errors

/** Orientation error as world-frame rotation vector: log(C_d·Cᵀ). */
export function orientationErrorRotvec(Cd: Mat3, C: Mat3): Vec3 {
  return logSO3(matmul(Cd, transpose(C)));
}

/**
 * Quaternion orientation error 2·vec(q_d ⊗ q*) (shortest way, w ≥ 0); equals the
 * rotation-vector error to first order: η ε_d − η_d ε − ε_d × ε (times 2).
 */
export function orientationErrorQuat(qd: Quat, q: Quat): Vec3 {
  const e = quatMul(qd, quatConj(q));
  const s = e[0] < 0 ? -2 : 2;
  return [s * e[1], s * e[2], s * e[3]];
}

/** 6-vector pose error [p_d − p; log(C_d Cᵀ)]. */
export function poseError(Td: Mat4, T: Mat4): Vec {
  return [...vsub(translationOf(Td), translationOf(T)), ...orientationErrorRotvec(rotationOf(Td), rotationOf(T))];
}

// ---------------------------------------------------------------- steps

/** q̇ = J⁺ ẋ. */
export function pinvStep(J: Mat, xdot: Vec): Vec {
  return matVec(pinv(J), xdot);
}

/** q̇ = Jᵀ(JJᵀ + λ²I)⁻¹ ẋ. */
export function dlsStep(J: Mat, xdot: Vec, lambda: number): Vec {
  return matVec(dls(J, lambda), xdot);
}

/**
 * Adaptive damping (Maciejewski–Klein / Chiaverini): λ² = (1 − (σ_min/ε)²)·λ_max² inside the
 * singular region σ_min < ε, otherwise 0. Returns λ.
 */
export function adaptiveDamping(sigmaMin: number, lambdaMax = 0.1, epsilon = 0.05): number {
  if (sigmaMin >= epsilon) return 0;
  const r = sigmaMin / epsilon;
  return lambdaMax * Math.sqrt(1 - r * r);
}

/** Adaptive λ computed from J directly. */
export function adaptiveDampingFor(J: Mat, lambdaMax = 0.1, epsilon = 0.05): number {
  return adaptiveDamping(smallestSingularValue(J), lambdaMax, epsilon);
}

/** q̇ = J⁺ẋ + (I − J⁺J)q̇₀; with λ > 0 the damped inverse replaces J⁺ in both terms. */
export function nullSpaceStep(J: Mat, xdot: Vec, q0dot: Vec, lambda = 0): Vec {
  const Jinv = lambda > 0 ? dls(J, lambda) : pinv(J);
  const N = matSub(identity(J[0].length), matmul(Jinv, J));
  return vadd(matVec(Jinv, xdot), matVec(N, q0dot));
}

/**
 * Gradient of the joint-limit cost H(q) = (1/2n) Σ ((q_i − q̄_i)/(q_max,i − q_min,i))²
 * (q̄ = range middle). Unlimited joints contribute 0.
 */
export function jointLimitCostGradient(chain: Chain, q: number[]): Vec {
  const lims = jointLimits(chain);
  const n = q.length;
  return lims.map((l, i) => {
    if (!Number.isFinite(l.lower) || !Number.isFinite(l.upper)) return 0;
    const range = l.upper - l.lower;
    return (q[i] - (l.upper + l.lower) / 2) / (n * range * range);
  });
}

/** q̇₀ = −k ∇H(q): pushes joints toward the middle of their range (feed into nullSpaceStep). */
export function jointLimitAvoidanceVelocity(chain: Chain, q: number[], k = 1): Vec {
  return vscale(jointLimitCostGradient(chain, q), -k);
}

export interface PriorityTask {
  J: Mat;
  xdot: Vec;
}

export interface TaskPriorityResult {
  qdot: Vec;
  /** Null-space projector remaining after all tasks. */
  nullProjector: Mat;
}

/**
 * Siciliano–Slotine recursive task priority:
 *   q̇_1 = J_1⁺ẋ_1, P_1 = I − J_1⁺J_1
 *   q̇_k = q̇_{k−1} + (J_k P_{k−1})⁺ (ẋ_k − J_k q̇_{k−1}),  P_k = P_{k−1} − (J_k P_{k−1})⁺ J_k P_{k−1}
 * A lower task never changes the velocity of a higher task. λ > 0 damps each task inverse
 * (as P_{k−1}·DLS(J_k P_{k−1})); the projectors are always computed undamped.
 */
export function taskPriority(tasks: PriorityTask[], lambda = 0): TaskPriorityResult {
  if (!tasks.length) throw new RangeError("taskPriority: no tasks");
  const n = tasks[0].J[0].length;
  let qdot = zerosVec(n);
  let P = identity(n);
  for (const t of tasks) {
    const JP = matmul(t.J, P);
    // Projectors always use the (truncated) pseudo-inverse so they stay exact; with damping the
    // correction is re-projected by P so a lower task can never leak into a higher one.
    const JPpinv = pinv(JP, 1e-10);
    const JPinv = lambda > 0 ? matmul(P, dls(JP, lambda)) : JPpinv;
    qdot = vadd(qdot, matVec(JPinv, vsub(t.xdot, matVec(t.J, qdot))));
    P = matSub(P, matmul(JPpinv, JP));
  }
  return { qdot, nullProjector: P };
}

/**
 * Uniformly scale q̇ so every |q̇_i| ≤ limit_i (keeps the direction, hence the task direction).
 * Returns the scaled q̇ and the factor s ∈ (0, 1].
 */
export function scaleToVelocityLimits(qdot: Vec, limits: Vec): { qdot: Vec; scale: number } {
  let worst = 1;
  for (let i = 0; i < qdot.length; i++) {
    const l = limits[i];
    if (l !== undefined && Number.isFinite(l) && l > 0) worst = Math.max(worst, Math.abs(qdot[i]) / l);
  }
  return { qdot: vscale(qdot, 1 / worst), scale: 1 / worst };
}

// ---------------------------------------------------------------- iterative IK

export interface IKTarget {
  position: Vec3;
  /** Desired C_0E; omit for position-only IK. */
  rotation?: Mat3;
}

export interface IKOptions {
  /** Default: "pose" if the target has a rotation, else "position". */
  mode?: "position" | "pose";
  maxIterations?: number;
  /** Position tolerance (m). Default 1e-6. */
  tolerance?: number;
  /** Orientation tolerance (rad). Default 1e-6. */
  rotationTolerance?: number;
  /** Initial damping λ. Default 1e-2. */
  lambda?: number;
  /** Levenberg–Marquardt style λ adaptation (accept → λ/3, reject → λ·4). Default true. */
  adaptive?: boolean;
  /** Max |Δq|∞ per iteration (rad or m). Default 1. */
  maxStep?: number;
  /** Clamp to joint limits after each step. Default true. */
  clampLimits?: boolean;
  /**
   * Restart from a seeded random configuration when progress stalls (error not reduced by 10 %
   * within `stallIterations` iterations (default 5), e.g. trapped near a singularity). Iterations keep
   * counting across restarts. Default true.
   */
  restarts?: boolean;
  stallIterations?: number;
  /** Seed for restart configurations. Default 1. */
  seed?: number;
}

export interface IKResult {
  q: number[];
  converged: boolean;
  iterations: number;
  /** ‖e‖ of the final error vector. */
  error: number;
  /** Number of random restarts used. */
  restarts: number;
  positionError: number;
  orientationError: number;
}

function ikError(chain: Chain, q: number[], target: IKTarget, pose: boolean): { e: Vec; ep: number; eo: number; J: Mat } {
  const f = fk(chain, q);
  const J6 = geometricJacobian(chain, q, f);
  const ep = vsub(target.position, translationOf(f.ee));
  if (!pose) return { e: ep, ep: norm(ep), eo: 0, J: rowsOf(J6, 0, 3) };
  const eo = orientationErrorRotvec(target.rotation as Mat3, rotationOf(f.ee));
  return { e: [...ep, ...eo], ep: norm(ep), eo: norm(eo), J: J6 };
}

/** Iterative IK with damped Gauss–Newton (Levenberg–Marquardt) steps and stall restarts. */
export function ikSolve(chain: Chain, target: IKTarget | Mat4, q0: number[], opts: IKOptions = {}): IKResult {
  const tgt: IKTarget = Array.isArray((target as Mat4)[0])
    ? { position: translationOf(target as Mat4), rotation: rotationOf(target as Mat4) }
    : (target as IKTarget);
  const pose = (opts.mode ?? (tgt.rotation ? "pose" : "position")) === "pose";
  if (pose && !tgt.rotation) throw new RangeError("ikSolve: pose mode needs target.rotation");
  const maxIt = opts.maxIterations ?? 100;
  const tolP = opts.tolerance ?? 1e-6;
  const tolR = opts.rotationTolerance ?? 1e-6;
  const adaptive = opts.adaptive ?? true;
  const maxStep = opts.maxStep ?? 1;
  const clamp = opts.clampLimits ?? true;
  let lambda = opts.lambda ?? 1e-2;

  const useRestarts = opts.restarts ?? true;
  const stallIts = opts.stallIterations ?? 5;
  const rng = mulberry32(opts.seed ?? 1);
  const lambda0 = lambda;

  let q = clamp ? clampToLimits(chain, q0) : q0.slice();
  let cur = ikError(chain, q, tgt, pose);
  let best = { q, cur };
  let anchor = norm(cur.e);
  let stall = 0;
  let restarts = 0;
  let it = 0;
  const isDone = (c: typeof cur) => c.ep < tolP && c.eo < tolR;
  while (!isDone(cur) && it < maxIt) {
    it++;
    let dq = dlsStep(cur.J, cur.e, lambda);
    const m = Math.max(...dq.map(Math.abs));
    if (m > maxStep) dq = vscale(dq, maxStep / m);
    let qn = vadd(q, dq);
    if (clamp) qn = clampToLimits(chain, qn);
    const next = ikError(chain, qn, tgt, pose);
    if (!adaptive || norm(next.e) < norm(cur.e)) {
      q = qn;
      cur = next;
      if (adaptive) lambda = Math.max(lambda / 3, 1e-9);
      if (norm(cur.e) < norm(best.cur.e)) best = { q, cur };
    } else {
      lambda = Math.min(lambda * 4, 1e3);
    }
    const en = norm(cur.e);
    if (en < 0.9 * anchor) {
      anchor = en;
      stall = 0;
    } else if (useRestarts && ++stall >= stallIts && !isDone(cur)) {
      q = randomConfiguration(chain, rng);
      cur = ikError(chain, q, tgt, pose);
      anchor = norm(cur.e);
      lambda = lambda0;
      stall = 0;
      restarts++;
    }
  }
  if (!isDone(cur) && norm(best.cur.e) < norm(cur.e)) ({ q, cur } = best);
  return {
    q,
    converged: isDone(cur),
    iterations: it,
    error: norm(cur.e),
    positionError: cur.ep,
    orientationError: cur.eo,
    restarts,
  };
}

// ---------------------------------------------------------------- kinematic trajectory control

export interface KinematicReference {
  position: Vec3;
  /** Desired orientation; omit for position-only control. */
  rotation?: Mat3;
  /** Feed-forward linear velocity ẋ_d (default 0). */
  linearVelocity?: Vec3;
  /** Feed-forward angular velocity ω_d, world frame (default 0). */
  angularVelocity?: Vec3;
}

export interface KinematicControlOptions {
  /** Feedback gain K (1/s), scalar or [K_pos, K_rot]. Default 10. */
  gain?: number | [number, number];
  /** Integration step for the returned next q. Default 0.001 s. */
  dt?: number;
  /** DLS damping; 0 = pseudo-inverse. Default 0. */
  lambda?: number;
  /** Per-joint |q̇| limits; default: chain joint limits' `velocity` (if any). */
  velocityLimits?: Vec;
}

export interface KinematicControlResult {
  qdot: Vec;
  /** q + q̇·dt. */
  q: Vec;
  /** Task error before the step ([e_p] or [e_p; e_o]). */
  error: Vec;
  /** Velocity-limit scale factor applied (1 = none). */
  scale: number;
}

/** One step of q̇ = J⁺(ẋ_d + K e), with uniform rescaling to joint-velocity limits. */
export function kinematicControlStep(
  chain: Chain,
  q: number[],
  ref: KinematicReference,
  opts: KinematicControlOptions = {},
): KinematicControlResult {
  const [kp, kr] = Array.isArray(opts.gain) ? opts.gain : [opts.gain ?? 10, opts.gain ?? 10];
  const dt = opts.dt ?? 1e-3;
  const f = fk(chain, q);
  const J6 = geometricJacobian(chain, q, f);
  const ep = vsub(ref.position, translationOf(f.ee));
  const vd = ref.linearVelocity ?? [0, 0, 0];
  let J: Mat;
  let error: Vec;
  let xdot: Vec;
  if (ref.rotation) {
    const eo = orientationErrorRotvec(ref.rotation, rotationOf(f.ee));
    const wd = ref.angularVelocity ?? [0, 0, 0];
    J = J6;
    error = [...ep, ...eo];
    xdot = [...vadd(vd, vscale(ep, kp)), ...vadd(wd, vscale(eo, kr))];
  } else {
    J = rowsOf(J6, 0, 3);
    error = ep;
    xdot = vadd(vd, vscale(ep, kp));
  }
  const raw = (opts.lambda ?? 0) > 0 ? dlsStep(J, xdot, opts.lambda as number) : pinvStep(J, xdot);
  const limits = opts.velocityLimits ?? jointLimits(chain).map((l) => l.velocity ?? Infinity);
  const { qdot, scale } = scaleToVelocityLimits(raw, limits);
  return { qdot, q: vadd(q, vscale(qdot, dt)), error, scale };
}
