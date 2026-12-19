import { describe, expect, it } from "vitest";
import {
  chainDerivative, chainEEPosition, chainJacobian, computedTorqueControl, createPID, crba, dynamicNullspaceProjector, eeWallContactWrench,
  gainsFromNaturalFrequency, gravityTorques, hybridForcePositionControl, impedanceControl, operationalSpaceControl, operationalSpaceTerms,
  pdControl, pdGravityControl, pdLyapunov, planar2RModel, planar3RModel, simulate, slotineLiControl, spatial3DoFModel, staticHoldingTorque,
  step, taskCoordinates, twoLinkPointMassDynamics, twoLinkRegressor, withPayload, defaultTaskRows, aba,
} from "../../src/dyn";
import { isSPD, matMul, matVec, maxDiff, transpose } from "./helpers";

const P2 = { m1: 1, m2: 1, l1: 0.5, l2: 0.5 };

describe("gains", () => {
  it("ωn = 10, ζ = 1 → Kp = 100, Kd = 20 (T4.2 L1)", () => {
    expect(gainsFromNaturalFrequency(10, 1)).toEqual({ kp: 100, kd: 20 });
  });
});

describe("joint-space PD (T4.1)", () => {
  const model = planar2RModel(P2);
  const qDes = [0.4, 0.6];
  const settle = (ctrl: (q: ArrayLike<number>, qd: ArrayLike<number>) => number[]) => {
    const f = chainDerivative(model, { tau: (_t, q, qd) => ctrl(q, qd) });
    const r = simulate([0, 0, 0, 0], 6, 1e-3, f, { method: "rk4" });
    const x = r.x[r.x.length - 1];
    return Math.hypot(x[0] - qDes[0], x[1] - qDes[1]);
  };
  it("PD + gravity compensation → zero steady-state error; plain PD leaves an error", () => {
    const ePD = settle((q, qd) => pdControl(q, qd, qDes, 60, 15));
    const ePDg = settle((q, qd) => pdGravityControl(model, q, qd, qDes, 60, 15));
    expect(ePDg).toBeLessThan(1e-6);
    expect(ePD).toBeGreaterThan(0.05);
  });
  it("Lyapunov function V = ½q̇ᵀMq̇ + ½eᵀKp e decreases under PD+g", () => {
    const f = chainDerivative(model, { tau: (_t, q, qd) => pdGravityControl(model, q, qd, qDes, 60, 15) });
    let x = [0, 0, 0, 0];
    let V = pdLyapunov(model, [0, 0], [0, 0], qDes, 60);
    for (let k = 0; k < 3000; k++) {
      x = step(x, 1e-3, f, "rk4");
      const Vn = pdLyapunov(model, x.slice(0, 2), x.slice(2), qDes, 60);
      expect(Vn).toBeLessThanOrEqual(V + 1e-9);
      V = Vn;
    }
  });
  it("PID with anti-windup overshoots less than a wound-up PID under saturation (T4.1 L4)", () => {
    // plant ẋ = u, |u| ≤ 1, setpoint 5
    const runPid = (antiWindup: boolean) => {
      const pid = createPID({ kp: 2, ki: 1, kd: 0, ...(antiWindup ? { uMin: -1, uMax: 1 } : {}) });
      let x = 0;
      let peak = 0;
      for (let k = 0; k < 20000; k++) {
        const u = Math.max(-1, Math.min(1, pid.update(5 - x, 1e-3)));
        x += 1e-3 * u;
        peak = Math.max(peak, x);
      }
      return { peak, x, I: pid.integral };
    };
    const aw = runPid(true);
    const wu = runPid(false);
    expect(aw.peak - 5).toBeLessThan(0.1); // the PI zero alone gives a few % overshoot
    expect(aw.peak - 5).toBeLessThan(0.1 * (wu.peak - 5));
    expect(wu.peak - 5).toBeGreaterThan(1);
    expect(Math.abs(aw.x - 5)).toBeLessThan(1e-3);
    const p = createPID({ kp: 1, ki: 1, kd: 0.5, iMax: 0.2 });
    p.update(1, 0.1);
    for (let i = 0; i < 10; i++) p.update(1, 0.1);
    expect(p.integral).toBeCloseTo(0.2, 12);
    expect(p.update(1, 0.1, 2)).toBeCloseTo(1 + 0.2 + 1, 12);
    p.reset();
    expect(p.integral).toBe(0);
  });
});

