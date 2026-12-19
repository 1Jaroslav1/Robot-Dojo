import type { LabShellCommon, LabStateApi, OutputEmitter } from "@/shared/lab";
import { meta } from "./meta";
import { parseMethod, type Method } from "./chain-sim";

/**
 * Flat lab state (every key can come from content params or the URL). Angles in degrees, SI otherwise.
 * Content keys used by lessons: mode, editMassesAndLengths, showMassMatrix, energyPlot, robot, payload,
 * integrator, system, integrators, dtSlider, body.
 */
export const DEFAULTS = {
  mode: "double-pendulum",
  // pendulum / double pendulum
  m1: 1,
  m2: 1,
  l1: 1,
  l2: 1,
  p0: 60,
  q1: 120,
  q2: -20,
  damping: 0,
  integrator: "rk4",
  editMassesAndLengths: true,
  showMassMatrix: true,
  energyPlot: true,
  timeScale: 1,
  // cart-pole
  mc: 1,
  mp: 0.3,
  lp: 0.6,
  pole0: 10,
  cartForce: 0,
  // arm (planar, vertical plane, gravity −y)
  robot: "3dof",
  am1: 1,
  am2: 1,
  am3: 0.5,
  a1: 30,
  a2: 0,
  a3: 0,
  payload: true,
  payloadMass: 0.5,
  // integrator comparison
  system: "double-pendulum",
  integrators: ["explicit-euler", "semi-implicit-euler", "rk4", "symplectic"],
  dt: 10,
  dtSlider: true,
  // free body
  body: "t-handle",
  spin: 10,
  perturbation: 0.01,
  spinAxis: "intermediate",
  fbIntegrator: "rk4",
  seed: 1,
};

export type DynState = typeof DEFAULTS;
export type DynApi = LabStateApi<DynState>;

/** Props every mode component receives from the lab root. */
export interface ModeProps {
  api: DynApi;
  common: LabShellCommon;
  out: OutputEmitter;
  /** remount the mode (fresh simulation) without touching the state */
  restart: () => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function normalizeMode(m: string): string {
  const a = meta.aliases[m] ?? m;
  return meta.modes.includes(a) ? a : meta.modes[0];
}

export function validate(s: DynState): DynState {
  const mode = normalizeMode(s.mode);
  let integrator: Method = parseMethod(s.integrator) ?? "rk4";
  // Project 3 asks for "semi-implicit Euler" on the arm: the energy-consistent version for chains is the
  // momentum-form symplectic Euler (the velocity form drifts ~4 %; compare both in the integrators mode).
  if (mode === "arm" && s.integrator === "semi-implicit-euler") integrator = "symplectic";
  return {
    ...s,
    mode,
    integrator,
    robot: s.robot.toLowerCase() === "2r" ? "2R" : "3dof",
    m1: clamp(s.m1, 0.05, 20),
    m2: clamp(s.m2, 0.05, 20),
    l1: clamp(s.l1, 0.1, 3),
    l2: clamp(s.l2, 0.1, 3),
    dt: clamp(s.dt, 0.5, 50),
    timeScale: clamp(s.timeScale, 0.05, 2),
    payloadMass: clamp(s.payloadMass, 0, 5),
    spin: clamp(s.spin, 0.5, 40),
    perturbation: clamp(s.perturbation, 0, 1),
    spinAxis: ["minor", "intermediate", "major"].includes(s.spinAxis) ? s.spinAxis : "intermediate",
    fbIntegrator: s.fbIntegrator === "euler" ? "euler" : "rk4",
    seed: Math.max(0, Math.floor(s.seed)),
  };
}

/**
 * Methods selected for the comparison (content names mapped, unknown dropped, order kept). The
 * momentum-form symplectic stepper is always added: it is the honest answer to "why does semi-implicit
 * Euler drift on a double pendulum?".
 */
export function comparedMethods(names: string[]): Method[] {
  const out: Method[] = [];
  for (const n of names) {
    const m = parseMethod(n);
    if (m && !out.includes(m)) out.push(m);
  }
  if (!out.length) out.push("euler", "semi-implicit", "rk4");
  if (!out.includes("symplectic")) out.push("symplectic");
  return out;
}
