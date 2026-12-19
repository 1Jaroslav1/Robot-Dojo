import type { LabShellCommon, LabStateApi, OutputEmitter } from "@/shared/lab";
import { RAD } from "@/shared/lab";
import type { CtrlMode, CtrlParams } from "./control-sim";
import { meta } from "./meta";

/**
 * Flat lab state (content params ← URL). Angles in degrees, SI otherwise. Content keys used by lessons
 * and the project: mode, robot, controller, gravityCompensationToggle, stepResponsePlot, payloadChange,
 * nullSpacePostureToggle, wall, forcePlot, hybridForce, tiltedTable.
 */
export const DEFAULTS = {
  mode: "pd",
  robot: "2R",
  controller: "",
  gravityCompensationToggle: true,
  stepResponsePlot: true,
  payloadChange: true,
  nullSpacePostureToggle: true,
  wall: true,
  forcePlot: true,
  hybridForce: true,
  tiltedTable: true,
  // joint space
  q1t: 30,
  q2t: 45,
  reference: "step",
  kp: 100,
  kd: 20,
  gravityComp: false,
  wn: 10,
  zeta: 1,
  massError: 0,
  // operational space
  tx: 0.6,
  ty: 0.3,
  tphi: 0,
  orientation: false,
  kpTask: 100,
  kdTask: 20,
  posture: true,
  circle: false,
  circleR: 0.15,
  circleW: 1.5,
  // impedance
  itx: 0.85,
  ity: 0.1,
  kRobot: 500,
  dRobot: 40,
  kEnv: 5000,
  mu: 0.2,
  wallX: 0.75,
  // hybrid
  forceDes: 10,
  tilt: 10,
  sweep: 0.15,
  sweepW: 1.2,
  kf: 0.5,
  payloadKg: 1,
  seed: 1,
};

export type CtrlState = typeof DEFAULTS;

export interface ModeProps {
  api: LabStateApi<CtrlState>;
  common: LabShellCommon;
  out: OutputEmitter;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function normalizeMode(m: string): CtrlMode {
  const a = meta.aliases[m] ?? m;
  return (meta.modes.includes(a) ? a : meta.modes[0]) as CtrlMode;
}

export function validate(s: CtrlState): CtrlState {
  return {
    ...s,
    mode: normalizeMode(s.mode),
    reference: s.reference === "sine" ? "sine" : "step",
    kp: clamp(s.kp, 0, 2000),
    kd: clamp(s.kd, 0, 300),
    wn: clamp(s.wn, 0.5, 60),
    zeta: clamp(s.zeta, 0, 3),
    massError: clamp(s.massError, -50, 50),
    kRobot: clamp(s.kRobot, 10, 5000),
    dRobot: clamp(s.dRobot, 0, 500),
    kEnv: clamp(s.kEnv, 100, 50000),
    mu: clamp(s.mu, 0, 1.5),
    forceDes: clamp(s.forceDes, 0, 40),
    tilt: clamp(s.tilt, -30, 30),
    payloadKg: clamp(s.payloadKg, 0, 5),
    seed: Math.max(0, Math.floor(s.seed)),
  };
}

/** Lab state → simulation parameters (SI, radians). */
export function toParams(s: CtrlState): Partial<CtrlParams> {
  const mode = s.mode as CtrlMode;
  return {
    qTarget: [s.q1t * RAD, s.q2t * RAD],
    reference: s.reference === "sine" ? "sine" : "step",
    kp: s.kp,
    kd: s.kd,
    gravityComp: s.gravityComp,
    wn: s.wn,
    zeta: s.zeta,
    massError: s.massError / 100,
    target: mode === "impedance" ? [s.itx, s.ity, 0] : [s.tx, s.ty, s.tphi * RAD],
    orientation: s.orientation,
    kpTask: s.kpTask,
    kdTask: s.kdTask,
    posture: s.posture,
    circle: s.circle,
    circleR: s.circleR,
    circleW: s.circleW,
    kRobot: s.kRobot,
    dRobot: s.dRobot,
    kEnv: s.kEnv,
    mu: s.mu,
    wallX: s.wallX,
    forceDes: s.forceDes,
    tilt: s.tilt * RAD,
    sweep: s.sweep,
    sweepW: s.sweepW,
    kf: s.kf,
  };
}
