/**
 * Control Lab simulation core (no React): a planar arm plant (RK4, 1 ms, torques held constant over
 * a step = 1 kHz zero-order-hold controller), the rd-core controllers, soft wall/table contact and
 * the metrics the lab publishes.
 */
import {
  chainDerivative,
  chainEEPosition,
  chainEEVelocity,
  chainJacobian,
  chainKinematics,
  computedTorqueControl,
  dynamicNullspaceProjector,
  eeWallContactWrench,
  gainsFromNaturalFrequency,
  hybridForcePositionControl,
  impedanceControl,
  operationalSpaceControl,
  pdControl,
  pdGravityControl,
  planar2RModel,
  planar3RModel,
  step,
  withPayload,
  type ChainModel,
  type ContactPlane,
  type Derivative,
} from "@robot-dojo/rd-core";
import { StepRecorder } from "./step-metrics";

export type CtrlMode = "pd" | "computed-torque" | "osc" | "impedance" | "hybrid";

export interface CtrlParams {
  /** joint target (rad) */
  qTarget: number[];
  reference: "step" | "sine";
  kp: number;
  kd: number;
  gravityComp: boolean;
  wn: number;
  zeta: number;
  /** controller model mass error (fraction, e.g. 0.2 = controller thinks the links are 20 % heavier) */
  massError: number;
  /** task target (m, rad) */
  target: number[];
  orientation: boolean;
  kpTask: number;
  kdTask: number;
  posture: boolean;
  circle: boolean;
  circleR: number;
  circleW: number;
  kRobot: number;
  dRobot: number;
  kEnv: number;
  dEnv: number;
  mu: number;
  wallX: number;
  forceDes: number;
  /** table tilt (rad) */
  tilt: number;
  sweep: number;
  sweepW: number;
  kf: number;
}

export const DEFAULT_PARAMS: CtrlParams = {
  qTarget: [Math.PI / 6, Math.PI / 4],
  reference: "step",
  kp: 100,
  kd: 20,
  gravityComp: false,
  wn: 10,
  zeta: 1,
  massError: 0,
  target: [0.6, 0.3, 0],
  orientation: false,
  kpTask: 100,
  kdTask: 20,
  posture: true,
  circle: false,
  circleR: 0.15,
  circleW: 1.5,
  kRobot: 500,
  dRobot: 40,
  kEnv: 5000,
  dEnv: 50,
  mu: 0.2,
  wallX: 0.75,
  forceDes: 10,
  tilt: 0,
  sweep: 0.15,
  sweepW: 1.2,
  kf: 0.5,
};

/** Table reference point (centre of the wiping stroke) for the hybrid mode. */
export const TABLE_POINT = [0.65, -0.35];
export const TAU_MAX = 2000;
const SINE_AMP = (20 * Math.PI) / 180;
const SINE_W = 2;

export function plantFor(mode: CtrlMode): ChainModel {
  if (mode === "pd" || mode === "computed-torque") return planar2RModel();
  if (mode === "impedance") return planar2RModel({ l1: 0.5, l2: 0.5 });
  return planar3RModel();
}

/** Copy of a model with all link masses and inertias scaled by `f`. */
export function scaleMasses(model: ChainModel, f: number): ChainModel {
  return { ...model, links: model.links.map((l) => ({ ...l, mass: l.mass * f, inertia: l.inertia.map((r) => r.map((v) => v * f)) })) };
}

/** Damped least-squares position IK for planar chains (x–y of the EE point). */
export function ikPosition(model: ChainModel, target: number[], seed: number[], iters = 200): number[] {
  const q = seed.slice();
  for (let it = 0; it < iters; it++) {
    const p = chainEEPosition(model, q);
    const e = [target[0] - p[0], target[1] - p[1]];
    if (Math.hypot(e[0], e[1]) < 1e-9) break;
    const J = chainJacobian(model, q);
    const a = J[0];
    const b = J[1];
    const lam = 1e-3;
    // dq = Jᵀ (J Jᵀ + λ² I)⁻¹ e
    const A = [
      [a.reduce((s, v) => s + v * v, 0) + lam, a.reduce((s, v, j) => s + v * b[j], 0)],
      [0, b.reduce((s, v) => s + v * v, 0) + lam],
    ];
    A[1][0] = A[0][1];
    const d = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    const y0 = (A[1][1] * e[0] - A[0][1] * e[1]) / d;
    const y1 = (-A[1][0] * e[0] + A[0][0] * e[1]) / d;
    for (let j = 0; j < q.length; j++) q[j] += 0.5 * (a[j] * y0 + b[j] * y1);
  }
  return q;
}

export function tableFrame(tilt: number): { t: number[]; nOut: number[]; point: number[] } {
  return { t: [Math.cos(tilt), Math.sin(tilt)], nOut: [-Math.sin(tilt), Math.cos(tilt)], point: TABLE_POINT };
}