describe("computed-torque control (T4.2)", () => {
  it("Kp = 100, Kd = 20 gives the critically damped error e(t) = e0 (1 + ωt) e^{−ωt}", () => {
    const model = spatial3DoFModel();
    const qDes = [0.5, 0.3, -0.4];
    const q0 = [0.2, 0.5, -0.1];
    const f = chainDerivative(model, { tau: (_t, q, qd) => computedTorqueControl(model, q, qd, { q: qDes }, 100, 20) });
    const r = simulate([...q0, 0, 0, 0], 1.5, 1e-3, f, { method: "rk4" });
    const w = 10;
    for (let k = 0; k < r.t.length; k += 10) {
      const t = r.t[k];
      for (let i = 0; i < 3; i++) {
        const e0 = qDes[i] - q0[i];
        const ea = e0 * (1 + w * t) * Math.exp(-w * t);
        const e = qDes[i] - r.x[k][i];
        expect(Math.abs(e - ea)).toBeLessThan(1e-6);
        expect(Math.sign(e) === Math.sign(e0) || Math.abs(e) < 1e-9).toBe(true); // no overshoot
      }
    }
  });
  it("tracks a moving reference and degrades with a wrong payload model", () => {
    const real = withPayload(spatial3DoFModel(), 1.0);
    const nominal = spatial3DoFModel();
    const ref = (t: number) => ({ q: [0.5 * Math.sin(t), 0.3 + 0.3 * Math.sin(2 * t), -0.5], qd: [0.5 * Math.cos(t), 0.6 * Math.cos(2 * t), 0], qdd: [-0.5 * Math.sin(t), -1.2 * Math.sin(2 * t), 0] });
    const rms = (ctrlModel: typeof nominal) => {
      const f = chainDerivative(real, { tau: (t, q, qd) => computedTorqueControl(ctrlModel, q, qd, ref(t), 100, 20) });
      const r = simulate([0, 0.3, -0.5, 0.5, 0.6, 0], 4, 1e-3, f, { method: "rk4" });
      let s = 0;
      r.x.forEach((x, k) => (s += (x[1] - ref(r.t[k]).q[1]) ** 2));
      return Math.sqrt(s / r.x.length);
    };
    expect(rms(real)).toBeLessThan(1e-6);
    expect(rms(nominal)).toBeGreaterThan(1e-3);
  });
});

describe("static load (T3.4 L1)", () => {
  it("2R holding a 1 kg payload: τ = g(q) − Jᵀ F_ext", () => {
    const model = planar2RModel(P2);
    const q = [0.3, 0.8];
    const F = [0, -9.81, 0]; // payload weight acting on the robot
    const tau = staticHoldingTorque(model, q, F);
    const cf = twoLinkPointMassDynamics({ ...P2, m2: P2.m2 + 1 }, q, [0, 0]);
    expect(maxDiff(tau, cf.g)).toBeLessThan(1e-12);
    // the arm with this torque and the external force stays at rest
    expect(maxDiff(aba(model, q, [0, 0], tau, { fExt: F }), [0, 0])).toBeLessThan(1e-12);
  });
});

