import { describe, expect, it } from "vitest";
import { det, eulerZYXToRotmat, maxAbsDiff } from "@robot-dojo/rd-core/src/kin";
import { mergeState } from "@/shared/lab/url-state";
import { rows3 } from "@/shared/lab/three/convert";
import { FRAME_DEFAULTS, REP_MODES, axisToAzEl, azElToAxis, cFromRep, eulerAxesZYX, frameParamsToState, integratorsFromParams, normalizeFrameMode, repsFromC, slerpPaths, treeTransforms, validateFrameState } from "./model";

const RAD = Math.PI / 180;

describe("frame-lab model", () => {
  it("maps content modes and aliases", () => {
    expect(normalizeFrameMode("representations")).toBe("euler-zyx");
    expect(normalizeFrameMode("frame-tree")).toBe("frame-tree");
    expect(normalizeFrameMode("nonsense")).toBe("euler-zyx");
    expect(frameParamsToState({ mode: "representations", representations: ["quaternion"] }).mode).toBe("quaternion");
    expect(integratorsFromParams(["rotmat", "rotmat-reorthonormalised", "quaternion"])).toEqual(["euler", "euler-ortho", "quat", "exp"]);
  });

  it("default orientation is ZYX (25, 35, -15) deg with matching C and M", () => {
    expect(FRAME_DEFAULTS.zyx).toEqual([25, 35, -15]);
    const { zyx } = repsFromC(rows3(FRAME_DEFAULTS.C));
    [25, 35, -15].forEach((v, i) => expect(zyx[i]).toBeCloseTo(v, 9));
    expect(FRAME_DEFAULTS.M).toEqual(FRAME_DEFAULTS.C);
  });

  it("every representation round-trips through C", () => {
    const C = eulerZYXToRotmat([40 * RAD, -25 * RAD, 70 * RAD]);
    const reps = repsFromC(C);
    const st = { ...FRAME_DEFAULTS, ...reps, M: FRAME_DEFAULTS.M };
    for (const m of REP_MODES.filter((x) => x !== "rotmat")) expect(maxAbsDiff(cFromRep(m, st), C)).toBeLessThan(1e-9);
  });

  it("az/el axis conversion", () => {
    const a = azElToAxis(30, 20);
    expect(Math.hypot(...a)).toBeCloseTo(1, 12);
    const [az, el] = axisToAzEl(a);
    expect(az).toBeCloseTo(30, 9);
    expect(el).toBeCloseTo(20, 9);
  });

  it("gimbal lock: yaw and roll axes coincide at pitch 90°", () => {
    const [yaw, , roll] = eulerAxesZYX([10, 90, 50]);
    expect(Math.abs(yaw[0] * roll[0] + yaw[1] * roll[1] + yaw[2] * roll[2])).toBeCloseTo(1, 9);
    // C depends only on z − x
    const C1 = eulerZYXToRotmat([10 * RAD, 90 * RAD, 50 * RAD]);
    const C2 = eulerZYXToRotmat([30 * RAD, 90 * RAD, 70 * RAD]);
    expect(maxAbsDiff(C1, C2)).toBeLessThan(1e-12);
  });

  it("SLERP path is the shortest rotation; Euler interpolation is not shorter", () => {
    const p = slerpPaths([0, 0, 0], [150, 60, -60], [0.5, 0.3, 0.2], 200);
    expect(p.slerpAngle[0]).toBeCloseTo(0, 9);
    expect(p.slerpLength).toBeCloseTo(p.slerpAngle[p.slerpAngle.length - 1], 1);
    expect(p.eulerLength).toBeGreaterThanOrEqual(p.slerpLength - 1e-6);
    // constant angular speed: angle linear in t
    expect(p.slerpAngle[100]).toBeCloseTo(p.slerpAngle[199] * (100 / 199), 6);
  });

  it("frame tree composes parent poses", () => {
    const W = treeTransforms(["world", "base", "link"], [[1, 0, 0], [0, 1, 0]], [[90, 0, 0], [0, 0, 0]]);
    expect(W[2][0][3]).toBeCloseTo(0, 12); // base rotated 90° about z: link's +y offset becomes −x
    expect(W[2][1][3]).toBeCloseTo(0, 12);
    expect(W[1][0][3]).toBe(1);
    expect(det(rows3([W[2][0][0], W[2][0][1], W[2][0][2], W[2][1][0], W[2][1][1], W[2][1][2], W[2][2][0], W[2][2][1], W[2][2][2]]))).toBeCloseTo(1, 12);
  });

  it("validate fixes lengths and clamps", () => {
    const v = validateFrameState(3)(mergeState(FRAME_DEFAULTS, { treeSel: 9, t: 4, mode: "zyx", dt: 0 }));
    expect(v.treeSel).toBe(2);
    expect(v.treeXyz).toHaveLength(2);
    expect(v.t).toBe(1);
    expect(v.mode).toBe("euler-zyx");
    expect(v.dt).toBeGreaterThan(0);
  });
});
