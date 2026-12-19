import { describe, expect, it } from "vitest";
import {
  createCascadedController, DEFAULT_QUAD, geometricController, minimumSnapTrajectory, quadAllocationInverse, quadAllocationMatrix,
  quadDerivative, quadHoverLinearAcceleration, quadHoverSpeed, quadHoverThrust, quadInitialState, quadMixer, quadParams,
  quadRotation, quadRotorPositions, quadStep, so3AttitudeError, QUAD_STATE_SIZE,
} from "../../src/dyn";
import { matMul, maxDiff } from "./helpers";

const P = DEFAULT_QUAD;

describe("quadrotor model (T6.1)", () => {
  it("hover thrust per rotor = mg/4 = 2.4525 N for m = 1 kg (L1)", () => {
    expect(quadHoverThrust(quadParams({ mass: 1 }))).toBeCloseTo(2.4525, 12);
    expect(P.k * quadHoverSpeed(P) ** 2).toBeCloseTo(2.4525, 12);
  });

  it("X-configuration allocation matrix is invertible and the mixer round-trips (L2)", () => {
    const A = quadAllocationMatrix(P);
    const Ai = quadAllocationInverse(P);
    expect(maxDiff(matMul(A, Ai), [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]])).toBeLessThan(1e-12);
    const r = quadRotorPositions(P);
    expect(Math.hypot(r[0][0], r[0][1])).toBeCloseTo(P.armLength, 15);
    expect(r[0][0]).toBeGreaterThan(0);
    expect(r[0][1]).toBeGreaterThan(0);
    const w = quadMixer(P, 12, [0.1, -0.05, 0.01]);
    const f = w.map((wi) => P.k * wi * wi);
    const back = A.map((row) => row.reduce((s, a, i) => s + a * f[i], 0));
    expect(maxDiff(back, [12, 0.1, -0.05, 0.01])).toBeLessThan(1e-9);
    // saturation
    expect(Math.max(...quadMixer(P, 1000, [0, 0, 0]))).toBeCloseTo(P.omegaMax, 9);
  });

  it("hovers in place with hover rotor speeds (L3)", () => {
    let x = quadInitialState({ p: [0, 0, 1] });
    expect(x.length).toBe(QUAD_STATE_SIZE);
    const hs = quadHoverSpeed(P);
    for (let k = 0; k < 5000; k++) x = quadStep(P, x, [hs, hs, hs, hs], 1e-3);
    expect(maxDiff(x.slice(0, 6), [0, 0, 1, 0, 0, 0])).toBeLessThan(1e-9);
    expect(maxDiff(x.slice(6, 10), [1, 0, 0, 0])).toBeLessThan(1e-12);
  });

  it("differential rotor speeds produce roll, pitch and yaw in the expected directions", () => {
    const hs = quadHoverSpeed(P);
    const d = new Array(17).fill(0);
    const x = quadInitialState();
    // more thrust on the left rotors (1, 2) → positive roll acceleration
    quadDerivative(P, [...x.slice(0, 13), hs + 10, hs + 10, hs - 10, hs - 10], [hs, hs, hs, hs], null, d);
    expect(d[10]).toBeGreaterThan(0);
    // more thrust on the rear rotors (2, 3) → positive pitch (nose down about +y)
    quadDerivative(P, [...x.slice(0, 13), hs - 10, hs + 10, hs + 10, hs - 10], [hs, hs, hs, hs], null, d);
    expect(d[11]).toBeGreaterThan(0);
    // faster clockwise rotors (2, 4) → positive yaw
    quadDerivative(P, [...x.slice(0, 13), hs - 10, hs + 10, hs - 10, hs + 10], [hs, hs, hs, hs], null, d);
    expect(d[12]).toBeGreaterThan(0);
    expect(Math.abs(d[10]) + Math.abs(d[11])).toBeLessThan(1e-9);
    // rotor first-order lag
    quadDerivative(P, x, [hs + 100, hs, hs, hs], null, d);
    expect(d[13]).toBeCloseTo(100 / P.motorTau, 9);
  });

  it("linearised hover: a pitch θ accelerates x by ≈ g θ (T6.2 L1)", () => {
    const th = 0.02;
    const x = quadInitialState({ q: [Math.cos(th / 2), 0, Math.sin(th / 2), 0], params: quadParams({ drag: 0 }) });
    const d = new Array(17).fill(0);
    const p0 = quadParams({ drag: 0 });
    // total thrust balancing gravity
    quadDerivative(p0, x, x.slice(13), null, d);
    expect(d[3]).toBeCloseTo(quadHoverLinearAcceleration(th, 0)[0], 2);
    expect(quadHoverLinearAcceleration(0, 0.1)[1]).toBeCloseTo(-0.981, 12);
  });

  it("instantaneous rotors, wind drag and quaternion normalisation", () => {
    const p = quadParams({ motorTau: 0 });
    const hs = quadHoverSpeed(p);
    let x = quadInitialState({ p: [0, 0, 1], rotors: [0, 0, 0, 0], params: p });
    x = quadStep(p, x, [hs, hs, hs, hs], 1e-3, [3, 0, 0]);
    expect(x[13]).toBeCloseTo(hs, 12);
    expect(x[3]).toBeGreaterThan(0); // pushed by the wind
    expect(Math.hypot(x[6], x[7], x[8], x[9])).toBeCloseTo(1, 14);
  });
});