describe("operational-space control (T4.3)", () => {
  it("Λ = (J M⁻¹ Jᵀ)⁻¹ and the dynamically consistent null space produces no task acceleration", () => {
    const model = planar3RModel();
    const q = [0.3, 0.7, -0.4];
    const T = operationalSpaceTerms(model, q, [0, 0, 0]);
    const M = crba(model, q);
    const prod = matMul(matMul(T.J, T.Minv), transpose(T.J));
    expect(maxDiff(matMul(T.Lambda, prod), [[1, 0], [0, 1]])).toBeLessThan(1e-10);
    expect(isSPD(T.Lambda)).toBe(true);
    expect(maxDiff(matMul(M, T.Minv), [[1, 0, 0], [0, 1, 0], [0, 0, 1]])).toBeLessThan(1e-10);
    const N = dynamicNullspaceProjector(model, q);
    const tau0 = [1, -2, 0.5];
    const acc = matVec(matMul(T.J, T.Minv), matVec(N, tau0));
    expect(Math.hypot(...acc)).toBeLessThan(1e-10);
  });

  it("tracks an EE circle with error < 5 mm on a 3-DoF arm, null-space posture active", () => {
    const model = planar3RModel();
    const c = [0.6, 0.3];
    const rad = 0.1;
    const w = 2;
    const ref = (t: number) => ({
      x: [c[0] + rad * Math.cos(w * t), c[1] + rad * Math.sin(w * t)],
      xd: [-rad * w * Math.sin(w * t), rad * w * Math.cos(w * t)],
      xdd: [-rad * w * w * Math.cos(w * t), -rad * w * w * Math.sin(w * t)],
    });
    // start on the circle at a consistent configuration
    let q = [0.2, 0.9, 0.6];
    for (let it = 0; it < 200; it++) {
      const e = ref(0).x.map((v, i) => v - taskCoordinates(model, q)[i]);
      const J = chainJacobian(model, q).slice(0, 2);
      const JJt = matMul(J, transpose(J));
      const det = JJt[0][0] * JJt[1][1] - JJt[0][1] * JJt[1][0];
      const y = [(JJt[1][1] * e[0] - JJt[0][1] * e[1]) / det, (-JJt[1][0] * e[0] + JJt[0][0] * e[1]) / det];
      q = q.map((v, i) => v + J[0][i] * y[0] + J[1][i] * y[1]);
    }
    const J0 = chainJacobian(model, q).slice(0, 2);
    const JJt0 = matMul(J0, transpose(J0));
    const det0 = JJt0[0][0] * JJt0[1][1] - JJt0[0][1] * JJt0[1][0];
    const xd0 = ref(0).xd;
    const y0 = [(JJt0[1][1] * xd0[0] - JJt0[0][1] * xd0[1]) / det0, (-JJt0[1][0] * xd0[0] + JJt0[0][0] * xd0[1]) / det0];
    const qd0 = q.map((_, i) => J0[0][i] * y0[0] + J0[1][i] * y0[1]);
    const posture = { q: q.slice(), kp: 20, kd: 5 };
    const f = chainDerivative(model, { tau: (t, qq, qqd) => operationalSpaceControl(model, qq, qqd, ref(t), { kp: 400, kd: 40, posture }) });
    const r = simulate([...q, ...qd0], 2 * Math.PI, 1e-3, f, { method: "rk4" });
    let maxErr = 0;
    r.x.forEach((x, k) => {
      const p = chainEEPosition(model, x.slice(0, 3));
      const rf = ref(r.t[k]).x;
      maxErr = Math.max(maxErr, Math.hypot(p[0] - rf[0], p[1] - rf[1]));
    });
    expect(maxErr).toBeLessThan(0.005);
    expect(defaultTaskRows(spatial3DoFModel())).toEqual([0, 1, 2]);
  });

  it("regulates position + orientation rows (planar angle row; spatial rotation target)", () => {
    const model = planar3RModel();
    const target = [0.55, 0.35, 0.3];
    const rows = [0, 1, 5];
    const f = chainDerivative(model, { tau: (_t, q, qd) => operationalSpaceControl(model, q, qd, { x: target }, { rows, kp: 100, kd: 20 }) });
    const r = simulate([0.3, 0.8, -0.5, 0, 0, 0], 3, 1e-3, f, { method: "rk4" });
    const xf = r.x[r.x.length - 1];
    expect(maxDiff(taskCoordinates(model, xf.slice(0, 3), rows), target)).toBeLessThan(1e-4);
    // spatial arm: regulate position (3 rows) with a rotation reference ignored for position rows
    const sm = spatial3DoFModel();
    const tgt = [0.35, 0.15, 0.45];
    const f2 = chainDerivative(sm, { tau: (_t, q, qd) => operationalSpaceControl(sm, q, qd, { x: tgt, R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }, { kp: 100, kd: 20 }) });
    const r2 = simulate([0.2, 0.3, 0.8, 0, 0, 0], 3, 1e-3, f2, { method: "rk4" });
    expect(maxDiff(chainEEPosition(sm, r2.x[r2.x.length - 1].slice(0, 3)), tgt)).toBeLessThan(1e-4);
  });
});

