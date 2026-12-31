/**
 * Arm Lab: robots, state, content-param mapping and pure helpers. Kinematics, Jacobians,
 * ellipsoids and IK all come from @robot-dojo/rd-core (kin); nothing here re-derives them.
 */
import {
  type Chain,
  type Mat,
  type PriorityTask,
  type Vec3,
  conditionNumber,
  det,
  fk,
  frameJacobian,
  geometricJacobian,
  identity,
  manipulability,
  orientationErrorRotvec,
  panda,
  planar2R,
  planar2RJacobian,
  planar3R,
  rotationOf,
  rotmatToEulerZYX,
  rowsOf,
  singularValues,
  translationOf,
  ur5,
  vscale,
  vsub,
} from "@robot-dojo/rd-core/src/kin";
import type { LabMode } from "@/shared/lab";
import { DEG } from "@/shared/lab/latex";

export type RobotId = "2R" | "3R" | "ur5" | "7dof";
export const ROBOTS: { value: RobotId; label: string }[] = [
  { value: "2R", label: "2R planar" },
  { value: "3R", label: "3R planar" },
  { value: "ur5", label: "UR5-like (6-DoF)" },
  { value: "7dof", label: "Panda-like (7-DoF)" },
];
const ROBOT_ALIASES: Record<string, RobotId> = {
  "2r": "2R",
  planar2r: "2R",
  "planar-2r": "2R",
  "3r": "3R",
  planar3r: "3R",
  "planar-3r": "3R",
  ur5: "ur5",
  "ur5-like": "ur5",
  ur5like: "ur5",
  "6dof": "ur5",
  "6-dof": "ur5",
  "7dof": "7dof",
  "7-dof": "7dof",
  panda: "7dof",
  "panda-like": "7dof",
};
export function normalizeRobot(r: unknown): RobotId | null {
  if (typeof r !== "string") return null;
  return ROBOT_ALIASES[r.toLowerCase()] ?? null;
}
export const isPlanar = (r: RobotId) => r === "2R" || r === "3R";

export type ArmMode = "fk" | "jacobian" | "manipulability" | "ik-dls" | "redundancy" | "trajectory" | "hero";
export const ARM_MODES: LabMode[] = [
  { id: "fk", label: "Forward kinematics" },
  { id: "jacobian", label: "Jacobian & velocity" },
  { id: "manipulability", label: "Ellipsoids & manipulability" },
  { id: "ik-dls", label: "Singularity: pinv vs DLS" },
  { id: "redundancy", label: "Redundancy & task priority" },
  { id: "trajectory", label: "Trajectory tracking" },
];
const MODE_ALIASES: Record<string, ArmMode> = {
  "forward-kinematics": "fk",
  workspace: "fk",
  velocity: "jacobian",
  "differential-kinematics": "jacobian",
  ellipsoid: "manipulability",
  ellipsoids: "manipulability",
  singularities: "manipulability",
  "inverse-differential": "ik-dls",
  dls: "ik-dls",
  pinv: "ik-dls",
  ik: "redundancy",
  "task-priority": "redundancy",
  "trajectory-tracking": "trajectory",
  "kinematic-control": "trajectory",
  hero: "hero",
};
export function normalizeArmMode(m: unknown): ArmMode {
  if (typeof m !== "string") return "fk";
  if (ARM_MODES.some((x) => x.id === m) || m === "hero") return m as ArmMode;
  return MODE_ALIASES[m] ?? "fk";
}

/** Robots offered in a mode, restricted by content params.robots when given. */
export function robotsFor(mode: ArmMode, paramRobots: unknown): RobotId[] {
  const byMode: Record<ArmMode, RobotId[]> = {
    fk: ["2R", "3R", "ur5", "7dof"],
    jacobian: ["2R", "3R", "ur5", "7dof"],
    manipulability: ["2R", "3R", "ur5", "7dof"],
    "ik-dls": ["2R", "3R"],
    redundancy: ["7dof", "3R"],
    trajectory: ["2R", "3R", "ur5", "7dof"],
    hero: ["ur5"],
  };
  const want = Array.isArray(paramRobots) ? paramRobots.map(normalizeRobot).filter((r): r is RobotId => !!r) : [];
  const ok = byMode[mode].filter((r) => !want.length || want.includes(r));
  return ok.length ? ok : byMode[mode];
}

