import { describe, it, expect } from "vitest";
import { DEFAULTS, LIMIT, fitScale, tabsFromParams, jacobianColumn, normalizeMode, orbit, pointVelocity, products, validate } from "./model";

const close = (a: number[], b: number[]) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 9));

describe("vector-lab model", () => {
  it("maps content aliases and unknown modes", () => {
    expect(normalizeMode("projection")).toBe("dot");
    expect(normalizeMode("cross-product")).toBe("cross");
    expect(normalizeMode("skew-symmetric")).toBe("skew");
    expect(normalizeMode("omega-cross-r")).toBe("velocity");
    expect(normalizeMode("moment")).toBe("torque");
    expect(normalizeMode("jacobian-column")).toBe("jacobian");
    expect(normalizeMode("torque")).toBe("torque");
    expect(normalizeMode("nope")).toBe("dot");
    expect(normalizeMode(undefined)).toBe("dot");
  });

  it("tabsFromParams reads a list of modes, maps aliases and drops unknown or repeated names", () => {
    expect(tabsFromParams("velocity, moment,jacobian")).toEqual(["velocity", "torque", "jacobian"]);
    expect(tabsFromParams(["dot", "cross", "dot", "nope"])).toEqual(["dot", "cross"]);
    expect(tabsFromParams("dot")).toBeNull();
    expect(tabsFromParams(undefined)).toBeNull();
  });

  it("validate clamps components and the turn angle and fixes the mode", () => {
    const s = validate({ ...DEFAULTS, mode: "moment", ax: 10, by: -10, pz: Number.NaN, phi: 9 });
    expect(s).toMatchObject({ mode: "torque", ax: LIMIT, by: -LIMIT, pz: 0, phi: Math.PI });
  });

  it("products match the lesson's worked example a = (1, 2, 2), b = (2, 0, 1)", () => {
    const p = products([1, 2, 2], [2, 0, 1]);
    expect(p.dot).toBe(4);
    expect(p.cross).toEqual([2, 3, -4]);
    expect(p.normA).toBe(3);
    expect(p.area).toBeCloseTo(Math.sqrt(29), 12);
    expect(p.angle).toBeCloseTo(Math.atan2(Math.sqrt(29), 4), 12);
    close(p.proj, [1.6, 0, 0.8]);
    expect(p.projLength).toBeCloseTo(4 / Math.sqrt(5), 12);
    // [a]× b = a × b
    const sb = p.skewA.map((row) => row[0] * 2 + row[1] * 0 + row[2] * 1);
    expect(sb).toEqual([2, 3, -4]);
  });

  it("products handle perpendicular, opposite and zero vectors", () => {
    expect(products([1, 0, 0], [0, 2, 0]).dot).toBe(0);
    expect(products([1, 0, 0], [-1, 0, 0]).dot).toBe(-1);
    expect(products([1, 0, 0], [-1, 0, 0]).area).toBe(0);
    const z = products([1, 2, 3], [0, 0, 0]);
    expect(z).toMatchObject({ dot: 0, area: 0, angle: 0, projLength: 0 });
    expect(z.proj).toEqual([0, 0, 0]);
  });

  it("pointVelocity: v = ω × r, tangent to the circle, speed = ‖ω‖ · distance from the axis", () => {
    const { v, radius, r } = pointVelocity([0, 0, 2], [1, 0, 0.5], 0);
    expect(v).toEqual([0, 2, 0]);
    expect(radius).toBeCloseTo(1, 12);
    expect(r).toEqual([1, 0, 0.5]);
    const turned = pointVelocity([0, 0, 2], [1, 0, 0.5], Math.PI / 2);
    close(turned.r, [0, 1, 0.5]);
    close(turned.v, [-2, 0, 0]);
    expect(pointVelocity([0, 0, 0], [1, 0, 0], 1)).toMatchObject({ v: [0, 0, 0], radius: 0 });
    expect(pointVelocity([0, 0, 1], [0, 0, 2], 0).radius).toBe(0);
  });

  it("orbit is a closed circle at the point's distance from the axis, empty for ω = 0", () => {
    const pts = orbit([0, 0, 1], [2, 0, 0], 8);
    expect(pts).toHaveLength(9);
    for (const p of pts) expect(Math.hypot(p[0], p[1])).toBeCloseTo(2, 12);
    close(pts[8], pts[0]);
    expect(orbit([0, 0, 0], [1, 0, 0])).toEqual([]);
  });

  it("jacobianColumn normalises the axis and gives n × (r_E − p)", () => {
    const j = jacobianColumn([0, 0, 5], [1, 0, 0], [2, 0, 0]);
    expect(j.n).toEqual([0, 0, 1]);
    expect(j.lever).toEqual([1, 0, 0]);
    expect(j.column).toEqual([0, 1, 0]);
    expect(jacobianColumn([0, 0, 1], [0, 0, 0], [0, 0, 3]).column).toEqual([0, 0, 0]);
    expect(jacobianColumn([0, 0, 0], [0, 0, 0], [1, 0, 0]).column).toEqual([0, 0, 0]);
  });

  it("fitScale shrinks only arrows longer than the limit", () => {
    expect(fitScale([1, 0, 0])).toBe(1);
    expect(fitScale([0, 6, 0])).toBe(0.5);
    expect(fitScale([0, 0, 4], 2)).toBe(0.5);
  });
});
