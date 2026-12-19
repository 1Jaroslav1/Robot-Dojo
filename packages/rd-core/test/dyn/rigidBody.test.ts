import { describe, expect, it } from "vitest";
import {
  angularMomentumWorld, dynSkew, eulerAngularAcceleration, inertiaBox, inertiaCombine, inertiaCylinder, inertiaRodCenter,
  inertiaRodEnd, inertiaRotate, inertiaShift, inertiaSphere, newtonEulerWrench, rigidBodyAttitudeDerivative, rotationalEnergy,
  simulateTHandle, tHandleInertia,
} from "../../src/dyn";
import { maxDiff } from "./helpers";

describe("inertia tensors", () => {
  it("rod about its end is mL²/3 (T3.1 L1)", () => {
    const m = 2, L = 0.9;
    expect(inertiaRodEnd(m, L, "x")[1][1]).toBeCloseTo((m * L * L) / 3, 14);
    expect(inertiaRodEnd(m, L, "z")[0][0]).toBeCloseTo((m * L * L) / 3, 14);
    expect(inertiaRodEnd(m, L, "y")[2][2]).toBeCloseTo((m * L * L) / 3, 14);
    // parallel-axis shift of the centre value gives the same result
    expect(maxDiff(inertiaShift(inertiaRodCenter(m, L, "x"), m, [L / 2, 0, 0]), inertiaRodEnd(m, L, "x"))).toBeLessThan(1e-15);
    expect(maxDiff(inertiaShift(inertiaRodCenter(m, L, "y"), m, [0, -L / 2, 0]), inertiaRodEnd(m, L, "y"))).toBeLessThan(1e-15);
  });

  it("box, cylinder, sphere closed forms", () => {
    const B = inertiaBox(12, 1, 2, 3);
    expect([B[0][0], B[1][1], B[2][2]]).toEqual([13, 10, 5]);
    const C = inertiaCylinder(2, 0.5, 1);
    expect(C[2][2]).toBeCloseTo(0.25, 15);
    expect(C[0][0]).toBeCloseTo((2 * (3 * 0.25 + 1)) / 12, 15);
    expect(inertiaSphere(5, 2)[1][1]).toBeCloseTo(8, 15);
    expect(inertiaRodCenter(3, 2, "z")[2][2]).toBe(0);
  });

  it("rotation I_A = C I_B Cᵀ preserves the trace and swaps axes for 90°", () => {
    const I = inertiaBox(12, 1, 2, 3);
    const Rz90 = [[0, -1, 0], [1, 0, 0], [0, 0, 1]];
    const IA = inertiaRotate(I, Rz90);
    expect(IA[0][0]).toBeCloseTo(10, 14);
    expect(IA[1][1]).toBeCloseTo(13, 14);
    const a = 0.7;
    const R = [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
    const IR = inertiaRotate(I, R);
    expect(IR[0][0] + IR[1][1] + IR[2][2]).toBeCloseTo(28, 12);
    expect(IR[1][2]).toBeCloseTo(IR[2][1], 14);
    expect(Math.abs(IR[1][2])).toBeGreaterThan(0.1);
  });

  it("combines bodies about the joint COM", () => {
    const r = inertiaCombine([
      { m: 1, com: [-1, 0, 0], I: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] },
      { m: 1, com: [1, 0, 0], I: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] },
    ]);
    expect(r.m).toBe(2);
    expect(r.com).toEqual([0, 0, 0]);
    expect(r.I[1][1]).toBeCloseTo(2, 15);
    expect(r.I[0][0]).toBeCloseTo(0, 15);
  });
});

describe("Newton–Euler single body", () => {
  it("gyroscopic term ω × Iω and Euler's equation agree", () => {
    const I = inertiaBox(3, 0.2, 0.5, 0.9);
    const w = [1.2, -0.4, 2.5];
    const wd = eulerAngularAcceleration(I, w, [0.1, 0.2, -0.3]);
    const ne = newtonEulerWrench(3, I, [1, 2, 3], w, wd);
    expect(maxDiff(ne.torque, [0.1, 0.2, -0.3])).toBeLessThan(1e-12);
    expect(ne.force).toEqual([3, 6, 9]);
    // spin about a principal axis: no gyroscopic torque
    expect(maxDiff(eulerAngularAcceleration(I, [0, 0, 5]), [0, 0, 0])).toBeLessThan(1e-12);
    expect(dynSkew([1, 2, 3])[0][1]).toBe(-3);
  });

  it("attitude derivative is consistent with momentum conservation", () => {
    const I = inertiaBox(1, 0.1, 0.3, 0.5);
    const x = [Math.cos(0.3), Math.sin(0.3), 0, 0, 0.4, 3, -0.2];
    const d = rigidBodyAttitudeDerivative(I, x);
    const h = 1e-6;
    const xp = x.map((v, i) => v + h * d[i]);
    const xm = x.map((v, i) => v - h * d[i]);
    const Lp = angularMomentumWorld(I, xp);
    const Lm = angularMomentumWorld(I, xm);
    expect(maxDiff(Lp, Lm) / (2 * h)).toBeLessThan(1e-6);
  });
});

describe("T-handle (Dzhanibekov effect)", () => {
  it("intermediate axis is the handle direction for the default T-handle", () => {
    const t = tHandleInertia();
    expect(t.intermediateAxis).toBe(1);
    expect(t.I[0][0]).toBeLessThan(t.I[1][1]);
    expect(t.I[1][1]).toBeLessThan(t.I[2][2]);
    expect(Math.abs(t.I[0][1])).toBeLessThan(1e-15);
  });

  it("flips and conserves |L| and energy with RK4 (T3.1 L3–L4)", () => {
    const r = simulateTHandle({ duration: 10, dt: 1e-3, spin: 10, perturbation: 0.01 });
    const w = r.omegaIntermediate;
    let flips = 0;
    for (let i = 1; i < w.length; i++) if (Math.sign(w[i]) !== Math.sign(w[i - 1])) flips++;
    expect(flips).toBeGreaterThanOrEqual(2);
    expect(Math.min(...w)).toBeLessThan(-9);
    const L0 = r.Lnorm[0];
    const E0 = r.energy[0];
    for (let i = 0; i < r.t.length; i++) {
      expect(Math.abs(r.Lnorm[i] - L0) / L0).toBeLessThan(1e-6);
      expect(Math.abs(r.energy[i] - E0) / E0).toBeLessThan(1e-6);
    }
    // explicit Euler drifts far more
    const e = simulateTHandle({ duration: 10, dt: 1e-3, method: "euler" });
    expect(Math.abs(e.energy[e.energy.length - 1] - E0) / E0).toBeGreaterThan(1e-3);
    expect(rotationalEnergy(tHandleInertia().I, [0, 10, 0])).toBeCloseTo(E0, 3);
  });
});
