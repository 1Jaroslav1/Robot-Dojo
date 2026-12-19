import { describe, expect, it } from "vitest";
import {
  aba, cartPoleModel, chainComJacobians, chainDof, chainEEBiasAcceleration, chainEEPosition, chainEEVelocity, chainJacobian, chainKinematics,
  coriolisCentrifugal, coriolisMatrix, crba, doublePendulumModel, forwardDynamicsMinv, gravityProjectedNE, gravityTorques,
  kineticEnergy, massMatrixDot, massMatrixFromRNEA, massMatrixPartials, massMatrixProjectedNE, nonlinearEffects, pandaModel,
  PANDA_READY_Q, planar2RModel, planar3RModel, potentialEnergy, rnea, singlePendulumModel, spatial3DoFModel, totalEnergy,
  twoLinkPointMassDynamics, withPayload, type ChainModel,
} from "../../src/dyn";
import fixtures from "../fixtures/dyn/lagrange.json";
import { isSPD, matVec, maxDiff, randVec, rng, transpose } from "./helpers";

const P2 = { m1: 1.3, m2: 0.7, l1: 0.9, l2: 0.6 };
const models: ChainModel[] = [
  planar2RModel(P2),
  doublePendulumModel(),
  planar3RModel(),
  spatial3DoFModel(),
  cartPoleModel(),
  pandaModel(),
];

describe("2R mass matrix: closed form = projected N–E = CRBA = RNEA unit accelerations (T3.2, T3.3 L1)", () => {
  const model = planar2RModel(P2);
  const r = rng(1);
  it("agree to 1e-9 on random states", () => {
    for (let k = 0; k < 50; k++) {
      const q = randVec(r, 2, Math.PI);
      const qd = randVec(r, 2, 3);
      const cf = twoLinkPointMassDynamics(P2, q, qd);
      expect(maxDiff(cf.M, massMatrixProjectedNE(model, q))).toBeLessThan(1e-9);
      expect(maxDiff(cf.M, crba(model, q))).toBeLessThan(1e-9);
      expect(maxDiff(cf.M, massMatrixFromRNEA(model, q))).toBeLessThan(1e-9);
      const h = nonlinearEffects(model, q, qd);
      expect(maxDiff(h, cf.b.map((b, i) => b + cf.g[i]))).toBeLessThan(1e-9);
      expect(maxDiff(coriolisCentrifugal(model, q, qd), cf.b)).toBeLessThan(1e-9);
      expect(maxDiff(gravityTorques(model, q), cf.g)).toBeLessThan(1e-9);
    }
  });
});

describe("RNEA / CRBA match the sympy Euler–Lagrange reference (fixtures)", () => {
  const fx = fixtures as Record<string, { params: Record<string, unknown>; samples: { q: number[]; qd: number[]; qdd: number[]; M: number[][]; h: number[]; tau: number[] }[] }>;
  const build: Record<string, ChainModel> = {
    planar2R: planar2RModel(fx.planar2R.params as never),
    planar3R: planar3RModel(fx.planar3R.params as never),
    cartPole: cartPoleModel(fx.cartPole.params as never),
    spatial3: spatial3DoFModel(fx.spatial3.params as never),
  };
  for (const name of Object.keys(build)) {
    it(`${name}: τ, M, h to 1e-9`, () => {
      const m = build[name];
      for (const s of fx[name].samples) {
        expect(maxDiff(rnea(m, s.q, s.qd, s.qdd), s.tau)).toBeLessThan(1e-9);
        expect(maxDiff(crba(m, s.q), s.M)).toBeLessThan(1e-9);
        expect(maxDiff(nonlinearEffects(m, s.q, s.qd), s.h)).toBeLessThan(1e-9);
      }
    });
  }
});

