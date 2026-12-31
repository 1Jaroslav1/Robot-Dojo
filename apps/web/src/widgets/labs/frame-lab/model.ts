/**
 * Frame Lab: state shape, content-param mapping and pure helpers. All rotation math comes from
 * @robot-dojo/rd-core (kin); this file only wires representations together for the UI.
 */
import {
  type Mat3,
  type Mat4,
  type Quat,
  type Vec3,
  eulerXYZToRotmat,
  eulerZYXToRotmat,
  frameTreeWorldTransforms,
  makeT,
  matVec,
  norm,
  quatFromRotationVector,
  quatToRotmat,
  rotationError,
  rotmatToAngleAxis,
  rotmatToEulerXYZ,
  rotmatToEulerZYX,
  rotmatToQuat,
  rotmatToRotationVector,
  rotY,
  rotZ,
  slerp,
} from "@robot-dojo/rd-core/src/kin";
import type { LabMode } from "@/shared/lab";
import { DEG, RAD } from "@/shared/lab/latex";
import { flat3, rows3 } from "@/shared/lab/three/convert";

export const REP_MODES = ["euler-zyx", "euler-xyz", "angle-axis", "rotation-vector", "quaternion", "rotmat"] as const;
export type RepMode = (typeof REP_MODES)[number];
export type FrameMode = RepMode | "slerp" | "frame-tree" | "angular-velocity";

export const FRAME_MODES: LabMode[] = [
  { id: "euler-zyx", label: "Euler ZYX" },
  { id: "euler-xyz", label: "Euler XYZ" },
  { id: "angle-axis", label: "Angle–axis" },
  { id: "rotation-vector", label: "Rotation vector" },
  { id: "quaternion", label: "Quaternion" },
  { id: "rotmat", label: "Rotation matrix" },
  { id: "slerp", label: "SLERP vs Euler" },
  { id: "frame-tree", label: "Frame tree" },
  { id: "angular-velocity", label: "Angular velocity" },
];

const ALIASES: Record<string, FrameMode> = {
  representations: "euler-zyx",
  euler: "euler-zyx",
  zyx: "euler-zyx",
  xyz: "euler-xyz",
  "axis-angle": "angle-axis",
  rotvec: "rotation-vector",
  "rotation-vector": "rotation-vector",
  quat: "quaternion",
  "rotation-matrix": "rotmat",
  matrix: "rotmat",
  frames: "frame-tree",
  transforms: "frame-tree",
  "homogeneous-transforms": "frame-tree",
  omega: "angular-velocity",
  integration: "angular-velocity",
};

export function normalizeFrameMode(m: unknown): FrameMode {
  if (typeof m !== "string") return "euler-zyx";
  if (FRAME_MODES.some((x) => x.id === m)) return m as FrameMode;
  return ALIASES[m] ?? "euler-zyx";
}

export const isRepMode = (m: string): m is RepMode => (REP_MODES as readonly string[]).includes(m);

export type Integrator = "euler" | "euler-ortho" | "quat" | "exp";
export const INTEGRATOR_LABELS: Record<Integrator, string> = {
  euler: "explicit Euler on C",
  "euler-ortho": "Euler + re-orthonormalise",
  quat: "quaternion (Euler, normalised)",
  exp: "exp map (exact)",
};
const INTEGRATOR_ALIASES: Record<string, Integrator> = {
  rotmat: "euler",
  euler: "euler",
  "rotmat-euler": "euler",
  "rotmat-reorthonormalised": "euler-ortho",
  "rotmat-reorthonormalized": "euler-ortho",
  "euler-ortho": "euler-ortho",
  quaternion: "quat",
  quat: "quat",
  exp: "exp",
  "exp-map": "exp",
  expmap: "exp",
};

/** Integrators to show: from params.integrators (aliases accepted), exp map always added as reference. */
export function integratorsFromParams(p: unknown): Integrator[] {
  const list = Array.isArray(p) ? p.map((x) => INTEGRATOR_ALIASES[String(x)]).filter(Boolean) : [];
  const out = list.length ? Array.from(new Set(list)) : (["euler", "euler-ortho", "quat"] as Integrator[]);
  if (!out.includes("exp")) out.push("exp");
  return out;
}

