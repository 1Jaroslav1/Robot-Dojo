/**
 * Serial-chain models and forward kinematics.
 *
 * Every joint, whatever table it came from, is stored as
 *   T_{i−1,i}(q_i) = pre_i · Motion(axis_i, q_i) · post_i
 * where Motion is a rotation about (revolute) or translation along (prismatic) the unit
 * `axis_i` expressed in the joint frame F_i = T_{0,i−1}·pre_i.
 *
 *  - classic DH (P5):   pre = I,             axis = z, post = Rz(θ)·Tz(d)·Tx(a)·Rx(α)
 *  - modified DH:       pre = Rx(α_{i−1})·Tx(a_{i−1}), axis = z, post = Rz(θ)·Tz(d)
 *  - URDF-lite:         pre = origin(xyz, rpy), axis = given axis, post = I
 */
import { type Mat4, type Vec3, identity, mat4Mul, normalize } from "./linalg";
import { angleAxisToRotmat, rotZ } from "./rotations";
import { dhTransform, makeT, originToT, transl, translationOf } from "./transforms";

export type JointType = "revolute" | "prismatic";
export type ChainFormat = "dh" | "mdh" | "urdf";

export interface JointLimit {
  lower: number;
  upper: number;
  /** Max |q̇| (rad/s or m/s). */
  velocity?: number;
}

/** Classic DH row: link transform Rz(θ + q)·Tz(d)·Tx(a)·Rx(α) (q adds to d for prismatic). */
export interface DHRow {
  a: number;
  alpha: number;
  d: number;
  /** Constant joint offset (θ for revolute). Default 0. */
  theta?: number;
  type?: JointType;
  name?: string;
  limit?: JointLimit;
}

/** Modified (Craig) DH row: Rx(α_{i−1})·Tx(a_{i−1})·Rz(θ + q)·Tz(d). `a`, `alpha` are a_{i−1}, α_{i−1}. */
export interface MDHRow {
  a: number;
  alpha: number;
  d: number;
  theta?: number;
  type?: JointType;
  name?: string;
  limit?: JointLimit;
}

/** URDF-lite joint: origin (xyz, rpy) relative to the previous joint frame, then motion about `axis`. */
export interface URDFJointRow {
  name?: string;
  type?: JointType;
  xyz?: Vec3;
  rpy?: Vec3;
  axis?: Vec3;
  limit?: JointLimit;
}

export interface KinematicJoint {
  name: string;
  type: JointType;
  pre: Mat4;
  axis: Vec3;
  post: Mat4;
  limit?: JointLimit;
}

export interface Chain {
  name: string;
  format: ChainFormat;
  joints: KinematicJoint[];
  /** T_world,base. */
  base: Mat4;
  /** T_lastLink,EE. */
  tool: Mat4;
  /** Original table, for "show the math" panels. */
  source: DHRow[] | MDHRow[] | URDFJointRow[];
  /** A comfortable default configuration (if the preset defines one). */
  home?: number[];
}

export interface ChainOptions {
  base?: Mat4;
  tool?: Mat4;
  home?: number[];
}

export interface FKResult {
  /** frames[0] = base, frames[i] = T_0i (link frame after joint i), length n + 1. */
  frames: Mat4[];
  /** jointFrames[i] = F_i, the frame whose `axis` joint i moves about/along, length n. */
  jointFrames: Mat4[];
  /** End-effector pose T_0E = frames[n]·tool. */
  ee: Mat4;
}

export function dof(chain: Chain): number {
  return chain.joints.length;
}

export function chainFromDH(name: string, rows: DHRow[], opts: ChainOptions = {}): Chain {
  const joints = rows.map((r, i) => ({
    name: r.name ?? `q${i + 1}`,
    type: r.type ?? "revolute",
    pre: identity(4),
    axis: [0, 0, 1],
    post: dhTransform(r.a, r.alpha, r.d, r.theta ?? 0),
    limit: r.limit,
  }));
  return { name, format: "dh", joints, base: opts.base ?? identity(4), tool: opts.tool ?? identity(4), source: rows, home: opts.home };
}