describe("properties on every preset (incl. Panda)", () => {
  const r = rng(42);
  for (const model of models) {
    const n = chainDof(model);
    it(`${model.name}: CRBA symmetric PD, = projected N–E, = RNEA columns`, () => {
      for (let k = 0; k < 10; k++) {
        const q = randVec(r, n, 2);
        const M = crba(model, q);
        expect(maxDiff(M, transpose(M))).toBe(0);
        expect(isSPD(M)).toBe(true);
        expect(maxDiff(M, massMatrixProjectedNE(model, q))).toBeLessThan(1e-9);
        expect(maxDiff(M, massMatrixFromRNEA(model, q))).toBeLessThan(1e-9);
        expect(maxDiff(gravityProjectedNE(model, q), gravityTorques(model, q))).toBeLessThan(1e-9);
      }
    });
    it(`${model.name}: ABA = M⁻¹(τ − b − g) and RNEA(ABA) = τ`, () => {
      for (let k = 0; k < 10; k++) {
        const q = randVec(r, n, 2);
        const qd = randVec(r, n, 2);
        const tau = randVec(r, n, 5);
        const a1 = aba(model, q, qd, tau);
        const a2 = forwardDynamicsMinv(model, q, qd, tau);
        const scale = Math.max(1, ...a2.map(Math.abs));
        expect(maxDiff(a1, a2) / scale).toBeLessThan(1e-9);
        expect(maxDiff(rnea(model, q, qd, a1), tau)).toBeLessThan(1e-9);
        // with an EE wrench
        const F = randVec(r, 6, 3);
        const b1 = aba(model, q, qd, tau, { fExt: F });
        const b2 = forwardDynamicsMinv(model, q, qd, tau, { fExt: F });
        expect(maxDiff(b1, b2) / Math.max(1, ...b2.map(Math.abs))).toBeLessThan(1e-9);
      }
    });
    it(`${model.name}: Ṁ − 2C skew-symmetric, C q̇ = b, Ṁ matches finite differences`, () => {
      for (let k = 0; k < 5; k++) {
        const q = randVec(r, n, 2);
        const qd = randVec(r, n, 2);
        const Md = massMatrixDot(model, q, qd);
        const C = coriolisMatrix(model, q, qd);
        const N = Md.map((row, i) => row.map((v, j) => v - 2 * C[i][j]));
        expect(maxDiff(N, transpose(N).map((row) => row.map((v) => -v)))).toBeLessThan(1e-9);
        expect(maxDiff(matVec(C, qd), coriolisCentrifugal(model, q, qd))).toBeLessThan(1e-9);
        const h = 1e-6;
        const Mp = crba(model, q.map((v, i) => v + h * qd[i]));
        const Mm = crba(model, q.map((v, i) => v - h * qd[i]));
        const fd = Mp.map((row, i) => row.map((v, j) => (v - Mm[i][j]) / (2 * h)));
        expect(maxDiff(fd, Md)).toBeLessThan(1e-6);
      }
    });
    it(`${model.name}: RNEA with external wrench = RNEA − Jᵀ F; Jacobian and J̇q̇ match finite differences`, () => {
      const q = randVec(r, n, 2);
      const qd = randVec(r, n, 2);
      const qdd = randVec(r, n, 2);
      const F = randVec(r, 6, 4);
      const J = chainJacobian(model, q);
      const JtF = transpose(J).map((row) => row.reduce((s, v, i) => s + v * F[i], 0));
      expect(maxDiff(rnea(model, q, qd, qdd, { fExt: F }), rnea(model, q, qd, qdd).map((v, i) => v - JtF[i]))).toBeLessThan(1e-9);
      const h = 1e-6;
      for (let j = 0; j < n; j++) {
        const e = new Array(n).fill(0);
        e[j] = h;
        const pp = chainEEPosition(model, q.map((v, i) => v + e[i]));
        const pm = chainEEPosition(model, q.map((v, i) => v - e[i]));
        for (let k2 = 0; k2 < 3; k2++) expect(Math.abs((pp[k2] - pm[k2]) / (2 * h) - J[k2][j])).toBeLessThan(1e-7);
      }
      const Jp = chainJacobian(model, q.map((v, i) => v + h * qd[i]));
      const Jm = chainJacobian(model, q.map((v, i) => v - h * qd[i]));
      const fd = matVec(Jp, qd).map((v, i) => (v - matVec(Jm, qd)[i]) / (2 * h));
      expect(maxDiff(fd, chainEEBiasAcceleration(model, q, qd))).toBeLessThan(1e-6);
      expect(maxDiff(chainEEVelocity(model, q, qd), matVec(J, qd))).toBeLessThan(1e-12);
    });
    it(`${model.name}: energy T = ½q̇ᵀMq̇, g = ∂U/∂q, dE/dt = q̇ᵀτ`, () => {
      const q = randVec(r, n, 2);
      const qd = randVec(r, n, 2);
      const tau = randVec(r, n, 3);
      const M = crba(model, q);
      expect(Math.abs(kineticEnergy(model, q, qd) - 0.5 * qd.reduce((s, v, i) => s + v * matVec(M, qd)[i], 0))).toBeLessThan(1e-10);
      const h = 1e-6;
      const g = gravityTorques(model, q);
      for (let j = 0; j < n; j++) {
        const e = q.map((_, i) => (i === j ? h : 0));
        const dU = (potentialEnergy(model, q.map((v, i) => v + e[i])) - potentialEnergy(model, q.map((v, i) => v - e[i]))) / (2 * h);
        expect(Math.abs(dU - g[j])).toBeLessThan(1e-6);
      }
      const qdd = aba(model, q, qd, tau);
      const E1 = totalEnergy(model, q.map((v, i) => v + h * qd[i]), qd.map((v, i) => v + h * qdd[i]));
      const E0 = totalEnergy(model, q.map((v, i) => v - h * qd[i]), qd.map((v, i) => v - h * qdd[i]));
      const power = qd.reduce((s, v, i) => s + v * tau[i], 0);
      expect(Math.abs((E1 - E0) / (2 * h) - power)).toBeLessThan(1e-5);
    });
  }
});