function initialQ(mode: CtrlMode, model: ChainModel, p: CtrlParams): number[] {
  if (mode === "pd" || mode === "computed-torque") return [-Math.PI / 2, 0];
  if (mode === "impedance") return ikPosition(model, [0.55, 0.1], [-0.6, 1.6]);
  if (mode === "hybrid") {
    const f = tableFrame(p.tilt);
    return ikPosition(model, [f.point[0] + 0.03 * f.nOut[0], f.point[1] + 0.03 * f.nOut[1]], [0.2, -1.2, -1.0]);
  }
  return [0.4, 0.8, 0.6];
}

export interface Reference {
  q: number[];
  qd: number[];
  qdd: number[];
  x: number[];
  xd: number[];
  xdd: number[];
}

export class ArmControlSim {
  readonly mode: CtrlMode;
  readonly base: ChainModel;
  plant: ChainModel;
  p: CtrlParams;
  q: number[];
  qd: number[];
  readonly qPosture: number[];
  t = 0;
  payload = 0;
  readonly tau: Float64Array;
  diverged = false;
  normalForce = 0;
  penetration = 0;
  /** force-band statistics since the first contact (hybrid) */
  inBand = 0;
  bandSamples = 0;
  readonly rec = new StepRecorder();
  /** EMA of squared EE tracking error (m²), τ = 1 s */
  private e2 = 0;
  private x: number[];
  private f: Derivative;
  private logNext = 0;

  constructor(mode: CtrlMode, params: CtrlParams) {
    this.mode = mode;
    this.base = plantFor(mode);
    this.plant = this.base;
    this.p = { ...params };
    const n = this.base.joints.length;
    this.q = initialQ(mode, this.base, this.p);
    this.qd = new Array(n).fill(0);
    this.qPosture = this.q.slice();
    this.tau = new Float64Array(n);
    this.x = [...this.q, ...this.qd];
    this.f = this.makeDerivative();
    this.startStep();
  }

  get n(): number {
    return this.q.length;
  }

  /** Model the controller believes in (no payload, optional mass error). */
  controllerModel(): ChainModel {
    return this.p.massError !== 0 ? scaleMasses(this.base, 1 + this.p.massError) : this.base;
  }

  private makeDerivative(): Derivative {
    return chainDerivative(this.plant, { tau: this.tau, fExt: (_t, q, qd) => this.contact(q, qd)?.wrench });
  }

  contactPlane(): ContactPlane | null {
    if (this.mode === "impedance") return { normal: [-1, 0, 0], point: [this.p.wallX, 0, 0] };
    if (this.mode === "hybrid") {
      const f = tableFrame(this.p.tilt);
      return { normal: [f.nOut[0], f.nOut[1], 0], point: [f.point[0], f.point[1], 0] };
    }
    return null;
  }

  private contact(q: ArrayLike<number>, qd: ArrayLike<number>) {
    const plane = this.contactPlane();
    if (!plane) return null;
    return eeWallContactWrench(this.plant, q, qd, plane, { k: this.p.kEnv, d: this.p.dEnv, mu: this.p.mu, vEps: 1e-3 });
  }

  setParams(p: Partial<CtrlParams>): void {
    const prevTarget = this.p.qTarget.join(",") + this.p.reference;
    const prevPos = this.p.target.join(",");
    this.p = { ...this.p, ...p };
    if (this.p.qTarget.join(",") + this.p.reference !== prevTarget) this.startStep();
    if (this.p.target.join(",") !== prevPos) this.e2 = 0;
  }

  setPayload(kg: number): void {
    this.payload = kg;
    this.plant = kg > 0 ? withPayload(this.base, kg) : this.base;
    this.f = this.makeDerivative();
  }

  private startStep(): void {
    this.rec.start(this.t, this.q, this.p.qTarget);
  }

  reference(t = this.t): Reference {
    const p = this.p;
    const n = this.n;
    const zero = () => new Array(n).fill(0);
    const ref: Reference = { q: p.qTarget.slice(0, n), qd: zero(), qdd: zero(), x: p.target.slice(0, 2), xd: [0, 0], xdd: [0, 0] };
    if ((this.mode === "pd" || this.mode === "computed-torque") && p.reference === "sine") {
      const s = Math.sin(SINE_W * t);
      const c = Math.cos(SINE_W * t);
      ref.q = ref.q.map((v) => v + SINE_AMP * s);
      ref.qd = ref.qd.map(() => SINE_AMP * SINE_W * c);
      ref.qdd = ref.qdd.map(() => -SINE_AMP * SINE_W * SINE_W * s);
    }
    if (this.mode === "pd" || this.mode === "computed-torque") {
      const ee = chainEEPosition(this.base, ref.q);
      ref.x = [ee[0], ee[1]];
    }
    if (this.mode === "osc" && p.circle) {
      const w = p.circleW;
      const r = p.circleR;
      ref.x = [p.target[0] + r * Math.cos(w * t), p.target[1] + r * Math.sin(w * t)];
      ref.xd = [-r * w * Math.sin(w * t), r * w * Math.cos(w * t)];
      ref.xdd = [-r * w * w * Math.cos(w * t), -r * w * w * Math.sin(w * t)];
    }
    if (this.mode === "hybrid") {
      const f = tableFrame(p.tilt);
      const s = p.sweep * Math.sin(p.sweepW * t);
      const sd = p.sweep * p.sweepW * Math.cos(p.sweepW * t);
      const sdd = -p.sweep * p.sweepW * p.sweepW * Math.sin(p.sweepW * t);
      ref.x = [f.point[0] + s * f.t[0], f.point[1] + s * f.t[1]];
      ref.xd = [sd * f.t[0], sd * f.t[1]];
      ref.xdd = [sdd * f.t[0], sdd * f.t[1]];
    }
    return ref;
  }