export function defaultRobot(mode: ArmMode): RobotId {
  return mode === "redundancy" ? "7dof" : mode === "hero" ? "ur5" : "2R";
}

/** 2R home pose (rad). The rd-core preset pose is graded T1.4 data, so the lab uses its own. */
const HOME_2R = [0.4, 1.3];

export function makeChain(robot: RobotId, l2: number[], l3: number[]): Chain {
  switch (robot) {
    case "2R":
      return { ...planar2R(l2[0], l2[1]), home: HOME_2R.slice() };
    case "3R":
      return planar3R(l3);
    case "ur5":
      return ur5();
    case "7dof":
      return panda();
  }
}

export const homeOf = (c: Chain) => (c.home ?? c.joints.map(() => 0)).slice();

/** Characteristic size (m) for camera, arrow and marker scaling. */
export function reachOf(robot: RobotId, l2: number[], l3: number[]): number {
  if (robot === "2R") return l2[0] + l2[1];
  if (robot === "3R") return l3[0] + l3[1] + l3[2];
  return robot === "ur5" ? 0.95 : 1.1;
}

/** Index of the "elbow" link frame (fk().frames[k]) for elbow tasks. */
export function elbowIndex(robot: RobotId): number {
  return robot === "7dof" ? 4 : robot === "ur5" ? 2 : 1;
}

/** Task Jacobian used for metrics: planar → rows (vx, vy); spatial → J_P (3 rows). */
export function taskJacobian(robot: RobotId, J: Mat): Mat {
  return isPlanar(robot) ? rowsOf(J, 0, 2) : rowsOf(J, 0, 3);
}

/** Square Jacobian for det J: 2R J_P(2×2), 3R [vx, vy, ωz](3×3), UR5 6×6, 7-DoF none (NaN). */
export function squareJacobian(robot: RobotId, J: Mat): Mat | null {
  if (robot === "2R") return rowsOf(J, 0, 2);
  if (robot === "3R") return [J[0], J[1], J[5]];
  if (robot === "ur5") return J;
  return null;
}

/** Rows shown in "show the math" for planar robots: (vx, vy, ωz). */
export function displayJacobian(robot: RobotId, J: Mat): Mat {
  return isPlanar(robot) ? [J[0], J[1], J[5]] : J;
}

export interface ArmMetrics {
  J: Mat;
  Jt: Mat;
  w: number;
  sigma: number[];
  sigmaMin: number;
  cond: number;
  detJ: number;
}

export function armMetrics(robot: RobotId, chain: Chain, q: number[]): ArmMetrics {
  const J = geometricJacobian(chain, q);
  const Jt = taskJacobian(robot, J);
  const sigma = singularValues(Jt);
  const sq = squareJacobian(robot, J);
  return { J, Jt, w: manipulability(Jt), sigma, sigmaMin: sigma[sigma.length - 1], cond: conditionNumber(Jt), detJ: sq ? det(sq) : NaN };
}

/** End-effector pose summary: position (m) and ZYX angles (deg); planar φ = yaw. */
export function eePose(chain: Chain, q: number[]) {
  const f = fk(chain, q);
  const p = translationOf(f.ee);
  const zyx = rotmatToEulerZYX(rotationOf(f.ee)).map((v) => v * DEG);
  return { f, p, zyx };
}

/**
 * Manipulability map over two joints (deg grid, row-major, iy = 0 at the bottom). 2R: (q1, q2) with
 * rd-core's closed-form planar Jacobian; 3R: (q2, q3) at q1 = 0.
 */