export function repsFromParams(p: unknown): RepMode[] {
  const list = Array.isArray(p) ? p.map((x) => normalizeFrameMode(x)).filter(isRepMode) : [];
  return list.length ? Array.from(new Set(list)) : [...REP_MODES];
}

export const DEFAULT_FRAMES = ["world", "base", "link", "tool"];
export function framesFromParams(p: unknown): string[] {
  const list = Array.isArray(p) ? p.filter((x): x is string => typeof x === "string" && x.length > 0) : [];
  return list.length >= 2 ? list.slice(0, 8) : DEFAULT_FRAMES;
}

const CHI0: Vec3 = [25, 35, -15];
const C0 = eulerZYXToRotmat(CHI0.map((v) => v * RAD));

export const FRAME_DEFAULTS = {
  mode: "euler-zyx" as string,
  /** Current orientation, row-major 9 (always a rotation). */
  C: flat3(C0),
  zyx: CHI0.slice(),
  xyz: [0, 0, 0],
  aaAngle: 0,
  aaAz: 0,
  aaEl: 90,
  rv: [0, 0, 0],
  quat: [1, 0, 0, 0],
  /** Raw editable matrix in rotmat mode (may be invalid on purpose). */
  M: flat3(C0),
  rotAxis: "z",
  rotAngle: 30,
  rotSide: "world",
  showEulerAxes: true,
  slerpA: [0, 0, 0],
  slerpB: [150, 60, -60],
  t: 0.5,
  treeXyz: [
    [0.3, 0.2, 0],
    [0, 0, 0.5],
    [0.4, 0, 0],
  ],
  treeZyx: [
    [30, 0, 0],
    [0, -30, 0],
    [0, 0, 45],
  ],
  treeSel: 1,
  treeA: 0,
  treeB: 3,
  pB: [0.1, 0, 0.05],
  omega: [0.4, 0.8, 2.5],
  omegaFrame: "body",
  dt: 0.02,
  seed: 1,
};
export type FrameState = typeof FRAME_DEFAULTS;

/** All representation parameters (UI units: degrees) from a rotation matrix. */
export function repsFromC(C: Mat3) {
  const zyx = rotmatToEulerZYX(C).map((v) => v * DEG);
  const xyz = rotmatToEulerXYZ(C).map((v) => v * DEG);
  const aa = rotmatToAngleAxis(C);
  const [az, el] = axisToAzEl(aa.axis);
  return {
    zyx,
    xyz,
    aaAngle: aa.angle * DEG,
    aaAz: az,
    aaEl: el,
    rv: rotmatToRotationVector(C),
    quat: rotmatToQuat(C),
  };
}

/** Rotation matrix from the active representation's parameters. */
export function cFromRep(mode: RepMode, s: Pick<FrameState, "zyx" | "xyz" | "aaAngle" | "aaAz" | "aaEl" | "rv" | "quat" | "M">): Mat3 {
  switch (mode) {
    case "euler-zyx":
      return eulerZYXToRotmat(s.zyx.map((v) => v * RAD));
    case "euler-xyz":
      return eulerXYZToRotmat(s.xyz.map((v) => v * RAD));
    case "angle-axis": {
      const axis = azElToAxis(s.aaAz, s.aaEl);
      return quatToRotmat(quatFromRotationVector(axis.map((v) => v * s.aaAngle * RAD)));
    }
    case "rotation-vector":
      return quatToRotmat(quatFromRotationVector(s.rv));
    case "quaternion": {
      const n = Math.hypot(...s.quat);
      return n < 1e-9 ? rows3([1, 0, 0, 0, 1, 0, 0, 0, 1]) : quatToRotmat(s.quat);
    }
    case "rotmat":
      return rows3(s.M);
  }
}