describe("impedance and hybrid force control (T4.4)", () => {
  it("impedance: steady deflection under an external force equals F/K", () => {
    const model = planar2RModel(P2);
    const q0 = [0.3, 1.2];
    const x0 = chainEEPosition(model, q0).slice(0, 2);
    const K = 200;
    const Fext = [5, -3, 0, 0, 0, 0];
    const f = chainDerivative(model, { tau: (_t, q, qd) => impedanceControl(model, q, qd, { x: x0 }, K, 30), fExt: Fext });
    const r = simulate([...q0, 0, 0], 5, 1e-3, f, { method: "rk4" });
    const p = chainEEPosition(model, r.x[r.x.length - 1].slice(0, 2));
    expect(Math.abs(p[0] - x0[0] - 5 / K)).toBeLessThan(1e-5);
    expect(Math.abs(p[1] - x0[1] + 3 / K)).toBeLessThan(1e-5);
  });

  it("hybrid force/position: presses a wall with 10 N ± 1 N while sliding along it", () => {
    const model = planar3RModel();
    const wallX = 0.65;
    const wall = { normal: [-1, 0, 0], point: [wallX, 0, 0] };
    const contact = { k: 5000, d: 50, mu: 0.2, vEps: 1e-3 };
    const n = [1, 0]; // robot pushes along +x
    let lastF = 0;
    const ref = (t: number) => ({ x: [wallX, 0.2 - 0.05 * t], xd: [0, -0.05] });
    const tauFn = (t: number, q: ArrayLike<number>, qd: ArrayLike<number>) =>
      hybridForcePositionControl(model, q, qd, ref(t), { normal: n, forceDes: 10, forceMeasured: lastF, kf: 0.5, kp: 200, kd: 30, kdNormal: 20 });
    const fExt = (_t: number, q: ArrayLike<number>, qd: ArrayLike<number>) => {
      const c = eeWallContactWrench(model, q, qd, wall, contact);
      lastF = c.normalForce;
      return c.wrench;
    };
    const f = chainDerivative(model, { tau: tauFn, fExt });
    // start just touching the wall
    let q = [0.2, 0.9, 0.5];
    for (let it = 0; it < 200; it++) {
      const p = chainEEPosition(model, q);
      const e = [wallX - p[0], 0.2 - p[1]];
      const J = chainJacobian(model, q).slice(0, 2);
      q = q.map((v, i) => v + 0.5 * (J[0][i] * e[0] + J[1][i] * e[1]));
    }
    let x = [...q, 0, 0, 0];
    const forces: number[] = [];
    const ys: number[] = [];
    for (let k = 0; k < 4000; k++) {
      x = step(x, 1e-3, f, "rk4", k * 1e-3);
      if (k * 1e-3 >= 1) {
        forces.push(eeWallContactWrench(model, x.slice(0, 3), x.slice(3), wall, contact).normalForce);
        ys.push(chainEEPosition(model, x.slice(0, 3))[1]);
      }
    }
    const within = forces.filter((v) => Math.abs(v - 10) <= 1).length / forces.length;
    expect(within).toBe(1);
    expect(ys[0] - ys[ys.length - 1]).toBeGreaterThan(0.12); // it slid ~15 cm
  });
});

describe("adaptive control (Slotine–Li, T4.2 L4)", () => {
  it("regressor reproduces M q̈_r + C q̇_r + g", () => {
    const p = { ...P2, m2: 1.7 };
    const q = [0.3, -0.8];
    const qd = [0.5, 1.2];
    const qdr = [0.2, -0.4];
    const qddr = [1.1, 0.3];
    const Y = twoLinkRegressor(p.l1, p.l2, q, qd, qdr, qddr);
    const cf = twoLinkPointMassDynamics(p, q, qd);
    const h = p.m2 * p.l1 * p.l2 * Math.sin(q[1]);
    const C = [[-h * qd[1], -h * (qd[0] + qd[1])], [h * qd[0], 0]];
    const lhs = matVec(cf.M, qddr).map((v, i) => v + matVec(C, qdr)[i] + cf.g[i]);
    expect(maxDiff(matVec(Y, [p.m1, p.m2]), lhs)).toBeLessThan(1e-12);
    // C q̇ equals the Coriolis vector b
    expect(maxDiff(matVec(C, qd), cf.b)).toBeLessThan(1e-12);
  });

  it("recovers tracking with an unknown 1 kg payload", () => {
    const real = withPayload(planar2RModel(P2), 1);
    const ref = (t: number) => ({ q: [0.5 * Math.sin(t), 0.8 + 0.5 * Math.cos(1.3 * t)], qd: [0.5 * Math.cos(t), -0.65 * Math.sin(1.3 * t)], qdd: [-0.5 * Math.sin(t), -0.845 * Math.cos(1.3 * t)] });
    const run = (gamma: number) => {
      let x = [0, 1.3, 0.5, 0];
      let th = [P2.m1, P2.m2];
      let sse = 0;
      let cnt = 0;
      const dt = 1e-3;
      for (let k = 0; k < 30000; k++) {
        const t = k * dt;
        const c = slotineLiControl(P2, x.slice(0, 2), x.slice(2), ref(t), th, { lambda: 5, kd: 5, gamma });
        x = step(x, dt, chainDerivative(real, { tau: c.tau }), "rk4", t);
        th = th.map((v, i) => v + dt * c.thetaDot[i]);
        if (t > 25) {
          const r = ref(t + dt).q;
          sse += (x[0] - r[0]) ** 2 + (x[1] - r[1]) ** 2;
          cnt++;
        }
      }
      return { rms: Math.sqrt(sse / cnt), th };
    };
    const fixed = run(0);
    const adapt = run(2);
    expect(adapt.rms).toBeLessThan(0.2 * fixed.rms);
    expect(Math.abs(adapt.th[1] - (P2.m2 + 1))).toBeLessThan(0.1);
  });
});

void gravityTorques;
