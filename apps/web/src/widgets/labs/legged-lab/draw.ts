import { leggedCoM, leggedKinematics, type PlanarLeggedModel } from "@robot-dojo/rd-core";
import type { Painter } from "../dynamics-lab/common/planar-canvas";
import { bodyToWorld } from "./legged-sim";

/** Ground line z = x·tan α with a shaded half-plane below (world x–z drawn as canvas x–y). */
export function drawGround(p: Painter, slope: number): void {
  const v = p.view;
  const t = Math.tan(slope);
  const a = [v.x0, v.x0 * t];
  const b = [v.x1, v.x1 * t];
  p.poly([a, b, [v.x1, v.y0 - 1], [v.x0, v.y0 - 1]], p.theme.mutedForeground, 0.15);
  p.line([a, b], p.theme.mutedForeground, 2);
  for (let x = Math.ceil(v.x0 * 2) / 2; x <= v.x1; x += 0.5) p.line([[x, x * t], [x - 0.04, x * t - 0.05]], p.theme.mutedForeground, 1);
}

/** Robot: base box, legs (left legs solid, right legs dashed: they overlap in the plane), CoM marker. */
export function drawRobot(p: Painter, model: PlanarLeggedModel, q: ArrayLike<number>, opts: { com?: boolean; color?: string } = {}): number[] {
  const th = p.theme;
  const k = leggedKinematics(model, q);
  const quad = model.legs.length === 4;
  const hw = quad ? Math.abs(model.legs[0].hip[0]) + 0.06 : 0.12;
  const hh = quad ? 0.05 : 0.25;
  const zc = quad ? 0 : hh * 0.8;
  const corners = [
    [-hw, zc - hh],
    [hw, zc - hh],
    [hw, zc + hh],
    [-hw, zc + hh],
  ].map(([bx, bz]) => {
    const w = bodyToWorld(q[2], bx, bz);
    return [q[0] + w[0], q[1] + w[1]];
  });
  const color = opts.color ?? th.foreground;
  model.legs.forEach((_, i) => {
    const right = i % 2 === 1;
    if (!right) return;
    p.line([k.hips[i], k.knees[i], k.feet[i]], th.mutedForeground, 4, [5, 4]);
  });
  p.poly(corners, th.primary, 0.25, color);
  p.line([...corners, corners[0]], color, 2);
  model.legs.forEach((_, i) => {
    if (i % 2 === 1) return;
    p.line([k.hips[i], k.knees[i], k.feet[i]], color, 5);
    p.dot(k.knees[i][0], k.knees[i][1], 3.5, th.background, color);
  });
  for (const f of k.feet) p.dot(f[0], f[1], 4, color);
  const { com } = leggedCoM(model, q);
  if (opts.com !== false) {
    p.dot(com[0], com[1], 8, th.background, th.danger);
    p.dot(com[0], com[1], 3, th.danger);
  }
  return com;
}

/** Friction cone (2D: two rays at ±atan μ from the normal) at a foot. */
export function drawCone(p: Painter, foot: number[], slope: number, mu: number, len = 0.12): void {
  const a = Math.atan(mu);
  const nAng = Math.PI / 2 + slope;
  const rays = [nAng - a, nAng + a].map((g) => [foot[0] + len * Math.cos(g), foot[1] + len * Math.sin(g)]);
  p.poly([foot, rays[0], rays[1]], p.theme.success, 0.15);
  p.line([rays[0], foot, rays[1]], p.theme.success, 1);
}