export function chainFromModifiedDH(name: string, rows: MDHRow[], opts: ChainOptions = {}): Chain {
  const joints = rows.map((r, i) => {
    const ca = Math.cos(r.alpha);
    const sa = Math.sin(r.alpha);
    return {
      name: r.name ?? `q${i + 1}`,
      type: r.type ?? ("revolute" as JointType),
      pre: [
        [1, 0, 0, r.a],
        [0, ca, -sa, 0],
        [0, sa, ca, 0],
        [0, 0, 0, 1],
      ],
      axis: [0, 0, 1],
      post: makeT(rotZ(r.theta ?? 0), [0, 0, r.d]),
      limit: r.limit,
    };
  });
  return { name, format: "mdh", joints, base: opts.base ?? identity(4), tool: opts.tool ?? identity(4), source: rows, home: opts.home };
}

export function chainFromURDF(name: string, rows: URDFJointRow[], opts: ChainOptions = {}): Chain {
  const joints = rows.map((r, i) => ({
    name: r.name ?? `q${i + 1}`,
    type: r.type ?? ("revolute" as JointType),
    pre: originToT(r.xyz, r.rpy),
    axis: normalize(r.axis ?? [0, 0, 1]),
    post: identity(4),
    limit: r.limit,
  }));
  return { name, format: "urdf", joints, base: opts.base ?? identity(4), tool: opts.tool ?? identity(4), source: rows, home: opts.home };
}

/** Motion(axis, q): rotation about or translation along the joint axis. */
export function jointMotion(joint: KinematicJoint, q: number): Mat4 {
  const a = joint.axis;
  if (joint.type === "prismatic") return transl(a[0] * q, a[1] * q, a[2] * q);
  if (a[0] === 0 && a[1] === 0 && a[2] === 1) return makeT(rotZ(q));
  return makeT(angleAxisToRotmat(q, a));
}

function checkQ(chain: Chain, q: number[]): void {
  if (q.length !== chain.joints.length)
    throw new RangeError(`${chain.name}: expected ${chain.joints.length} joint values, got ${q.length}`);
}

/** Forward kinematics: all link frames, joint frames and the end-effector pose. */
export function fk(chain: Chain, q: number[]): FKResult {
  checkQ(chain, q);
  let T = chain.base;
  const frames: Mat4[] = [T];
  const jointFrames: Mat4[] = [];
  for (let i = 0; i < chain.joints.length; i++) {
    const j = chain.joints[i];
    const F = mat4Mul(T, j.pre);
    jointFrames.push(F);
    T = mat4Mul(mat4Mul(F, jointMotion(j, q[i])), j.post);
    frames.push(T);
  }
  return { frames, jointFrames, ee: mat4Mul(T, chain.tool) };
}

/** End-effector pose T_0E. */
export function fkPose(chain: Chain, q: number[]): Mat4 {
  return fk(chain, q).ee;
}

/** End-effector position. */
export function eePosition(chain: Chain, q: number[]): Vec3 {
  return translationOf(fk(chain, q).ee);
}

// ---------------------------------------------------------------- joint limits

/** Joint limits; joints without limits get [−∞, ∞]. */
export function jointLimits(chain: Chain): JointLimit[] {
  return chain.joints.map((j) => j.limit ?? { lower: -Infinity, upper: Infinity });
}

export function withinLimits(chain: Chain, q: number[], tol = 0): boolean {
  return jointLimits(chain).every((l, i) => q[i] >= l.lower - tol && q[i] <= l.upper + tol);
}

export function clampToLimits(chain: Chain, q: number[]): number[] {
  return jointLimits(chain).map((l, i) => Math.min(l.upper, Math.max(l.lower, q[i])));
}

// ---------------------------------------------------------------- planar closed forms (x–y plane, P7)

/** 2R planar FK: [x, y]. */
export function planar2RFK(q: number[], l1 = 1, l2 = 1): number[] {
  return [l1 * Math.cos(q[0]) + l2 * Math.cos(q[0] + q[1]), l1 * Math.sin(q[0]) + l2 * Math.sin(q[0] + q[1])];
}

/** 2R planar position Jacobian (2×2); det = l1·l2·sin q2. */
export function planar2RJacobian(q: number[], l1 = 1, l2 = 1): number[][] {
  const s1 = Math.sin(q[0]);
  const c1 = Math.cos(q[0]);
  const s12 = Math.sin(q[0] + q[1]);
  const c12 = Math.cos(q[0] + q[1]);
  return [
    [-l1 * s1 - l2 * s12, -l2 * s12],
    [l1 * c1 + l2 * c12, l2 * c12],
  ];
}

