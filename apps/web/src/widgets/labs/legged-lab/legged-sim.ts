/**
 * Legged Lab core (no React). Planar models live in the x–z plane with gravity −z (rd-core
 * convention); q = [x, z, θ, (hip, knee) per leg]. Everything here is built on rd-core's legged module.
 */
import {
  createLeggedSim,
  createTrotController,
  distributeContactForces,
  fixedFeetJointRates,
  leggedCoM,
  leggedContactJacobian,
  leggedDof,
  leggedKinematics,
  leggedStandingConfiguration,
  leggedTotalMass,
  maxSlopeAngle,
  planarBipedModel,
  planarLegIK,
  planarQuadrupedModel,
  supportInterval,
  type LeggedSim,
  type PlanarLeggedModel,
  type QPStatus,
  type TrotController,
} from "@robot-dojo/rd-core";

export const STAND_HEIGHT = 0.35;

export function makeModel(robot: string): PlanarLeggedModel {
  return robot === "planar-biped" ? planarBipedModel() : planarQuadrupedModel();
}

export function standHeight(model: PlanarLeggedModel): number {
  return model.legs.length === 2 ? 0.6 : STAND_HEIGHT;
}

/** body → world for a planar pitch θ (rd-core rotP). */
export function bodyToWorld(th: number, bx: number, bz: number): [number, number] {
  const c = Math.cos(th);
  const s = Math.sin(th);
  return [c * bx + s * bz, -s * bx + c * bz];
}

/** Numerical rank by Gaussian elimination with partial pivoting. */
export function matrixRank(A: number[][], tol = 1e-9): number {
  const M = A.map((r) => r.slice());
  const rows = M.length;
  const cols = rows ? M[0].length : 0;
  let rank = 0;
  for (let c = 0; c < cols && rank < rows; c++) {
    let piv = rank;
    for (let r = rank + 1; r < rows; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) <= tol) continue;
    [M[rank], M[piv]] = [M[piv], M[rank]];
    for (let r = rank + 1; r < rows; r++) {
      const f = M[r][c] / M[rank][c];
      for (let k = c; k < cols; k++) M[r][k] -= f * M[rank][k];
    }
    rank++;
  }
  return rank;
}

/**
 * Configuration with the feet kept at `feet` (world x–z) and the base at (x, z) with pitch θ, solved
 * leg by leg with planar IK. Returns q and the largest foot placement error (leg out of reach).
 */
export function poseWithFixedFeet(model: PlanarLeggedModel, feet: number[][], base: [number, number, number]): { q: number[]; reachError: number } {
  const [x, z, th] = base;
  const q = [x, z, th];
  model.legs.forEach((L, i) => {
    const hip = bodyToWorld(th, L.hip[0], L.hip[1]);
    const wx = feet[i][0] - (x + hip[0]);
    const wz = feet[i][1] - (z + hip[1]);
    // world → body: inverse rotation
    const c = Math.cos(th);
    const s = Math.sin(th);
    const bx = c * wx - s * wz;
    const bz = s * wx + c * wz;
    const [q1, q2] = planarLegIK(L, bx, bz);
    q.push(q1, q2);
  });
  const real = leggedKinematics(model, q).feet;
  let err = 0;
  real.forEach((f, i) => (err = Math.max(err, Math.hypot(f[0] - feet[i][0], f[1] - feet[i][1]))));
  return { q, reachError: err };
}

export interface BalanceResult {
  q: number[];
  feet: number[][];
  com: number[];
  mass: number;
  forces: number[][];
  status: QPStatus;
  residual: number;
  support: [number, number];
  /** distance of the CoM's vertical projection to the nearest end of the support interval (m), < 0 outside */
  margin: number;
  maxSlope: number;
  stable: boolean;
  reachError: number;
  /** contact map A (3 × 2k) and wrench w (planar [Fx, Fz, My] about the CoM) */
  A: number[][];
  wrench: number[];
}

/**
 * Static balance on a slope (α rising toward +x): feet from the nominal stance, base shifted by
 * (dx, dz) in the world; ground forces from the friction-cone QP that must carry the weight.
 */