export function azElToAxis(azDeg: number, elDeg: number): Vec3 {
  const az = azDeg * RAD;
  const el = elDeg * RAD;
  return [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
}

export function axisToAzEl(a: Vec3): [number, number] {
  const n = norm(a) || 1;
  const el = Math.asin(Math.max(-1, Math.min(1, a[2] / n))) * DEG;
  const az = Math.abs(a[0]) + Math.abs(a[1]) < 1e-12 ? 0 : Math.atan2(a[1], a[0]) * DEG;
  return [az, el];
}

/** World directions of the three ZYX Euler rotation axes (yaw: z, pitch: Rz·y, roll: Rz·Ry·x). */
export function eulerAxesZYX(chiDeg: number[]): [Vec3, Vec3, Vec3] {
  const [z, y] = [chiDeg[0] * RAD, chiDeg[1] * RAD];
  const Rz = rotZ(z);
  return [[0, 0, 1], matVec(Rz, [0, 1, 0]), matVec(Rz, matVec(rotY(y), [1, 0, 0]))];
}

/** World directions of the XYZ Euler axes (x: world x, y: Rx·y, z: Rx·Ry·z). */
export function eulerAxesXYZ(chiDeg: number[]): [Vec3, Vec3, Vec3] {
  const C1 = eulerXYZToRotmat([chiDeg[0] * RAD, 0, 0]);
  const C2 = eulerXYZToRotmat([chiDeg[0] * RAD, chiDeg[1] * RAD, 0]);
  return [[1, 0, 0], matVec(C1, [0, 1, 0]), matVec(C2, [0, 0, 1])];
}

/** |cos(pitch)| small → the first and third Euler axes coincide (gimbal lock). */
export function nearGimbalLock(pitchDeg: number, tolDeg = 0.5): boolean {
  return Math.abs(Math.abs(pitchDeg) - 90) < tolDeg;
}

export interface SlerpPaths {
  t: number[];
  slerpTip: Vec3[];
  eulerTip: Vec3[];
  /** Rotation angle from A (deg) along each path. */
  slerpAngle: number[];
  eulerAngle: number[];
  /** Total rotation travelled (deg). */
  slerpLength: number;
  eulerLength: number;
  /** qA·qB < 0: SLERP uses −qB (shortest arc). */
  flipped: boolean;
}

/** SLERP between two ZYX orientations vs linear interpolation of the Euler angles, n samples. */
export function slerpPaths(chiA: number[], chiB: number[], tip: Vec3, n = 64): SlerpPaths {
  const CA = eulerZYXToRotmat(chiA.map((v) => v * RAD));
  const CB = eulerZYXToRotmat(chiB.map((v) => v * RAD));
  const qA = rotmatToQuat(CA);
  const qB = rotmatToQuat(CB);
  const out: SlerpPaths = { t: [], slerpTip: [], eulerTip: [], slerpAngle: [], eulerAngle: [], slerpLength: 0, eulerLength: 0, flipped: qA[0] * qB[0] + qA[1] * qB[1] + qA[2] * qB[2] + qA[3] * qB[3] < 0 };
  let prevS: Mat3 | null = null;
  let prevE: Mat3 | null = null;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const Cs = quatToRotmat(slerp(qA, qB, t));
    const Ce = eulerAtT(chiA, chiB, t);
    out.t.push(t);
    out.slerpTip.push(matVec(Cs, tip));
    out.eulerTip.push(matVec(Ce, tip));
    out.slerpAngle.push(rotationError(CA, Cs) * DEG);
    out.eulerAngle.push(rotationError(CA, Ce) * DEG);
    if (prevS && prevE) {
      out.slerpLength += rotationError(prevS, Cs) * DEG;
      out.eulerLength += rotationError(prevE, Ce) * DEG;
    }
    prevS = Cs;
    prevE = Ce;
  }
  return out;
}

export function slerpAt(chiA: number[], chiB: number[], t: number): Mat3 {
  const qA: Quat = rotmatToQuat(eulerZYXToRotmat(chiA.map((v) => v * RAD)));
  const qB: Quat = rotmatToQuat(eulerZYXToRotmat(chiB.map((v) => v * RAD)));
  return quatToRotmat(slerp(qA, qB, t));
}