/** 3R planar FK: [x, y, φ] with φ = q1 + q2 + q3. */
export function planar3RFK(q: number[], l: number[] = [1, 0.8, 0.5]): number[] {
  let x = 0;
  let y = 0;
  let phi = 0;
  for (let i = 0; i < 3; i++) {
    phi += q[i];
    x += l[i] * Math.cos(phi);
    y += l[i] * Math.sin(phi);
  }
  return [x, y, phi];
}

// ---------------------------------------------------------------- presets

const PI = Math.PI;

/** Planar 2R arm in the x–y plane (classic DH, α = 0). Defaults l1 = l2 = 1. */
export function planar2R(l1 = 1, l2 = 1): Chain {
  const lim = { lower: -PI, upper: PI, velocity: 2 };
  return chainFromDH(
    "planar-2R",
    [
      { a: l1, alpha: 0, d: 0, limit: lim },
      { a: l2, alpha: 0, d: 0, limit: lim },
    ],
    { home: [0, PI / 2] },
  );
}

/** Planar 3R arm in the x–y plane. Defaults l = (1, 0.8, 0.5). */
export function planar3R(l: number[] = [1, 0.8, 0.5]): Chain {
  const lim = { lower: -PI, upper: PI, velocity: 2 };
  return chainFromDH(
    "planar-3R",
    l.map((a) => ({ a, alpha: 0, d: 0, limit: lim })),
    { home: [0, PI / 4, PI / 4] },
  );
}

/** UR5 parameters, official Universal Robots classic DH table (metres, radians). */
export const UR5_DH: DHRow[] = (() => {
  const a = [0, -0.425, -0.39225, 0, 0, 0];
  const d = [0.089159, 0, 0, 0.10915, 0.09465, 0.0823];
  const alpha = [PI / 2, 0, 0, PI / 2, -PI / 2, 0];
  const vel = [PI, PI, PI, PI, PI, PI];
  return a.map((ai, i) => ({
    a: ai,
    alpha: alpha[i],
    d: d[i],
    theta: 0,
    name: ["shoulder_pan", "shoulder_lift", "elbow", "wrist_1", "wrist_2", "wrist_3"][i],
    limit: { lower: -2 * PI, upper: 2 * PI, velocity: vel[i] },
  }));
})();

/** UR5-like 6-DoF arm (classic DH, official UR5 values). */
export function ur5(): Chain {
  return chainFromDH("UR5", UR5_DH, { home: [0, -PI / 2, PI / 2, -PI / 2, -PI / 2, 0] });
}

/**
 * Franka Panda parameters in modified (Craig) DH, as published by Franka Emika
 * (a, α are a_{i−1}, α_{i−1}). The flange (d = 0.107) is the tool transform.
 */
export const PANDA_MDH: MDHRow[] = (() => {
  const a = [0, 0, 0, 0.0825, -0.0825, 0, 0.088];
  const d = [0.333, 0, 0.316, 0, 0.384, 0, 0];
  const alpha = [0, -PI / 2, PI / 2, PI / 2, -PI / 2, PI / 2, PI / 2];
  const lower = [-2.8973, -1.7628, -2.8973, -3.0718, -2.8973, -0.0175, -2.8973];
  const upper = [2.8973, 1.7628, 2.8973, -0.0698, 2.8973, 3.7525, 2.8973];
  const vel = [2.175, 2.175, 2.175, 2.175, 2.61, 2.61, 2.61];
  return a.map((ai, i) => ({
    a: ai,
    alpha: alpha[i],
    d: d[i],
    theta: 0,
    name: `panda_joint${i + 1}`,
    limit: { lower: lower[i], upper: upper[i], velocity: vel[i] },
  }));
})();

/** Panda-like 7-DoF redundant arm (modified DH, Franka values; tool = flange at d = 0.107). */
export function panda(): Chain {
  return chainFromModifiedDH("Panda", PANDA_MDH, {
    tool: transl(0, 0, 0.107),
    home: [0, -PI / 4, 0, (-3 * PI) / 4, 0, PI / 2, PI / 4],
  });
}

export type RobotPresetName = "planar2R" | "planar3R" | "ur5" | "panda";

export function robotPreset(name: RobotPresetName): Chain {
  switch (name) {
    case "planar2R":
      return planar2R();
    case "planar3R":
      return planar3R();
    case "ur5":
      return ur5();
    case "panda":
      return panda();
  }
}
