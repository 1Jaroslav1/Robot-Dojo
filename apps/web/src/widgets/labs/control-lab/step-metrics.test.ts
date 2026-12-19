import { describe, expect, it } from "vitest";
import { StepRecorder, stepMetrics } from "./step-metrics";

/** Underdamped 2nd-order step response, unit step: y = 1 − e^{−ζωt}(cos ωd t + ζ/√(1−ζ²) sin ωd t). */
function secondOrder(zeta: number, wn: number, T = 6, dt = 0.001, gain = 1) {
  const wd = wn * Math.sqrt(1 - zeta * zeta);
  const t: number[] = [];
  const y: number[] = [];
  for (let k = 0; k * dt <= T; k++) {
    const tt = k * dt;
    t.push(tt);
    y.push(gain * (1 - Math.exp(-zeta * wn * tt) * (Math.cos(wd * tt) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * tt))));
  }
  return { t, y };
}

describe("stepMetrics", () => {
  it("matches the analytic overshoot and 2 % settling time of a second-order system", () => {
    const zeta = 0.3;
    const wn = 10;
    const { t, y } = secondOrder(zeta, wn);
    const m = stepMetrics(t, y, 0, 1);
    const mp = 100 * Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta));
    expect(m.overshootPct).toBeCloseTo(mp, 1);
    // classic estimate 4/(ζωn) = 1.33 s; the exact envelope crossing is a bit earlier
    expect(m.settlingTime).toBeGreaterThan(0.9);
    expect(m.settlingTime).toBeLessThan(1.4);
    expect(m.settled).toBe(true);
    expect(Math.abs(m.steadyStateError)).toBeLessThan(1e-3);
  });

  it("reports the steady-state error of a response that settles short of the reference", () => {
    const { t, y } = secondOrder(0.7, 8, 5, 0.001, 0.8);
    const m = stepMetrics(t, y, 0, 1);
    expect(m.steadyStateError).toBeCloseTo(0.2, 3);
    expect(m.overshootPct).toBeLessThan(5);
  });

  it("works for downward steps and flags a still-moving response as not settled", () => {
    const t = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
    const y = [1, 0.8, 0.6, 0.4, 0.2, 0];
    const m = stepMetrics(t, y, 1, 0, { tailWindow: 0.2 });
    expect(m.settled).toBe(false);
    expect(Number.isNaN(m.settlingTime)).toBe(true);
  });
});

describe("StepRecorder", () => {
  it("records per coordinate from the step start", () => {
    const rec = new StepRecorder();
    rec.start(2, [0, 1], [1, 1]);
    for (let k = 1; k <= 1000; k++) rec.push(2 + k * 0.001, [1, 1]);
    const [a, b] = rec.results();
    expect(a.steadyStateError).toBeCloseTo(0);
    expect(b.overshootPct).toBe(0);
    expect(rec.elapsed).toBeCloseTo(1);
  });
});
