import { describe, expect, it } from "vitest";
import {
  chainDerivative, chainLeapfrogStep, chainSymplecticEulerStep, type ChainModel, doublePendulumModel, jointFrictionTorque, jointLimitTorque, simulate, singlePendulumModel, spatial3DoFModel,
  step, totalEnergy, potentialEnergy, type Derivative,
} from "../../src/dyn";

// analytic pendulum: q̈ = −(g/l) sin q, E = ½ l² q̇² − g l cos q (unit mass)
const g = 9.81;
const l = 1;
const pend: Derivative = (x, _t, out) => {
  out[0] = x[1];
  out[1] = -(g / l) * Math.sin(x[0]);
};
const E = (x: number[]) => 0.5 * l * l * x[1] * x[1] - g * l * Math.cos(x[0]);

function run(method: "euler" | "semi-implicit" | "rk4", dt: number, T: number) {
  let x = [1, 0];
  const es: number[] = [E(x)];
  const n = Math.round(T / dt);
  for (let k = 0; k < n; k++) {
    x = step(x, dt, pend, method);
    es.push(E(x));
  }
  return es;
}

describe("integrators on a pendulum (T3.5)", () => {
  it("explicit Euler gains energy", () => {
    const es = run("euler", 1e-3, 20);
    expect(es[es.length - 1] - es[0]).toBeGreaterThan(0.05);
    // monotone growth sampled per second
    for (let k = 1000; k < es.length; k += 1000) expect(es[k]).toBeGreaterThan(es[k - 1000]);
  });
  it("semi-implicit Euler keeps the energy bounded (no drift)", () => {
    const es = run("semi-implicit", 1e-3, 100);
    const e0 = es[0];
    const dev = es.map((e) => Math.abs(e - e0));
    expect(Math.max(...dev)).toBeLessThan(0.01);
    // the late window is no worse than the early window → no secular drift
    const early = Math.max(...dev.slice(0, 10000));
    const late = Math.max(...dev.slice(dev.length - 10000));
    expect(late).toBeLessThan(1.1 * early);
  });
  it("RK4 drift is tiny", () => {
    const es = run("rk4", 1e-2, 20);
    expect(Math.abs(es[es.length - 1] - es[0])).toBeLessThan(1e-6);
  });
  it("step accepts a derivative that returns a new array and writes into out", () => {
    const f: Derivative = (x) => [x[1], -x[0]];
    const out = new Float64Array(2);
    const r = step([1, 0], 0.1, f, "rk4", 0, out);
    expect(r).toBe(out);
    expect(out[0]).toBeCloseTo(Math.cos(0.1), 8);
  });
});