export function staticBalance(model: PlanarLeggedModel, o: { slope: number; mu: number; dx: number; dz: number }): BalanceResult {
  const h = standHeight(model);
  const q0 = leggedStandingConfiguration(model, { height: h, slope: o.slope });
  const feet0 = leggedKinematics(model, q0).feet;
  const { q, reachError } = poseWithFixedFeet(model, feet0, [q0[0] + o.dx, q0[1] + o.dz, q0[2]]);
  const { com, mass } = leggedCoM(model, q);
  const n = [-Math.sin(o.slope), Math.cos(o.slope)];
  const contacts = feet0.map((f) => ({ r: [f[0] - com[0], f[1] - com[1]], n, mu: o.mu }));
  const wrench = [0, mass * model.g, 0];
  const res = distributeContactForces({ contacts, wrench, mode: "equality", fMin: 0 });
  const support = supportInterval(feet0.map((f) => f[0]));
  const margin = Math.min(com[0] - support[0], support[1] - com[0]);
  const maxSlope = maxSlopeAngle(o.mu);
  const ok = res.status === "optimal" && res.residual < 1e-6 * mass * model.g + 1e-6;
  const A = [0, 1, 2].map((r) =>
    contacts.flatMap((c) => (r === 0 ? [1, 0] : r === 1 ? [0, 1] : [c.r[1], -c.r[0]])),
  );
  return { q, feet: feet0, com, mass, forces: res.forces, status: res.status, residual: res.residual, support, margin, maxSlope, stable: ok && margin > 0 && reachError < 0.01, reachError, A, wrench };
}

/** Kinematic base motion with fixed feet: u_j = −J_c,j⁺ J_c,b u_b (rd-core fixedFeetJointRates). */
export class ContactsSim {
  readonly model: PlanarLeggedModel;
  q: number[];
  t = 0;
  readonly feet0: number[][];
  readonly base0: number[];
  legs: number[];
  target = [0, 0, 0];
  sway = false;
  private uLast: number[] = [0, 0, 0];

  constructor(model: PlanarLeggedModel, legs: number[]) {
    this.model = model;
    this.q = leggedStandingConfiguration(model, { height: standHeight(model) });
    this.feet0 = leggedKinematics(model, this.q).feet;
    this.base0 = this.q.slice(0, 3);
    this.legs = legs;
  }

  setTarget(dx: number, dz: number, pitch: number, sway: boolean): void {
    this.target = [dx, dz, pitch];
    this.sway = sway;
  }

  setLegs(legs: number[]): void {
    this.legs = legs;
  }

  desiredBase(t = this.t): number[] {
    const s = this.sway ? Math.sin(2 * Math.PI * 0.4 * t) : 0;
    return [this.base0[0] + this.target[0] + 0.05 * s, this.base0[1] + this.target[1] + 0.03 * s, this.base0[2] + this.target[2] + 0.1 * s];
  }

  step(dt: number): void {
    const d = this.desiredBase();
    const ub = [0, 1, 2].map((i) => Math.max(-1, Math.min(1, 8 * (d[i] - this.q[i]))));
    this.uLast = ub;
    const legs = this.legs;
    const uj = legs.length ? fixedFeetJointRates(this.model, this.q, ub, legs) : new Array(leggedDof(this.model) - 3).fill(0);
    for (let i = 0; i < 3; i++) this.q[i] += dt * ub[i];
    for (let j = 0; j < uj.length; j++) this.q[3 + j] += dt * uj[j];
    this.t += dt;
  }

  /** largest drift of a contact foot from where it started (m) */
  footDrift(): number {
    const f = leggedKinematics(this.model, this.q).feet;
    let m = 0;
    for (const i of this.legs) m = Math.max(m, Math.hypot(f[i][0] - this.feet0[i][0], f[i][1] - this.feet0[i][1]));
    return m;
  }

  contactJacobian(): number[][] {
    return this.legs.length ? leggedContactJacobian(this.model, this.q, this.legs) : [];
  }

  nullity(): number {
    const J = this.contactJacobian();
    return leggedDof(this.model) - (J.length ? matrixRank(J) : 0);
  }

  baseVelocity(): number[] {
    return this.uLast;
  }
}

/** Floating-base drop with joint PD holding the standing posture. */
export class FallingSim {
  readonly model: PlanarLeggedModel;
  readonly sim: LeggedSim;
  readonly qJoint: number[];
  kp = 60;
  kd = 1.5;
  limp = false;
  peakForce = 0;
  /** total vertical ground force low-pass filtered over ~20 ms (the raw value chatters at foot impacts) */
  forceFiltered = 0;
  /** the base hit the ground or tipped over: the sim stops */
  fallen = false;
  readonly weight: number;
  readonly tau: number[];

