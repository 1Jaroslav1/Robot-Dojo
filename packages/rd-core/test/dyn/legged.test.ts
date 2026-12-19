import { describe, expect, it } from "vitest";
import {
  contactWrenchMatrix, convexHull2D, createLeggedSim, createTrotController, distributeContactForces, fixedFeetJointRates, gaitSchedule,
  isStaticallyStable, isStaticallyStablePlanar, leggedCoM, leggedContactJacobian, leggedDof, leggedDynamics, leggedFootJacobian,
  leggedFootVelocity, leggedForwardDynamics, leggedKinematics, leggedSelectionMatrix, leggedStandingConfiguration, leggedTotalMass,
  maxSlopeAngle, planarBipedModel, planarLegIK, planarQuadrupedModel, raibertFootstep, stanceTorques, supportInterval,
  supportPolygonMargin, swingFootTrajectory, TROT_GAIT, WALK_GAIT,
} from "../../src/dyn";
import { isSPD, matVec, maxDiff, randVec, rng, transpose } from "./helpers";

const quad = planarQuadrupedModel();

describe("planar floating-base model (T5.1–T5.2)", () => {
  it("coordinates: 3 base + 2 per leg; S selects the joints", () => {
    expect(leggedDof(quad)).toBe(11);
    expect(leggedDof(planarBipedModel())).toBe(7);
    const S = leggedSelectionMatrix(quad);
    expect(S.length).toBe(8);
    expect(S[0][3]).toBe(1);
    expect(S[0][0]).toBe(0);
  });

  it("M is SPD; b and g agree with Lagrange identities (finite differences)", () => {
    const r = rng(5);
    for (let k = 0; k < 5; k++) {
      const q = [0.1, 0.4, 0.2, ...randVec(r, 8, 1)];
      const u = randVec(r, 11, 1.5);
      const { M, b, g } = leggedDynamics(quad, q, u);
      expect(isSPD(M)).toBe(true);
      expect(maxDiff(M, transpose(M))).toBeLessThan(1e-12);
      const h = 1e-6;
      // b = Ṁ u − ½ ∂/∂q (uᵀ M u)
      const Mp = leggedDynamics(quad, q.map((v, i) => v + h * u[i]), u).M;
      const Mm = leggedDynamics(quad, q.map((v, i) => v - h * u[i]), u).M;
      const Mdu = matVec(Mp, u).map((v, i) => (v - matVec(Mm, u)[i]) / (2 * h));
      const T = (qq: number[]) => 0.5 * u.reduce((s, v, i) => s + v * matVec(leggedDynamics(quad, qq, u).M, u)[i], 0);
      const U = (qq: number[]) => leggedCoM(quad, qq).com[1] * leggedTotalMass(quad) * quad.g;
      for (let i = 0; i < 11; i++) {
        const e = q.map((_, j) => (j === i ? h : 0));
        const dT = (T(q.map((v, j) => v + e[j])) - T(q.map((v, j) => v - e[j]))) / (2 * h);
        expect(Math.abs(b[i] - (Mdu[i] - dT))).toBeLessThan(1e-5);
        const dU = (U(q.map((v, j) => v + e[j])) - U(q.map((v, j) => v - e[j]))) / (2 * h);
        expect(Math.abs(g[i] - dU)).toBeLessThan(1e-5);
      }
    }
  });

  it("contact Jacobians match finite differences; base motion with fixed feet (T5.1 L2–L3)", () => {
    const q = leggedStandingConfiguration(quad, { height: 0.35 });
    const Jc = leggedContactJacobian(quad, q);
    expect(Jc.length).toBe(8);
    const h = 1e-6;
    for (let j = 0; j < 11; j++) {
      const fp = leggedKinematics(quad, q.map((v, i) => v + (i === j ? h : 0))).feet.flat();
      const fm = leggedKinematics(quad, q.map((v, i) => v - (i === j ? h : 0))).feet.flat();
      for (let r = 0; r < 8; r++) expect(Math.abs((fp[r] - fm[r]) / (2 * h) - Jc[r][j])).toBeLessThan(1e-8);
    }
    const ub = [0.1, -0.05, 0.2];
    const uj = fixedFeetJointRates(quad, q, ub);
    const u = [...ub, ...uj];
    expect(Math.hypot(...matVec(Jc, u))).toBeLessThan(1e-10);
    expect(maxDiff(leggedFootVelocity(quad, q, u, 2), [0, 0])).toBeLessThan(1e-10);
    expect(leggedFootJacobian(quad, q, 0)[0][0]).toBe(1);
  });

  it("free fall: the CoM accelerates at −g with zero torques (T5.2 L2)", () => {
    const bip = planarBipedModel();
    const q = [0, 1, 0.3, 0.4, -0.8, -0.2, -0.5];
    const ud = leggedForwardDynamics(bip, q, new Array(7).fill(0), new Array(4).fill(0));
    const { J } = leggedCoM(bip, q);
    expect(maxDiff(matVec(J, ud), [0, -9.81])).toBeLessThan(1e-10);
    // joint torques do not move the CoM (internal forces)
    const ud2 = leggedForwardDynamics(bip, q, new Array(7).fill(0), [3, -2, 1, 4]);
    expect(maxDiff(matVec(J, ud2), [0, -9.81])).toBeLessThan(1e-10);
    // ground forces do
    const ud3 = leggedForwardDynamics(bip, q, new Array(7).fill(0), [0, 0, 0, 0], [[0, 9.81 * leggedTotalMass(bip)], null]);
    expect(maxDiff(matVec(J, ud3), [0, 0])).toBeLessThan(1e-10);
  });

  it("leg IK reaches the target", () => {
    const L = quad.legs[0];
    const [a, b] = planarLegIK(L, 0.05, -0.3);
    const q = [0, 0, 0, a, b, 0, 0, 0, 0, 0, 0];
    const f = leggedKinematics(quad, q).feet[0];
    expect(maxDiff(f, [L.hip[0] + 0.05, -0.3])).toBeLessThan(1e-12);
    expect(b).toBeLessThan(0);
  });
});

