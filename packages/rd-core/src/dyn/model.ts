// Serial-chain dynamics model and presets (T3.2–T3.5, Module 4).
// Convention (DECISIONS P7/P8): planar arms move in x–y with gravity −y; spatial z-up, gravity −z;
// M(q)q̈ + b(q,q̇) + g(q) = τ + Jᵀ F_ext with F_ext = [force; moment] on the robot at the EE point.

import { inertiaRodCenter } from "./rigidBody";
import { eyeM, rot3Axis, type M } from "./la";

export type DynJointType = "revolute" | "prismatic";

export interface ChainJoint {
  type: DynJointType;
  /** joint axis in the joint frame (unit) */
  axis: number[];
  /** fixed rotation from the parent link frame to the joint frame (before joint motion) */
  originRot: number[][];
  /** fixed position of the joint frame origin in the parent link frame */
  originPos: number[];
  name?: string;
  /** optional joint limits (rad or m) used by the penalty limit model */
  lower?: number;
  upper?: number;
  /** optional viscous (N·m·s/rad) and Coulomb (N·m) friction */
  damping?: number;
  coulomb?: number;
}

export interface ChainLink {
  mass: number;
  /** centre of mass in the link frame */
  com: number[];
  /** 3x3 inertia about the COM, in the link frame */
  inertia: number[][];
  name?: string;
}

export interface ChainModel {
  name: string;
  joints: ChainJoint[];
  links: ChainLink[];
  /** gravity acceleration vector in the world frame */
  gravity: number[];
  /** end-effector point in the last link frame */
  eeOffset: number[];
  /** true for arms moving in the x–y plane (all axes along z) */
  planar: boolean;
  /** base pose in the world frame (default identity) */
  baseRot?: number[][];
  basePos?: number[];
}

export const GRAVITY = 9.81;
const Z = [0, 0, 1];
const zero3 = (): M => [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
];

function rev(originPos: number[], axis = Z, originRot: M = eyeM(3), name?: string): ChainJoint {
  return { type: "revolute", axis, originRot, originPos, name };
}

/** Number of joints (= velocity coordinates) of a chain. */
export function chainDof(model: ChainModel): number {
  return model.joints.length;
}

/**
 * Single pendulum, point mass m at distance l, hanging down at q = 0 (base rotated by −90° about z),
 * planar x–y with gravity −y: m l² q̈ + m g l sin q = τ.
 */
export function singlePendulumModel(p: { m?: number; l?: number } = {}): ChainModel {
  const m = p.m ?? 1;
  const l = p.l ?? 1;
  return {
    name: "single-pendulum",
    joints: [rev([0, 0, 0])],
    links: [{ mass: m, com: [l, 0, 0], inertia: zero3() }],
    gravity: [0, -GRAVITY, 0],
    eeOffset: [l, 0, 0],
    planar: true,
    baseRot: rot3Axis(Z, -Math.PI / 2),
  };
}

/**
 * Planar 2R arm with point masses m1, m2 at the link ends (plan T3.2). q measured from +x, gravity −y.
 * Set `hanging` to rotate the base by −90° so q = 0 hangs down (double pendulum).
 */
export function planar2RModel(p: { m1?: number; m2?: number; l1?: number; l2?: number; hanging?: boolean } = {}): ChainModel {
  const m1 = p.m1 ?? 1;
  const m2 = p.m2 ?? 1;
  const l1 = p.l1 ?? 1;
  const l2 = p.l2 ?? 1;
  return {
    name: p.hanging ? "double-pendulum" : "planar-2r",
    joints: [rev([0, 0, 0]), rev([l1, 0, 0])],
    links: [
      { mass: m1, com: [l1, 0, 0], inertia: zero3() },
      { mass: m2, com: [l2, 0, 0], inertia: zero3() },
    ],
    gravity: [0, -GRAVITY, 0],
    eeOffset: [l2, 0, 0],
    planar: true,
    baseRot: p.hanging ? rot3Axis(Z, -Math.PI / 2) : undefined,
  };
}

/** Double pendulum: planar 2R with point masses, hanging at q = 0. */
export function doublePendulumModel(p: { m1?: number; m2?: number; l1?: number; l2?: number } = {}): ChainModel {
  return planar2RModel({ ...p, hanging: true });
}