describe("quadrotor control (T6.2)", () => {
  it("cascaded PID reaches a waypoint within 10 cm in 3 m/s wind gusts", () => {
    const ctl = createCascadedController(P);
    let x = quadInitialState({ p: [0, 0, 1] });
    const wp = [2, -1, 2];
    const dt = 1e-3;
    const wind = (t: number) => {
      const s = 1.5 + 1.5 * Math.sin(1.7 * t) * Math.sin(0.43 * t + 1);
      const dir = 0.8 + 0.5 * Math.sin(0.3 * t);
      return [s * Math.cos(dir), s * Math.sin(dir), 0.3 * Math.sin(2.1 * t)];
    };
    let maxWind = 0;
    let errLate = 0;
    for (let k = 0; k < 15000; k++) {
      const t = k * dt;
      const w = ctl.update(x, { p: wp, yaw: 0.3 }, dt);
      const wv = wind(t);
      maxWind = Math.max(maxWind, Math.hypot(...wv));
      x = quadStep(P, x, w, dt, wv);
      if (t > 8) errLate = Math.max(errLate, Math.hypot(x[0] - wp[0], x[1] - wp[1], x[2] - wp[2]));
    }
    expect(maxWind).toBeGreaterThan(2.9);
    expect(maxWind).toBeLessThanOrEqual(3.0 + 1e-9);
    expect(errLate).toBeLessThan(0.1);
    expect(ctl.last.thrust).toBeGreaterThan(0);
    ctl.reset();
  });

  it("geometric SO(3) controller recovers from a 150° flip and hovers at the target", () => {
    const a = (150 * Math.PI) / 180;
    let x = quadInitialState({ p: [0, 0, 5], q: [Math.cos(a / 2), Math.sin(a / 2), 0, 0], omega: [2, -1, 0.5] });
    const target = [0, 0, 5];
    let maxErrR = 0;
    for (let k = 0; k < 6000; k++) {
      const c = geometricController(P, x, { p: target, yaw: 0 });
      if (k === 0) maxErrR = Math.hypot(...so3AttitudeError(quadRotation(x), c.Rd));
      x = quadStep(P, x, c.omegaCmd, 1e-3);
    }
    expect(maxErrR).toBeGreaterThan(0.4);
    expect(Math.hypot(x[0] - target[0], x[1] - target[1], x[2] - target[2])).toBeLessThan(0.02);
    expect(quadRotation(x)[2][2]).toBeGreaterThan(0.999);
  });

  it("SO(3) attitude error is zero at the target and antisymmetric", () => {
    const R = quadRotation([0, 0, 0, 0, 0, 0, Math.cos(0.2), Math.sin(0.2), 0, 0]);
    expect(maxDiff(so3AttitudeError(R, R), [0, 0, 0])).toBeLessThan(1e-15);
    const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    expect(maxDiff(so3AttitudeError(R, I), so3AttitudeError(I, R).map((v) => -v))).toBeLessThan(1e-15);
    expect(so3AttitudeError(R, I)[0]).toBeCloseTo(Math.sin(0.4), 12);
  });
});

describe("minimum-snap trajectory (T6.2 L4)", () => {
  const wps = [[0, 0, 1], [1, 2, 1.5], [3, 2, 2], [4, 0, 1]];
  const times = [1.5, 2, 1.8];
  const tr = minimumSnapTrajectory(wps, times);

  it("passes the waypoints, starts and ends at rest", () => {
    let t = 0;
    for (let i = 0; i < wps.length; i++) {
      expect(maxDiff(tr.evaluate(t), wps[i])).toBeLessThan(1e-9);
      if (i < times.length) t += times[i];
    }
    for (const k of [1, 2, 3]) {
      expect(maxDiff(tr.evaluate(0, k), [0, 0, 0])).toBeLessThan(1e-9);
      expect(maxDiff(tr.evaluate(tr.duration, k), [0, 0, 0])).toBeLessThan(1e-9);
    }
    expect(tr.duration).toBeCloseTo(5.3, 12);
  });

  it("is C⁴ by construction and C⁶ at the knots as minimum-snap optimality requires", () => {
    let tk = 0;
    for (let s = 0; s < times.length - 1; s++) {
      tk += times[s];
      for (let k = 1; k <= 6; k++) {
        const a = tr.coeffs.map((ax) => {
          const c = ax[s];
          let v = 0;
          for (let i = k; i < 8; i++) {
            let f = 1;
            for (let j = 0; j < k; j++) f *= i - j;
            v += f * Math.pow(times[s], i - k) * c[i];
          }
          return v;
        });
        const b = tr.coeffs.map((ax) => {
          let f = 1;
          for (let j = 1; j <= k; j++) f *= j;
          return f * ax[s + 1][k];
        });
        const scale = Math.max(1, ...a.map(Math.abs));
        expect(maxDiff(a, b) / scale).toBeLessThan(1e-6);
      }
    }
    expect(tk).toBeCloseTo(3.5, 12);
  });

  it("rejects bad input and clamps evaluation outside [0, T]", () => {
    expect(() => minimumSnapTrajectory([[0, 0]], [])).toThrow();
    expect(maxDiff(tr.evaluate(-1), wps[0])).toBeLessThan(1e-9);
    expect(maxDiff(tr.evaluate(99), wps[3])).toBeLessThan(1e-9);
  });

  it("the geometric controller tracks the min-snap trajectory within 10 cm", () => {
    let x = quadInitialState({ p: wps[0] });
    let maxErr = 0;
    for (let k = 0; k <= 5300; k++) {
      const t = k * 1e-3;
      const ref = { p: tr.evaluate(t), v: tr.evaluate(t, 1), a: tr.evaluate(t, 2), yaw: 0 };
      maxErr = Math.max(maxErr, Math.hypot(x[0] - ref.p[0], x[1] - ref.p[1], x[2] - ref.p[2]));
      x = quadStep(P, x, geometricController(P, x, ref).omegaCmd, 1e-3);
    }
    expect(maxErr).toBeLessThan(0.1);
  });
});
