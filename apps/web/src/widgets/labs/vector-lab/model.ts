/**
 * Vector Lab state and math. Pure: no React. The products come from @robot-dojo/rd-core (kin).
 *
 * Every mode reuses the same two vectors a and b, with a mode-specific meaning:
 *   dot, cross, skew : a and b
 *   velocity         : a = angular velocity ω (rad/s), b = position r of the point (m), phi turns the point about ω
 *   torque           : a = lever arm r (m), b = force F (N)
 *   jacobian         : a = joint axis n (unit after normalising), p = point on the axis (m), b = end-effector position r_E (m)
 */
import { angleAxisToRotmat, cross, dot, matVec, norm, skew, vscale, vsub, type Mat3, type Vec3 } from "@robot-dojo/rd-core/src/kin";
import { meta } from "./meta";

export const LIMIT = 3;

export const DEFAULTS = {
  mode: "dot",
  ax: 1,
  ay: 2,
  az: 2,
  bx: 2,
  by: 0,
  bz: 1,
  /** velocity mode: rotation of the point about ω (rad) */
  phi: 0,
  /** jacobian mode: point on the joint axis (m) */
  px: 0,
  py: 0,
  pz: 0,
};

export type VectorState = typeof DEFAULTS;

const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);

/** Content mode name or alias → a known mode (unknown → the default mode). */
export function normalizeMode(m: unknown): string {
  const s = typeof m === "string" ? m : "";
  const a = meta.aliases[s] ?? s;
  return meta.modes.includes(a) ? a : meta.modes[0];
}

/**
 * Mode tabs a lesson figure asks for with `tabs="velocity,torque,jacobian"` (or an array). Unknown names
 * and duplicates are dropped; null when the figure shows no tabs.
 */
export function tabsFromParams(tabs: unknown): string[] | null {
  const list = typeof tabs === "string" ? tabs.split(",") : Array.isArray(tabs) ? tabs : [];
  const out: string[] = [];
  for (const x of list) {
    const raw = String(x).trim();
    const m = meta.aliases[raw] ?? raw;
    if (meta.modes.includes(m) && !out.includes(m)) out.push(m);
  }
  return out.length > 1 ? out : null;
}

/** Clamp every component to ±LIMIT and phi to one turn; map mode aliases. */
export function validate(s: VectorState): VectorState {
  const c = (v: number) => clamp(v, -LIMIT, LIMIT);
  return {
    ...s,
    mode: normalizeMode(s.mode),
    ax: c(s.ax),
    ay: c(s.ay),
    az: c(s.az),
    bx: c(s.bx),
    by: c(s.by),
    bz: c(s.bz),
    px: c(s.px),
    py: c(s.py),
    pz: c(s.pz),
    phi: clamp(s.phi, -Math.PI, Math.PI),
  };
}

export const vecA = (s: VectorState): Vec3 => [s.ax, s.ay, s.az];
export const vecB = (s: VectorState): Vec3 => [s.bx, s.by, s.bz];
export const vecP = (s: VectorState): Vec3 => [s.px, s.py, s.pz];

export interface Products {
  dot: number;
  cross: Vec3;
  normA: number;
  normB: number;
  /** area of the parallelogram spanned by a and b = ‖a × b‖ */
  area: number;
  /** angle between a and b by atan2(‖a × b‖, a · b), rad; 0 when a vector is zero */
  angle: number;
  /** projection of a onto the direction of b, (a·b / b·b) b; zero when b is zero */
  proj: Vec3;
  /** signed length of the projection, ‖a‖ cos θ */
  projLength: number;
  /** [a]× */
  skewA: Mat3;
}

export function products(a: Vec3, b: Vec3): Products {
  const d = dot(a, b);
  const c = cross(a, b);
  const nb = norm(b);
  const bb = nb * nb;
  const area = norm(c);
  return {
    dot: d,
    cross: c,
    normA: norm(a),
    normB: nb,
    area,
    angle: norm(a) === 0 || nb === 0 ? 0 : Math.atan2(area, d),
    proj: bb > 0 ? vscale(b, d / bb) : [0, 0, 0],
    projLength: nb > 0 ? d / nb : 0,
    skewA: skew(a),
  };
}

/** velocity mode: the point r turned by phi about ω, and its velocity v = ω × r. */
export function pointVelocity(omega: Vec3, r0: Vec3, phi: number): { r: Vec3; v: Vec3; radius: number } {
  const w = norm(omega);
  const r = w > 0 && phi !== 0 ? matVec(angleAxisToRotmat(phi, omega), r0) : r0.slice();
  const v = cross(omega, r);
  // distance of the point from the rotation axis: ‖ω × r‖ / ‖ω‖
  return { r, v, radius: w > 0 ? norm(v) / w : 0 };
}

/** Points of the circle the point r travels about the axis through the origin along ω (closed polyline). */
export function orbit(omega: Vec3, r0: Vec3, n = 64): Vec3[] {
  if (norm(omega) === 0) return [];
  return Array.from({ length: n + 1 }, (_, i) => matVec(angleAxisToRotmat((2 * Math.PI * i) / n, omega), r0));
}

/** jacobian mode: column n × (r_E − p) of J_P for a revolute joint with axis n through p. Zero axis → zero column. */
export function jacobianColumn(axis: Vec3, p: Vec3, rE: Vec3): { n: Vec3; lever: Vec3; column: Vec3 } {
  const na = norm(axis);
  const n = na > 0 ? vscale(axis, 1 / na) : [0, 0, 0];
  const lever = vsub(rE, p);
  return { n, lever, column: cross(n, lever) };
}

/** Scale that keeps a drawn arrow at most `max` long (1 when it already fits). */
export function fitScale(v: Vec3, max = LIMIT): number {
  const n = norm(v);
  return n > max ? max / n : 1;
}