/** Planar 3R arm with uniform rod links (COM at mid-link, inertia mL²/12 about z). */
export function planar3RModel(p: { masses?: number[]; lengths?: number[] } = {}): ChainModel {
  const ms = p.masses ?? [1, 1, 0.5];
  const ls = p.lengths ?? [0.5, 0.4, 0.3];
  return {
    name: "planar-3r",
    joints: [rev([0, 0, 0]), rev([ls[0], 0, 0]), rev([ls[1], 0, 0])],
    links: ms.map((m, i) => ({ mass: m, com: [ls[i] / 2, 0, 0], inertia: inertiaRodCenter(m, ls[i], "x") })),
    gravity: [0, -GRAVITY, 0],
    eeOffset: [ls[2], 0, 0],
    planar: true,
  };
}

/**
 * Spatial 3-DoF arm (z up, gravity −z): joint 1 about z at the base, joint 2 (shoulder) about y at
 * height h0, joint 3 (elbow) about y at the end of link 2 (length l2 along link x). Links 2 and 3 are
 * uniform rods along their x axes; link 1 is a short cylinder-like column (rod along z).
 */
export function spatial3DoFModel(p: { h0?: number; l2?: number; l3?: number; m1?: number; m2?: number; m3?: number } = {}): ChainModel {
  const h0 = p.h0 ?? 0.3;
  const l2 = p.l2 ?? 0.4;
  const l3 = p.l3 ?? 0.35;
  const m1 = p.m1 ?? 2;
  const m2 = p.m2 ?? 1.5;
  const m3 = p.m3 ?? 1;
  return {
    name: "spatial-3dof",
    joints: [rev([0, 0, 0], Z), rev([0, 0, h0], [0, 1, 0]), rev([l2, 0, 0], [0, 1, 0])],
    links: [
      { mass: m1, com: [0, 0, h0 / 2], inertia: inertiaRodCenter(m1, h0, "z") },
      { mass: m2, com: [l2 / 2, 0, 0], inertia: inertiaRodCenter(m2, l2, "x") },
      { mass: m3, com: [l3 / 2, 0, 0], inertia: inertiaRodCenter(m3, l3, "x") },
    ],
    gravity: [0, 0, -GRAVITY],
    eeOffset: [l3, 0, 0],
    planar: false,
  };
}

/**
 * Cart-pole in the x–y plane: q1 = cart position along x (prismatic), q2 = pole angle about z,
 * q2 = 0 upright (+y), positive counter-clockwise. Pole = point mass mp at distance l.
 */
export function cartPoleModel(p: { mc?: number; mp?: number; l?: number } = {}): ChainModel {
  const mc = p.mc ?? 1;
  const mp = p.mp ?? 0.1;
  const l = p.l ?? 0.5;
  return {
    name: "cart-pole",
    joints: [
      { type: "prismatic", axis: [1, 0, 0], originRot: eyeM(3), originPos: [0, 0, 0] },
      rev([0, 0, 0], Z, rot3Axis(Z, Math.PI / 2)),
    ],
    links: [
      { mass: mc, com: [0, 0, 0], inertia: zero3() },
      { mass: mp, com: [l, 0, 0], inertia: zero3() },
    ],
    gravity: [0, -GRAVITY, 0],
    eeOffset: [l, 0, 0],
    planar: true,
  };
}

function rotXm(a: number): M {
  return rot3Axis([1, 0, 0], a);
}

/**
 * 7-DoF Panda-like arm. Kinematics: Franka Emika Panda modified (Craig) DH parameters from the
 * Franka documentation (a, d, α per joint; flange d = 0.107). Inertial parameters (mass, COM,
 * inertia about COM in the link frame) are the approximate identified values published by
 * C. Gaz, M. Cognetti, A. Oliva, P. Robuffo Giordano, A. De Luca, "Dynamic Identification of the
 * Franka Emika Panda Robot With Retrieval of Feasible Parameters Using Penalty-Based Optimization",
 * IEEE RA-L 4(4), 2019. Values are for teaching; not certified for a real robot.
 */