  /** Controller output τ for the current state (before saturation). */
  control(): number[] {
    const p = this.p;
    const { q, qd } = this;
    const ref = this.reference();
    const nominal = this.controllerModel();
    switch (this.mode) {
      case "pd":
        return p.gravityComp ? pdGravityControl(nominal, q, qd, ref.q, p.kp, p.kd, ref.qd) : pdControl(q, qd, ref.q, p.kp, p.kd, ref.qd);
      case "computed-torque": {
        const g = gainsFromNaturalFrequency(p.wn, p.zeta);
        return computedTorqueControl(nominal, q, qd, { q: ref.q, qd: ref.qd, qdd: ref.qdd }, g.kp, g.kd);
      }
      case "osc": {
        const rows = p.orientation ? [0, 1, 5] : [0, 1];
        const x = p.orientation ? [...ref.x, p.target[2]] : ref.x;
        const xd = p.orientation ? [...ref.xd, 0] : ref.xd;
        const xdd = p.orientation ? [...ref.xdd, 0] : ref.xdd;
        return operationalSpaceControl(nominal, q, qd, { x, xd, xdd }, { rows, kp: p.kpTask, kd: p.kdTask, posture: p.posture && !p.orientation ? { q: this.qPosture, kp: 20, kd: 4 } : undefined });
      }
      case "impedance":
        return impedanceControl(nominal, q, qd, { x: p.target.slice(0, 2) }, p.kRobot, p.dRobot);
      case "hybrid": {
        const f = tableFrame(p.tilt);
        const tau = hybridForcePositionControl(nominal, q, qd, { x: ref.x, xd: ref.xd, xdd: ref.xdd }, {
          normal: [-f.nOut[0], -f.nOut[1]],
          forceDes: p.forceDes,
          forceMeasured: this.normalForce,
          kf: p.kf,
          kp: p.kpTask,
          kd: p.kdTask,
          kdNormal: 40,
        });
        if (p.posture) {
          const N = dynamicNullspaceProjector(nominal, q);
          const t0 = q.map((v, i) => 20 * (this.qPosture[i] - v) - 4 * qd[i]);
          for (let i = 0; i < tau.length; i++) for (let j = 0; j < tau.length; j++) tau[i] += N[i][j] * t0[j];
        }
        return tau;
      }
    }
  }

  step(dt: number): void {
    if (this.diverged) return;
    const u = this.control();
    for (let i = 0; i < this.n; i++) this.tau[i] = Math.max(-TAU_MAX, Math.min(TAU_MAX, Number.isFinite(u[i]) ? u[i] : 0));
    step(this.x, dt, this.f, "rk4", this.t, this.x);
    const n = this.n;
    let ok = true;
    for (let i = 0; i < n; i++) {
      this.q[i] = this.x[i];
      this.qd[i] = this.x[n + i];
      if (!Number.isFinite(this.x[i]) || !Number.isFinite(this.x[n + i]) || Math.abs(this.x[n + i]) > 1e3) ok = false;
    }
    this.t += dt;
    if (!ok) {
      this.diverged = true;
      return;
    }
    const c = this.contact(this.q, this.qd);
    this.normalForce = c ? c.normalForce : 0;
    this.penetration = c ? c.penetration : 0;
    const e = this.eeError();
    const a = dt / 1;
    this.e2 += a * (e * e - this.e2);
    if (this.mode === "hybrid" && (this.bandSamples > 0 || this.normalForce > 0.5)) {
      this.bandSamples++;
      if (Math.abs(this.normalForce - this.p.forceDes) <= 2) this.inBand++;
    }
    if (this.t + 1e-12 >= this.logNext) {
      this.logNext = this.t + 0.005;
      this.rec.push(this.t, this.q);
    }
  }

  ee(): number[] {
    return chainEEPosition(this.plant, this.q);
  }

  eeVelocity(): number[] {
    return chainEEVelocity(this.plant, this.q, this.qd);
  }

  /** EE position error to the reference (m). */
  eeError(): number {
    const ee = this.ee();
    const r = this.reference().x;
    return Math.hypot(r[0] - ee[0], r[1] - ee[1]);
  }

  trackingRms(): number {
    return Math.sqrt(Math.max(0, this.e2));
  }

  /** Steady impedance force against the wall: K_r K_e / (K_r + K_e) (x_d − x_w). */
  predictedWallForce(): number {
    const p = this.p;
    const d = p.target[0] - p.wallX;
    return d > 0 ? ((p.kRobot * p.kEnv) / (p.kRobot + p.kEnv)) * d : 0;
  }

  kinematics() {
    return chainKinematics(this.plant, this.q);
  }
}