describe("static balance (T5.3)", () => {
  it("support interval/polygon and static stability", () => {
    expect(supportInterval([0.3, -0.2, 0.1])).toEqual([-0.2, 0.3]);
    expect(isStaticallyStablePlanar(0, [-0.2, 0.3])).toBe(true);
    expect(isStaticallyStablePlanar(0.35, [-0.2, 0.3])).toBe(false);
    expect(isStaticallyStablePlanar(0.25, [-0.2, 0.3], 0.1)).toBe(false);
    const tri = [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
    expect(isStaticallyStable([0.2, 0.2, 0.5], tri)).toBe(true);
    expect(isStaticallyStable([0.6, 0.6, 0.5], tri)).toBe(false);
    const hull = convexHull2D([[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]]);
    expect(hull.length).toBe(4);
    expect(supportPolygonMargin([0.5, 0.5], hull)).toBeCloseTo(0.5, 12);
    expect(supportPolygonMargin([0.5, 0.5], [[0, 0], [1, 0]])).toBeCloseTo(-0.5, 12);
    expect(supportPolygonMargin([3, 4], [[0, 0]])).toBeCloseTo(-5, 12);
    expect(supportPolygonMargin([3, 4], [])).toBe(-Infinity);
  });

  it("3D force distribution with friction pyramids sums to the weight", () => {
    const m = 30;
    const W = m * 9.81;
    const feet = [[0.3, 0.2], [0.3, -0.2], [-0.3, 0.2], [-0.3, -0.25]];
    const res = distributeContactForces({
      contacts: feet.map(([x, y]) => ({ r: [x, y, -0.4], n: [0, 0, 1], mu: 0.6 })),
      wrench: [0, 0, W, 0, 0, 0],
    });
    expect(res.status).toBe("optimal");
    expect(maxDiff(res.total, [0, 0, W])).toBeLessThan(1e-8);
    expect(res.residual).toBeLessThan(1e-8);
    for (const f of res.forces) {
      expect(f[2]).toBeGreaterThanOrEqual(-1e-12);
      expect(Math.abs(f[0])).toBeLessThanOrEqual((0.6 / Math.SQRT2) * f[2] + 1e-9);
      expect(Math.abs(f[1])).toBeLessThanOrEqual((0.6 / Math.SQRT2) * f[2] + 1e-9);
    }
    // a sideways push needing friction, outer pyramid, with force bounds
    const res2 = distributeContactForces({
      contacts: feet.map(([x, y]) => ({ r: [x, y, -0.4], n: [0, 0, 1], mu: 0.6 })),
      wrench: [50, 0, W, 0, 0, 0],
      pyramid: "outer",
      fMin: 5,
      fMax: 200,
      mode: "least-squares",
      reg: 1e-6,
    });
    expect(maxDiff(res2.total, [50, 0, W])).toBeLessThan(1e-2);
    expect(Math.min(...res2.forces.map((f) => f[2]))).toBeGreaterThanOrEqual(5 - 1e-9);
    expect(contactWrenchMatrix([{ r: [1, 2, 3], n: [0, 0, 1], mu: 1 }])[3]).toEqual([0, -3, 2]);
  });

  it("planar distribution on a slope: feasible below atan μ, infeasible above (T5.3 L4)", () => {
    const mu = 0.6;
    const W = 100;
    const feasible = (alpha: number) => {
      const n = [-Math.sin(alpha), Math.cos(alpha)];
      return distributeContactForces({
        contacts: [{ r: [0.3, -0.3], n, mu }, { r: [-0.3, -0.3], n, mu }],
        wrench: [0, W, 0],
      });
    };
    const amax = maxSlopeAngle(mu);
    expect(amax).toBeCloseTo(Math.atan(0.6), 15);
    const ok = feasible(amax - 0.01);
    expect(ok.status).toBe("optimal");
    expect(maxDiff(ok.total, [0, W])).toBeLessThan(1e-8);
    expect(feasible(amax + 0.01).status).toBe("infeasible");
    const at15 = feasible((15 * Math.PI) / 180);
    expect(at15.status).toBe("optimal");
    expect(at15.forces.every((f) => f[1] > 0)).toBe(true);
  });

  it("planar quadruped stands on a 15° slope with μ = 0.6 (Project 5)", () => {
    const a = (15 * Math.PI) / 180;
    const q0 = leggedStandingConfiguration(quad, { slope: a, height: 0.35 });
    q0[1] -= 0.002;
    const sim = createLeggedSim(quad, { q0, slope: a, ground: { mu: 0.6 } });
    const com0 = leggedCoM(quad, q0).com;
    const feet0 = sim.feet();
    let worstRatio = 0;
    for (let k = 0; k < 6000; k++) {
      const st = stanceTorques(quad, sim.q, sim.u, [0, 1, 2, 3], { x: com0[0], z: com0[1], pitch: -a }, { mu: 0.6, slope: a });
      expect(st.status).toBe("optimal");
      sim.step(st.tau, 5e-4);
      if (k > 1000)
        sim.footForces.forEach((f) => {
          const fn = -Math.sin(a) * f[0] + Math.cos(a) * f[1];
          const ft = Math.cos(a) * f[0] + Math.sin(a) * f[1];
          worstRatio = Math.max(worstRatio, Math.abs(ft) / fn);
        });
    }
    const com = leggedCoM(quad, sim.q).com;
    expect(Math.hypot(com[0] - com0[0], com[1] - com0[1])).toBeLessThan(0.01);
    expect(Math.abs(sim.q[2] + a)).toBeLessThan(0.01);
    expect(maxDiff(sim.feet(), feet0)).toBeLessThan(0.005);
    expect([0, 1, 2, 3].every((i) => sim.inContact(i))).toBe(true);
    expect(worstRatio).toBeLessThan(0.6);
    expect(isStaticallyStablePlanar(com[0], sim.feet().map((f) => f[0]))).toBe(true);
  });
});

describe("locomotion (T5.4)", () => {
  it("gait scheduler: trot pairs diagonals, walk keeps three feet down", () => {
    for (const t of [0, 0.05, 0.2, 0.31]) {
      const s = gaitSchedule(TROT_GAIT, t);
      expect(s[0].stance).toBe(s[3].stance);
      expect(s[1].stance).toBe(s[2].stance);
      expect(s[0].stance).not.toBe(s[1].stance);
      const w = gaitSchedule(WALK_GAIT, t);
      expect(w.filter((x) => x.stance).length).toBeGreaterThanOrEqual(3);
    }
    expect(gaitSchedule(TROT_GAIT, -0.1)[0].phase).toBeGreaterThanOrEqual(0);
  });

  it("swing spline starts/ends at the footholds with zero velocity and reaches the apex", () => {
    const a = swingFootTrajectory([0, 0], [0.2, 0], 0.08, 0);
    const b = swingFootTrajectory([0, 0], [0.2, 0], 0.08, 1);
    const m = swingFootTrajectory([0, 0], [0.2, 0], 0.08, 0.5);
    expect(a.p).toEqual([0, 0]);
    expect(maxDiff(b.p, [0.2, 0])).toBeLessThan(1e-15);
    expect(maxDiff(a.dp, [0, 0])).toBeLessThan(1e-15);
    expect(maxDiff(b.dp, [0, 0])).toBeLessThan(1e-15);
    expect(m.p[1]).toBeCloseTo(0.08, 12);
    expect(raibertFootstep(0.3, 0.4, 0.3, 0.2, 0.1)).toBeCloseTo(0.3 + 0.04 + 0.01, 12);
  });

  it("trots 5 m without falling: stance-force QP, swing PD, Raibert steps (T5.4 L3, Project 5)", () => {
    const q0 = leggedStandingConfiguration(quad, { height: 0.35 });
    const sim = createLeggedSim(quad, { q0 });
    const ctl = createTrotController(quad, { vDes: 0.4 });
    let minZ = Infinity;
    let maxPitch = 0;
    let swingSeen = false;
    for (let k = 0; k < 30000; k++) {
      sim.step(ctl.update(sim.q, sim.u, sim.t), 5e-4);
      minZ = Math.min(minZ, sim.q[1]);
      maxPitch = Math.max(maxPitch, Math.abs(sim.q[2]));
      if (!sim.inContact(0) && !sim.inContact(3) && sim.inContact(1)) swingSeen = true;
    }
    expect(sim.q[0]).toBeGreaterThan(5); // 15 s at ≈ 0.38 m/s
    expect(minZ).toBeGreaterThan(0.25);
    expect(maxPitch).toBeLessThan(0.15);
    expect(swingSeen).toBe(true);
    expect(ctl.schedule.length).toBe(4);
  });
});