describe("chain simulation", () => {
  function maxDrift(model: ChainModel, q0: number[], v0: number[], qRest: number[], stepper: typeof chainSymplecticEulerStep, T = 20, dt = 1e-3) {
    let q = q0.slice();
    let v = v0.slice();
    const E0 = totalEnergy(model, q, v);
    // drift relative to the energy available above the lowest rest configuration
    const avail = E0 - potentialEnergy(model, qRest);
    let mx = 0;
    const steps = Math.round(T / dt);
    for (let k = 0; k < steps; k++) {
      ({ q, qd: v } = stepper(model, q, v, dt));
      mx = Math.max(mx, Math.abs(totalEnergy(model, q, v) - E0));
    }
    return mx / avail;
  }

  it("double pendulum, symplectic Euler at dt = 1 ms over 20 s: energy drift < 0.5% (Project 3)", () => {
    const m = doublePendulumModel({ m1: 1, m2: 1, l1: 0.5, l2: 0.5 });
    expect(maxDrift(m, [1.2, -0.6], [0, 0], [0, 0], chainSymplecticEulerStep)).toBeLessThan(0.005);
  });

  it("3-DoF spatial arm released under gravity, symplectic Euler at dt = 1 ms over 20 s: drift < 0.5% (Project 3)", () => {
    const m = spatial3DoFModel();
    expect(maxDrift(m, [0.3, 0.2, 0.5], [0, 0, 0], [0, Math.PI / 2, 0], chainSymplecticEulerStep)).toBeLessThan(0.005);
  });

  it("3-DoF arm with a spinning base: leapfrog (2nd order) keeps drift < 0.5% where symplectic Euler is ~1–2%", () => {
    const m = spatial3DoFModel();
    const se = maxDrift(m, [0.3, -0.4, 1.5], [0.5, 0, 0], [0, Math.PI / 2, 0], chainSymplecticEulerStep, 5);
    const lf = maxDrift(m, [0.3, -0.4, 1.5], [0.5, 0, 0], [0, Math.PI / 2, 0], chainLeapfrogStep, 5);
    expect(lf).toBeLessThan(0.005);
    expect(lf).toBeLessThan(se);
  });

  it("velocity-form semi-implicit Euler (generic step) is not symplectic for M(q): it drifts more than the momentum form", () => {
    const m = doublePendulumModel({ m1: 1, m2: 1, l1: 0.5, l2: 0.5 });
    const f = chainDerivative(m);
    const E0 = totalEnergy(m, [1.2, -0.6], [0, 0]);
    let mx = 0;
    simulate([1.2, -0.6, 0, 0], 20, 1e-3, f, {
      method: "semi-implicit",
      onSample: (_t, x) => void (mx = Math.max(mx, Math.abs(totalEnergy(m, x.slice(0, 2), x.slice(2)) - E0))),
    });
    const vel = mx / (E0 - potentialEnergy(m, [0, 0]));
    expect(vel).toBeGreaterThan(maxDrift(m, [1.2, -0.6], [0, 0], [0, 0], chainSymplecticEulerStep));
  });

  it("simulate supports sub-steps, early stop and a post hook", () => {
    let posts = 0;
    const r = simulate([1, 0], 1, 0.01, pend, { substeps: 4, onSample: (t) => t > 0.5, post: () => posts++ });
    expect(r.t[r.t.length - 1]).toBeGreaterThan(0.5);
    expect(r.t[r.t.length - 1]).toBeLessThan(0.52);
    expect(posts).toBe(4 * (r.t.length - 1));
  });

  it("joint friction dissipates energy and penalty limits hold the joint near its limit (T3.5 L3)", () => {
    const base = singlePendulumModel();
    const model = { ...base, joints: [{ ...base.joints[0], damping: 0.2, coulomb: 0.1, lower: -0.5, upper: 0.5 }] };
    const fr = chainDerivative(model, { friction: true });
    const r = simulate([1, 0], 10, 1e-3, fr, { method: "rk4" });
    const Es = r.x.map((x) => totalEnergy(model, [x[0]], [x[1]]));
    expect(Es[Es.length - 1]).toBeLessThan(Es[0] - 1);
    const lim = chainDerivative(model, { limits: { k: 2000, d: 20 } });
    const r2 = simulate([0.4, 3], 2, 1e-4, lim, { method: "semi-implicit" });
    expect(Math.max(...r2.x.map((x) => x[0]))).toBeLessThan(0.6);
    const lim2 = chainDerivative(model, { limits: true, tau: () => [0], fExt: () => undefined });
    const r3 = simulate([-0.4, -3], 1, 1e-4, lim2, { method: "semi-implicit" });
    expect(Math.min(...r3.x.map((x) => x[0]))).toBeGreaterThan(-0.8);
    expect(jointFrictionTorque(1, 0.5, 0.2)).toBeCloseTo(-0.7, 6);
    expect(jointLimitTorque(0, 0, -1, 1)).toBe(0);
    expect(jointLimitTorque(1.1, 1, -1, 1, 100, 10)).toBeCloseTo(-20, 12);
    expect(jointLimitTorque(-1.1, -1, -1, 1, 100, 10)).toBeCloseTo(20, 12);
  });
});