  constructor(model: PlanarLeggedModel, o: { dropHeight: number; pitch: number; vx?: number }) {
    this.model = model;
    const q0 = leggedStandingConfiguration(model, { height: standHeight(model) });
    q0[1] += o.dropHeight;
    q0[2] += o.pitch;
    this.qJoint = q0.slice(3);
    this.sim = createLeggedSim(model, { q0, u0: [o.vx ?? 0, 0, 0, ...new Array(q0.length - 3).fill(0)] });
    this.weight = leggedTotalMass(model) * model.g;
    this.tau = new Array(q0.length - 3).fill(0);
  }

  setGains(kp: number, kd: number, limp: boolean): void {
    this.kp = kp;
    this.kd = kd;
    this.limp = limp;
  }

  step(dt: number): void {
    if (this.fallen) return;
    const { q, u } = this.sim;
    for (let j = 0; j < this.tau.length; j++) this.tau[j] = this.limp ? -0.05 * u[3 + j] : this.kp * (this.qJoint[j] - q[3 + j]) - this.kd * u[3 + j];
    this.sim.step(this.tau, dt);
    const f = this.totalNormalForce();
    this.forceFiltered += (dt / 0.02) * (f - this.forceFiltered);
    this.peakForce = Math.max(this.peakForce, this.forceFiltered);
    if (this.sim.q[1] < 0.08 || Math.abs(this.sim.q[2]) > 1.4 || !this.sim.q.every(Number.isFinite)) this.fallen = true;
  }

  totalNormalForce(): number {
    return this.sim.footForces.reduce((s, f) => s + f[1], 0);
  }

  contacts(): number {
    return this.model.legs.reduce((s, _, i) => s + (this.sim.inContact(i) ? 1 : 0), 0);
  }

  /** upright and not collapsed */
  upright(): boolean {
    const { q } = this.sim;
    return Math.abs(q[2]) < 0.8 && q[1] > 0.4 * standHeight(this.model);
  }
}

/** Trot on flat or sloped ground: rd-core sim + trot controller at 500 Hz (zero-order hold). */
export class TrotRunner {
  readonly model: PlanarLeggedModel;
  readonly sim: LeggedSim;
  readonly slope: number;
  ctrl: TrotController;
  vDes: number;
  mu: number;
  tau: number[];
  vAvg = 0;
  private k = 0;
  /** stance history: one row per sample (100 Hz), one flag per leg */
  readonly history: { t: number; stance: boolean[] }[] = [];

  constructor(model: PlanarLeggedModel, o: { vDes: number; slope: number; mu: number }) {
    this.model = model;
    this.slope = o.slope;
    this.vDes = o.vDes;
    this.mu = o.mu;
    const q0 = leggedStandingConfiguration(model, { height: STAND_HEIGHT, slope: o.slope });
    this.sim = createLeggedSim(model, { q0, slope: o.slope, ground: { mu: o.mu } });
    this.ctrl = createTrotController(model, { vDes: o.vDes, slope: o.slope, mu: o.mu });
    this.tau = new Array(leggedDof(model) - 3).fill(0);
  }

  setSpeed(v: number): void {
    if (v === this.vDes) return;
    this.vDes = v;
    this.ctrl = createTrotController(this.model, { vDes: v, slope: this.slope, mu: this.mu });
  }

  /** Horizontal velocity impulse on the base (m/s). */
  push(dv: number): void {
    this.sim.u[0] += dv;
  }

  step(dt: number): void {
    if (this.k % 2 === 0) this.tau = this.ctrl.update(this.sim.q, this.sim.u, this.sim.t);
    this.k++;
    this.sim.step(this.tau, dt);
    this.vAvg += (dt / 1) * (this.sim.u[0] - this.vAvg);
    if (this.k % 10 === 0) {
      this.history.push({ t: this.sim.t, stance: this.ctrl.schedule.map((s) => s.stance) });
      if (this.history.length > 400) this.history.splice(0, this.history.length - 400);
    }
  }

  stable(): boolean {
    const { q } = this.sim;
    const ground = q[0] * Math.tan(this.slope);
    return q[1] - ground > 0.2 && Math.abs(q[2] + this.slope) < 0.6 && q.every(Number.isFinite);
  }
}

export const LEG_NAMES = ["FL", "FR", "HL", "HR"];
