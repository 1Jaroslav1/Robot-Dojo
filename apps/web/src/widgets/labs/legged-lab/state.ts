import type { LabShellCommon, LabStateApi, OutputEmitter } from "@/shared/lab";
import { meta } from "./meta";

/**
 * Flat lab state (content params ← URL). Angles in degrees, SI otherwise. Content keys: mode, robot,
 * slope / comDrag / frictionSlider / push (feature flags, booleans).
 */
export const DEFAULTS = {
  mode: "static-balance",
  robot: "planar-quadruped",
  slope: true,
  comDrag: true,
  frictionSlider: true,
  push: true,
  // static balance
  slopeDeg: 10,
  mu: 0.6,
  dx: 0,
  dz: 0,
  showCones: true,
  // contacts
  cdx: 0,
  cdz: 0,
  cpitch: 0,
  sway: true,
  fl: true,
  fr: true,
  hl: true,
  hr: true,
  // falling
  dropHeight: 0.2,
  dropPitch: 0,
  kpJ: 60,
  kdJ: 1.5,
  limp: false,
  // trot
  speed: 0.3,
  trotSlope: 0,
  trotMu: 0.8,
  seed: 1,
};

export type LegState = typeof DEFAULTS;

export interface ModeProps {
  api: LabStateApi<LegState>;
  common: LabShellCommon;
  out: OutputEmitter;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function normalizeMode(m: string): string {
  const a = meta.aliases[m] ?? m;
  return meta.modes.includes(a) ? a : meta.modes[0];
}

export function validate(s: LegState): LegState {
  return {
    ...s,
    mode: normalizeMode(s.mode),
    robot: s.robot === "planar-biped" || s.robot === "biped" ? "planar-biped" : "planar-quadruped",
    slopeDeg: clamp(s.slopeDeg, -40, 40),
    mu: clamp(s.mu, 0.05, 1.5),
    dx: clamp(s.dx, -0.35, 0.35),
    dz: clamp(s.dz, -0.15, 0.1),
    cdx: clamp(s.cdx, -0.15, 0.15),
    cdz: clamp(s.cdz, -0.12, 0.08),
    cpitch: clamp(s.cpitch, -25, 25),
    dropHeight: clamp(s.dropHeight, 0, 1),
    dropPitch: clamp(s.dropPitch, -45, 45),
    kpJ: clamp(s.kpJ, 0, 400),
    kdJ: clamp(s.kdJ, 0, 20),
    speed: clamp(s.speed, -0.5, 0.8),
    trotSlope: clamp(s.trotSlope, -10, 10),
    trotMu: clamp(s.trotMu, 0.2, 1.5),
    seed: Math.max(0, Math.floor(s.seed)),
  };
}