export function eulerAtT(chiA: number[], chiB: number[], t: number): Mat3 {
  return eulerZYXToRotmat(chiA.map((a, i) => (a + t * (chiB[i] - a)) * RAD));
}

/** World transforms of a chain-shaped frame tree: frames[0] is the root (identity), frames[i] is a child of frames[i−1]. */
export function treeTransforms(names: string[], xyz: number[][], zyxDeg: number[][]): Mat4[] {
  const specs = names.slice(1).map((name, i) => ({
    name,
    parent: i === 0 ? null : names[i],
    T: makeT(eulerZYXToRotmat((zyxDeg[i] ?? [0, 0, 0]).map((v) => v * RAD)), xyz[i] ?? [0, 0, 0]),
  }));
  const world = frameTreeWorldTransforms(specs);
  return names.map((n, i) => (i === 0 ? world.world : world[n]));
}

/** Relative pose of each frame w.r.t. its parent (index 0 = root, identity). */
export function treeRelative(names: string[], xyz: number[][], zyxDeg: number[][]): Mat4[] {
  return names.map((_, i) => (i === 0 ? makeT() : makeT(eulerZYXToRotmat((zyxDeg[i - 1] ?? [0, 0, 0]).map((v) => v * RAD)), xyz[i - 1] ?? [0, 0, 0])));
}

/** Map lesson/content params to a partial state (mode aliases; "representations" opens the first allowed one). */
export function frameParamsToState(params: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...params };
  if (params.mode === "representations") {
    const reps = repsFromParams(params.representations);
    out.mode = reps.includes("euler-zyx") ? "euler-zyx" : reps[0];
  } else out.mode = normalizeFrameMode(params.mode);
  return out;
}

const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Sanitise: valid mode, array lengths, C always a rotation. */
export function validateFrameState(nFrames: number) {
  return (s: FrameState): FrameState => {
    const fix3 = (a: number[], d: number[]) => (a.length === 3 ? a : d.slice());
    const pad = (rows: number[][], d: number[][]) => Array.from({ length: nFrames - 1 }, (_, i) => (rows[i]?.length === 3 ? rows[i] : (d[i] ?? [0, 0, 0]).slice()));
    return {
      ...s,
      mode: normalizeFrameMode(s.mode),
      C: s.C.length === 9 ? s.C : FRAME_DEFAULTS.C.slice(),
      M: s.M.length === 9 ? s.M : FRAME_DEFAULTS.M.slice(),
      zyx: fix3(s.zyx, FRAME_DEFAULTS.zyx),
      xyz: fix3(s.xyz, FRAME_DEFAULTS.xyz),
      rv: fix3(s.rv, FRAME_DEFAULTS.rv),
      quat: s.quat.length === 4 ? s.quat : [1, 0, 0, 0],
      slerpA: fix3(s.slerpA, FRAME_DEFAULTS.slerpA),
      slerpB: fix3(s.slerpB, FRAME_DEFAULTS.slerpB),
      t: clampN(s.t, 0, 1),
      treeXyz: pad(s.treeXyz, FRAME_DEFAULTS.treeXyz),
      treeZyx: pad(s.treeZyx, FRAME_DEFAULTS.treeZyx),
      treeSel: clampN(Math.round(s.treeSel), 1, nFrames - 1),
      treeA: clampN(Math.round(s.treeA), 0, nFrames - 1),
      treeB: clampN(Math.round(s.treeB), 0, nFrames - 1),
      pB: fix3(s.pB, FRAME_DEFAULTS.pB),
      omega: fix3(s.omega, FRAME_DEFAULTS.omega),
      omegaFrame: s.omegaFrame === "world" ? "world" : "body",
      dt: clampN(s.dt, 0.0005, 0.2),
      seed: Math.max(0, Math.floor(s.seed)),
      rotAxis: ["x", "y", "z"].includes(s.rotAxis) ? s.rotAxis : "z",
      rotSide: s.rotSide === "body" ? "body" : "world",
    };
  };
}