describe("misc", () => {
  it("single pendulum: m l² q̈ + m g l sin q = τ (T3.2 L1)", () => {
    const m = singlePendulumModel({ m: 2, l: 0.8 });
    for (const q of [0.3, -1.2, 2.5]) {
      const tau = rnea(m, [q], [0.7], [1.1]);
      expect(tau[0]).toBeCloseTo(2 * 0.64 * 1.1 + 2 * 9.81 * 0.8 * Math.sin(q), 12);
    }
    expect(chainEEPosition(m, [0])[1]).toBeCloseTo(-0.8, 14);
  });

  it("kinematics, COM Jacobians and partials have consistent shapes", () => {
    const m = pandaModel();
    const k = chainKinematics(m, PANDA_READY_Q);
    expect(k.R.length).toBe(7);
    // Panda ready pose: flange roughly 0.3 m in front, 0.48 m high
    expect(k.eePos[0]).toBeGreaterThan(0.25);
    expect(k.eePos[2]).toBeGreaterThan(0.35);
    const { JS, JR } = chainComJacobians(m, PANDA_READY_Q);
    expect(JS.length).toBe(7);
    expect(JR[0][2][0]).toBeCloseTo(1, 14);
    expect(massMatrixPartials(m, PANDA_READY_Q)[0].length).toBe(7);
  });

  it("payload model = extra point mass at the EE", () => {
    const base = planar2RModel(P2);
    const pl = withPayload(base, 1);
    const q = [0.4, 0.9];
    const cf = twoLinkPointMassDynamics({ ...P2, m2: P2.m2 + 1 }, q, [0.3, -0.2]);
    expect(maxDiff(crba(pl, q), cf.M)).toBeLessThan(1e-12);
    expect(maxDiff(gravityTorques(pl, q), cf.g)).toBeLessThan(1e-12);
    // a distributed link too
    const p3 = withPayload(planar3RModel(), 0.5);
    expect(p3.links[2].mass).toBeCloseTo(1, 14);
    expect(isSPD(crba(p3, [0.1, 0.2, 0.3]))).toBe(true);
  });

  it("allocation-free calls write into the supplied buffers", () => {
    const m = pandaModel();
    const out = new Float64Array(7);
    const q = PANDA_READY_Q;
    const z = new Array(7).fill(0);
    const res = rnea(m, q, z, z, { out });
    expect(res).toBe(out);
    const o2 = new Float64Array(7);
    expect(aba(m, q, z, Array.from(out), { out: o2 })).toBe(o2);
    expect(maxDiff(o2, z)).toBeLessThan(1e-9);
    expect(forwardDynamicsMinv(m, q, z, Array.from(out)).every((v) => Math.abs(v) < 1e-9)).toBe(true);
  });
});