export function manipulabilityMap(robot: RobotId, chain: Chain, l2: number[], n = 72): { values: Float64Array; xLabel: string; yLabel: string; ix: number; iy: number } {
  const values = new Float64Array(n * n);
  for (let iy = 0; iy < n; iy++)
    for (let ix = 0; ix < n; ix++) {
      const a = (-180 + (360 * (ix + 0.5)) / n) / DEG;
      const b = (-180 + (360 * (iy + 0.5)) / n) / DEG;
      values[iy * n + ix] = robot === "2R" ? manipulability(planar2RJacobian([a, b], l2[0], l2[1])) : manipulability(rowsOf(geometricJacobian(chain, [0, a, b]), 0, 2));
    }
  return robot === "2R" ? { values, xLabel: "q1 (deg)", yLabel: "q2 (deg)", ix: 0, iy: 1 } : { values, xLabel: "q2 (deg)", yLabel: "q3 (deg)", ix: 1, iy: 2 };
}

/** Points of a 2D ellipse (centre c, semi-axes radii along unit directions) in the x–y plane. */
export function ellipsePoints(c: Vec3, dirs: number[][], radii: number[], n = 72, maxR = 5): Vec3[] {
  const r0 = Math.min(maxR, radii[0]);
  const r1 = Math.min(maxR, radii[1] ?? 0);
  const out: Vec3[] = [];
  for (let i = 0; i <= n; i++) {
    const th = (2 * Math.PI * i) / n;
    const a = r0 * Math.cos(th);
    const b = r1 * Math.sin(th);
    out.push([c[0] + a * dirs[0][0] + b * (dirs[1]?.[0] ?? 0), c[1] + a * dirs[0][1] + b * (dirs[1]?.[1] ?? 0), c[2] ?? 0]);
  }
  return out;
}

/** Smooth back-and-forth s ∈ [0, 1] with period T, and ds/dt. */
export function oscillate(t: number, T: number): { s: number; ds: number } {
  const w = (2 * Math.PI) / T;
  return { s: 0.5 - 0.5 * Math.cos(w * t), ds: 0.5 * w * Math.sin(w * t) };
}

/** Point on the IK line (x0, y0) → (x1, y1) at s and its derivative per unit s. */
export function linePoint(line: number[], s: number): { p: Vec3; d: Vec3 } {
  return { p: [line[0] + s * (line[2] - line[0]), line[1] + s * (line[3] - line[1]), 0], d: [line[2] - line[0], line[3] - line[1], 0] };
}

/** Closest s ∈ [0, 1] on the line to point p (x–y). */
export function projectOnLine(line: number[], p: ArrayLike<number>): number {
  const dx = line[2] - line[0];
  const dy = line[3] - line[1];
  const L2 = dx * dx + dy * dy || 1;
  return Math.min(1, Math.max(0, ((p[0] - line[0]) * dx + (p[1] - line[1]) * dy) / L2));
}

/** Desired position and velocity for trajectory tracking. Planar: x–y plane; spatial: y–z plane through centre. */
export function trajectoryRef(kind: string, center: number[], R: number, w: number, t: number, planar: boolean): { p: Vec3; v: Vec3 } {
  const th = w * t;
  let a: number, b: number, da: number, db: number;
  if (kind === "figure-8") {
    a = R * Math.sin(th);
    b = R * Math.sin(th) * Math.cos(th);
    da = R * w * Math.cos(th);
    db = R * w * Math.cos(2 * th);
  } else {
    a = R * Math.cos(th);
    b = R * Math.sin(th);
    da = -R * w * Math.sin(th);
    db = R * w * Math.cos(th);
  }
  return planar
    ? { p: [center[0] + a, center[1] + b, 0], v: [da, db, 0] }
    : { p: [center[0], center[1] + a, center[2] + b], v: [0, da, db] };
}

export type TaskId = "ee" | "elbow" | "posture";
export const TASK_LABELS: Record<TaskId, string> = { ee: "End-effector pose", elbow: "Elbow height", posture: "Posture (home q)" };