export function pandaModel(): ChainModel {
  // [a_{i-1}, d_i, alpha_{i-1}]
  const dh: [number, number, number][] = [
    [0, 0.333, 0],
    [0, 0, -Math.PI / 2],
    [0, 0.316, Math.PI / 2],
    [0.0825, 0, Math.PI / 2],
    [-0.0825, 0.384, -Math.PI / 2],
    [0, 0, Math.PI / 2],
    [0.088, 0, Math.PI / 2],
  ];
  const lower = [-2.8973, -1.7628, -2.8973, -3.0718, -2.8973, -0.0175, -2.8973];
  const upper = [2.8973, 1.7628, 2.8973, -0.0698, 2.8973, 3.7525, 2.8973];
  const inert: { m: number; c: number[]; I: [number, number, number, number, number, number] }[] = [
    // ixx, iyy, izz, ixy, ixz, iyz
    { m: 4.970684, c: [3.875e-3, 2.081e-3, -4.762e-2], I: [7.0337e-1, 7.0661e-1, 9.117e-3, -1.39e-4, 6.772e-3, 1.9169e-2] },
    { m: 0.646926, c: [-3.141e-3, -2.872e-2, 3.495e-3], I: [7.962e-3, 2.811e-2, 2.5995e-2, -3.925e-3, 1.0254e-2, 7.04e-4] },
    { m: 3.228604, c: [2.7518e-2, 3.9252e-2, -6.6502e-2], I: [3.7242e-2, 3.6155e-2, 1.083e-2, -4.761e-3, -1.1396e-2, -1.2805e-2] },
    { m: 3.587895, c: [-5.317e-2, 1.04419e-1, 2.7454e-2], I: [2.5853e-2, 1.9552e-2, 2.8323e-2, 7.796e-3, -1.332e-3, 8.641e-3] },
    { m: 1.225946, c: [-1.1953e-2, 4.1065e-2, -3.8437e-2], I: [3.5549e-2, 2.9474e-2, 8.627e-3, -2.117e-3, -4.037e-3, 2.29e-4] },
    { m: 1.666555, c: [6.0149e-2, -1.4117e-2, -1.0517e-2], I: [1.964e-3, 4.354e-3, 5.433e-3, 1.09e-4, -1.158e-3, 3.41e-4] },
    { m: 7.35522e-1, c: [1.0517e-2, -4.252e-3, 6.1597e-2], I: [1.2516e-2, 1.0027e-2, 4.815e-3, -4.28e-4, -1.196e-3, -7.41e-4] },
  ];
  const joints: ChainJoint[] = dh.map(([a, d, al], i) => ({
    type: "revolute",
    axis: Z,
    originRot: rotXm(al),
    originPos: [a, -Math.sin(al) * d, Math.cos(al) * d],
    name: `panda_joint${i + 1}`,
    lower: lower[i],
    upper: upper[i],
  }));
  const links: ChainLink[] = inert.map((l, i) => ({
    mass: l.m,
    com: l.c,
    inertia: [
      [l.I[0], l.I[3], l.I[4]],
      [l.I[3], l.I[1], l.I[5]],
      [l.I[4], l.I[5], l.I[2]],
    ],
    name: `panda_link${i + 1}`,
  }));
  return { name: "panda", joints, links, gravity: [0, 0, -GRAVITY], eeOffset: [0, 0, 0.107], planar: false };
}

/** Typical "ready" posture of the Panda (rad). */
export const PANDA_READY_Q = [0, -Math.PI / 4, 0, (-3 * Math.PI) / 4, 0, Math.PI / 2, Math.PI / 4];

/** Copy of a model with an extra point payload (kg) at the end-effector point. */
export function withPayload(model: ChainModel, payload: number): ChainModel {
  const n = model.links.length;
  const last = model.links[n - 1];
  const m = last.mass + payload;
  const com = last.com.map((c, k) => (last.mass * c + payload * model.eeOffset[k]) / (m || 1));
  // shift both inertias to the new COM (point payload has no own inertia)
  const I = last.inertia.map((r) => r.slice());
  const d1 = last.com.map((c, k) => c - com[k]);
  const d2 = model.eeOffset.map((c, k) => c - com[k]);
  for (const [mm, d] of [
    [last.mass, d1],
    [payload, d2],
  ] as [number, number[]][]) {
    const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) I[i][j] += mm * ((i === j ? dd : 0) - d[i] * d[j]);
  }
  const links = model.links.slice();
  links[n - 1] = { ...last, mass: m, com, inertia: I };
  return { ...model, links };
}
