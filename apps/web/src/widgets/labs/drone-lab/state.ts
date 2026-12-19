import { quadHoverSpeed } from "@robot-dojo/rd-core";
import type { LabShellCommon, LabStateApi, OutputEmitter } from "@/shared/lab";
import { meta } from "./meta";

const HS = Math.round(quadHoverSpeed() * 10) / 10;

/**
 * Flat lab state (content params ← URL). Angles in degrees, SI otherwise. Content keys: mode, rotors,
 * controllerGains, wind (flag), gates.
 */
export const DEFAULTS = {
  mode: "rotors",
  rotors: 4,
  controllerGains: true,
  wind: true,
  gates: 0,
  // rotors
  w1: HS,
  w2: HS,
  w3: HS,
  w4: HS,
  pin: true,
  // cascaded
  posP: 1.5,
  velKp: 3,
  velKi: 1,
  attP: 8,
  rateKp: 25,
  waypointSet: "square",
  windSpeed: 0,
  windDir: 0,
  // geometric
  kx: 6,
  kv: 4,
  kR: 1.2,
  kW: 0.15,
  flipAngle: 170,
  flipAxis: "roll",
  // min-snap / race
  msSet: "zigzag",
  msSpeed: 1.5,
  raceSpeed: 2,
  seed: 1,
};

export type DroneState = typeof DEFAULTS;

export interface ModeProps {
  api: LabStateApi<DroneState>;
  common: LabShellCommon;
  out: OutputEmitter;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function normalizeMode(m: string, gates = 0): string {
  if (m === "waypoints" && gates > 0) return "race";
  const a = meta.aliases[m] ?? m;
  return meta.modes.includes(a) ? a : meta.modes[0];
}

export function validate(s: DroneState): DroneState {
  return {
    ...s,
    mode: normalizeMode(s.mode, s.gates),
    w1: clamp(s.w1, 0, 1000),
    w2: clamp(s.w2, 0, 1000),
    w3: clamp(s.w3, 0, 1000),
    w4: clamp(s.w4, 0, 1000),
    windSpeed: clamp(s.windSpeed, 0, 3),
    flipAngle: clamp(s.flipAngle, 0, 180),
    flipAxis: s.flipAxis === "pitch" ? "pitch" : "roll",
    msSpeed: clamp(s.msSpeed, 0.3, 4),
    raceSpeed: clamp(s.raceSpeed, 0.5, 4),
    seed: Math.max(0, Math.floor(s.seed)),
  };
}

export const HOVER_SPEED = HS;