export interface RedundancyTargets {
  position: Vec3;
  /** Desired EE rotation (spatial, when holding orientation). */
  rotation?: number[][];
  elbowHeight: number;
  qHome: number[];
  gain: number;
}

/**
 * Task-priority stack for the redundancy mode (rd-core taskPriority consumes it). EE: position
 * (planar x–y, spatial xyz) plus orientation if given; elbow: one coordinate of the elbow frame
 * (planar y, spatial z); posture: q → q_home.
 */
export function buildTasks(robot: RobotId, chain: Chain, q: number[], order: TaskId[], targets: RedundancyTargets): { tasks: PriorityTask[]; errors: Record<TaskId, number>; Jee: Mat } {
  const planar = isPlanar(robot);
  const f = fk(chain, q);
  const J = geometricJacobian(chain, q, f);
  const pE = translationOf(f.ee);
  const ep = vsub(targets.position, pE);
  let Jee: Mat;
  let xee: number[];
  if (planar) {
    Jee = rowsOf(J, 0, 2);
    xee = vscale(ep.slice(0, 2), targets.gain);
  } else if (targets.rotation) {
    Jee = J;
    xee = [...vscale(ep, targets.gain), ...vscale(orientationErrorRotvec(targets.rotation, rotationOf(f.ee)), targets.gain)];
  } else {
    Jee = rowsOf(J, 0, 3);
    xee = vscale(ep, targets.gain);
  }
  const k = elbowIndex(robot);
  const axis = planar ? 1 : 2;
  const Je = [frameJacobian(chain, q, k)[axis]];
  const elbowNow = translationOf(f.frames[k])[axis];
  const eElbow = targets.elbowHeight - elbowNow;
  const ePost = vsub(targets.qHome, q);
  const all: Record<TaskId, PriorityTask> = {
    ee: { J: Jee, xdot: xee },
    elbow: { J: Je, xdot: [targets.gain * eElbow] },
    posture: { J: identity(q.length), xdot: vscale(ePost, Math.min(targets.gain, 2)) },
  };
  return {
    tasks: order.map((id) => all[id]),
    errors: { ee: Math.hypot(...(planar ? ep.slice(0, 2) : ep)), elbow: Math.abs(eElbow), posture: Math.hypot(...ePost) },
    Jee,
  };
}

export const ARM_DEFAULTS = {
  mode: "fk" as string,
  robot: "2R" as string,
  l2: [1, 1],
  l3: [1, 0.8, 0.5],
  /** Joint angles (rad). */
  q: HOME_2R.slice(),
  /** Joint rates (rad/s). */
  qd: [0.5, 0],
  view: "2d",
  showFrames: true,
  showWorkspace: false,
  showColumns: true,
  showVelocity: true,
  showForce: false,
  showHeatmap: true,
  lambda: 0.1,
  gain: 10,
  period: 8,
  s: 0,
  ikLine: [0.8, 0.3, 2.2, 0.3],
  showPinv: true,
  showDls: true,
  target: [0.5, 0.0, 0.5],
  holdOrientation: true,
  stack: ["ee", "elbow", "posture"],
  stackOn: [true, true, true],
  elbowHeight: 0.6,
  selfMotion: 0,
  animateTarget: false,
  traj: "circle",
  trajCenter: [1.2, 0.4, 0],
  trajR: 0.4,
  trajW: 1,
  feedForward: true,
  seed: 1,
};
export type ArmState = typeof ARM_DEFAULTS;

/** Per-robot defaults applied when the robot changes. */
export function robotDefaults(robot: RobotId, l2: number[], l3: number[]): Partial<ArmState> {
  const chain = makeChain(robot, l2, l3);
  const q = homeOf(chain);
  const f = fk(chain, q);
  const pE = translationOf(f.ee);
  const planar = isPlanar(robot);
  const k = elbowIndex(robot);
  return {
    robot,
    q,
    qd: q.map((_, i) => (i === 0 ? 0.5 : 0)),
    view: planar ? "2d" : "3d",
    target: pE.map((v) => Math.round(v * 1000) / 1000),
    elbowHeight: Math.round(translationOf(f.frames[k])[planar ? 1 : 2] * 1000) / 1000,
    trajCenter: planar ? [robot === "2R" ? 1.1 : 1.3, 0.5, 0] : pE.map((v) => Math.round(v * 1000) / 1000),
    trajR: planar ? 0.4 : robot === "ur5" ? 0.12 : 0.15,
    ikLine: robot === "2R" ? [0.8, 0.3, 2.2, 0.3] : [1.0, 0.3, 2.6, 0.3],
  };
}

/** Content params → partial state (mode/robot aliases; params.robots picks the first allowed robot). */
export function armParamsToState(params: Record<string, unknown>): Record<string, unknown> {
  const mode = params.hero === true ? "hero" : normalizeArmMode(params.mode);
  const allowed = robotsFor(mode, params.robots);
  const asked = normalizeRobot(params.robot);
  const robot = asked && allowed.includes(asked) ? asked : allowed.includes(defaultRobot(mode)) ? defaultRobot(mode) : allowed[0];
  const l2 = Array.isArray(params.l2) ? (params.l2 as number[]) : ARM_DEFAULTS.l2;
  const l3 = Array.isArray(params.l3) ? (params.l3 as number[]) : ARM_DEFAULTS.l3;
  const extra: Record<string, unknown> = {};
  if (params.trajectory === "figure-8") {
    extra.traj = "figure-8";
    if (mode === "redundancy") extra.animateTarget = true;
  }
  if (params.drawWorkspace === "auto") extra.showWorkspace = true;
  return { ...robotDefaults(robot, l2, l3), ...params, ...extra, mode, robot };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Sanitise: valid mode/robot, joint vectors of the right length, sane ranges. */
export function validateArmState(s: ArmState): ArmState {
  const mode = normalizeArmMode(s.mode);
  const robot = normalizeRobot(s.robot) ?? defaultRobot(mode);
  const l2 = s.l2.length === 2 ? s.l2.map((v) => clamp(v, 0.1, 2)) : ARM_DEFAULTS.l2;
  const l3 = s.l3.length === 3 ? s.l3.map((v) => clamp(v, 0.1, 2)) : ARM_DEFAULTS.l3;
  const n = robot === "2R" ? 2 : robot === "3R" ? 3 : robot === "ur5" ? 6 : 7;
  const fresh = robotDefaults(robot, l2, l3);
  const stack = s.stack.filter((x): x is TaskId => x === "ee" || x === "elbow" || x === "posture");
  return {
    ...s,
    mode,
    robot,
    l2,
    l3,
    q: s.q.length === n ? s.q : (fresh.q as number[]),
    qd: s.qd.length === n ? s.qd : (fresh.qd as number[]),
    view: isPlanar(robot) && s.view === "2d" ? "2d" : "3d",
    lambda: clamp(s.lambda, 0, 1),
    gain: clamp(s.gain, 0, 100),
    period: clamp(s.period, 1, 60),
    s: clamp(s.s, 0, 1),
    ikLine: s.ikLine.length === 4 ? s.ikLine : (fresh.ikLine as number[]),
    target: s.target.length === 3 ? s.target : (fresh.target as number[]),
    stack: stack.length === 3 && new Set(stack).size === 3 ? stack : ["ee", "elbow", "posture"],
    stackOn: s.stackOn.length === 3 ? s.stackOn : [true, true, true],
    trajCenter: s.trajCenter.length === 3 ? s.trajCenter : (fresh.trajCenter as number[]),
    trajR: clamp(s.trajR, 0.01, 2),
    trajW: clamp(s.trajW, 0.05, 6),
    traj: s.traj === "figure-8" ? "figure-8" : "circle",
    seed: Math.max(0, Math.floor(s.seed)),
  };
}
