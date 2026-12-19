/**
 * Simulation core of the Dynamics Lab (no React): a serial chain from rd-core integrated with one
 * of five schemes, energy bookkeeping relative to the rest configuration, and divergence detection.
 */
import {
  chainDerivative,
  chainLeapfrogStep,
  chainSymplecticEulerStep,
  kineticEnergy,
  potentialEnergy,
  step,
  type ChainModel,
  type Derivative,
} from "@robot-dojo/rd-core";

export type Method = "euler" | "semi-implicit" | "rk4" | "symplectic" | "leapfrog";

export const METHODS: Method[] = ["euler", "semi-implicit", "rk4", "symplectic", "leapfrog"];

export const METHOD_LABEL: Record<Method, string> = {
  euler: "Explicit Euler",
  "semi-implicit": "Semi-implicit Euler (velocity form)",
  rk4: "RK4",
  symplectic: "Symplectic Euler (momentum form)",
  leapfrog: "Störmer–Verlet (leapfrog)",
};

export const METHOD_SHORT: Record<Method, string> = {
  euler: "Euler",
  "semi-implicit": "semi-implicit",
  rk4: "RK4",
  symplectic: "symplectic",
  leapfrog: "leapfrog",
};

/** Content / URL spellings → method. Unknown names return null. */
export function parseMethod(name: string): Method | null {
  const s = name.toLowerCase().replace(/[_\s]+/g, "-");
  const map: Record<string, Method> = {
    euler: "euler",
    "explicit-euler": "euler",
    "forward-euler": "euler",
    "semi-implicit": "semi-implicit",
    "semi-implicit-euler": "semi-implicit",
    "semi-implicit-velocity": "semi-implicit",
    "symplectic-euler": "symplectic",
    symplectic: "symplectic",
    "momentum-symplectic": "symplectic",
    rk4: "rk4",
    "runge-kutta": "rk4",
    leapfrog: "leapfrog",
    verlet: "leapfrog",
    "stormer-verlet": "leapfrog",
  };
  return map[s] ?? null;
}

/** Energy drift in % of the initial energy measured above the rest configuration. */
export function energyDriftPct(E: number, E0: number, Urest: number): number {
  const scale = Math.max(Math.abs(E0 - Urest), 1e-9);
  return ((E - E0) / scale) * 100;
}

export interface ChainSimOptions {
  /** initial joint velocities (default 0) */
  qd0?: number[];
  /** potential energy of the rest (lowest) configuration, so energies read ≥ 0 */
  Urest?: number;
  /** viscous joint damping (N·m·s/rad), applied to every joint */
  damping?: number;
}

export class ChainSim {
  model: ChainModel;
  readonly n: number;
  readonly method: Method;
  q: number[];
  qd: number[];
  t = 0;
  /** constant generalised force added to every step (e.g. cart force) */
  readonly tauExt: number[];
  damping: number;
  Urest: number;
  /** initial energy above rest (J) */
  E0: number;
  diverged = false;
  private x: number[];
  private f: Derivative;
  private tauBuf: number[];

  constructor(model: ChainModel, q0: number[], method: Method, opts: ChainSimOptions = {}) {
    this.model = model;
    this.n = model.joints.length;
    this.method = method;
    this.q = q0.slice();
    this.qd = opts.qd0 ? opts.qd0.slice() : new Array(this.n).fill(0);
    this.tauExt = new Array(this.n).fill(0);
    this.tauBuf = new Array(this.n).fill(0);
    this.damping = opts.damping ?? 0;
    this.Urest = opts.Urest ?? 0;
    this.x = [...this.q, ...this.qd];
    this.f = this.makeDerivative();
    this.E0 = this.energy().E;
  }

  private makeDerivative(): Derivative {
    return chainDerivative(this.model, {
      tau: (_t, _q, qd) => {
        for (let i = 0; i < this.n; i++) this.tauBuf[i] = this.tauExt[i] - this.damping * qd[i];
        return this.tauBuf;
      },
    });
  }

  /** Replace the model (e.g. payload change) keeping q, q̇; the energy reference restarts. */
  setModel(model: ChainModel, Urest?: number): void {
    this.model = model;
    if (Urest !== undefined) this.Urest = Urest;
    this.f = this.makeDerivative();
    this.E0 = this.energy().E;
  }

  setDamping(b: number): void {
    this.damping = b;
  }

  setForce(i: number, value: number): void {
    this.tauExt[i] = value;
  }

  /** Add a velocity impulse to one coordinate. */
  kick(i: number, dv: number): void {
    this.qd[i] += dv;
    this.x[this.n + i] = this.qd[i];
  }

  /** Restart the energy reference at the current state. */
  rebaseEnergy(): void {
    this.E0 = this.energy().E;
  }

  step(dt: number): void {
    if (this.diverged) return;
    const n = this.n;
    if (this.method === "symplectic" || this.method === "leapfrog") {
      for (let i = 0; i < n; i++) this.tauBuf[i] = this.tauExt[i] - this.damping * this.qd[i];
      const r = this.method === "symplectic" ? chainSymplecticEulerStep(this.model, this.q, this.qd, dt, this.tauBuf) : chainLeapfrogStep(this.model, this.q, this.qd, dt, this.tauBuf);
      this.q = r.q;
      this.qd = r.qd;
      for (let i = 0; i < n; i++) {
        this.x[i] = r.q[i];
        this.x[n + i] = r.qd[i];
      }
    } else {
      step(this.x, dt, this.f, this.method, this.t, this.x);
      for (let i = 0; i < n; i++) {
        this.q[i] = this.x[i];
        this.qd[i] = this.x[n + i];
      }
    }
    this.t += dt;
    let ok = true;
    for (let i = 0; i < 2 * n; i++) if (!Number.isFinite(this.x[i])) ok = false;
    if (ok) {
      const E = this.energy().E;
      const scale = Math.max(Math.abs(this.E0), 1);
      if (Math.abs(E - this.E0) > 1e4 * scale) ok = false;
    }
    if (!ok) this.diverged = true;
  }

  /** Kinetic, potential (above rest) and total energy (J). */
  energy(): { T: number; U: number; E: number } {
    const T = kineticEnergy(this.model, this.q, this.qd);
    const U = potentialEnergy(this.model, this.q) - this.Urest;
    return { T, U, E: T + U };
  }

  driftPct(): number {
    return energyDriftPct(this.energy().E, this.E0, 0);
  }
}

/** Measures the oscillation period from successive velocity sign changes (+ → −), i.e. turning points. */
export class PeriodMeter {
  private lastV = 0;
  private lastT: number | null = null;
  period = NaN;
  update(t: number, v: number): void {
    if (this.lastV > 0 && v <= 0) {
      if (this.lastT !== null) this.period = t - this.lastT;
      this.lastT = t;
    }
    this.lastV = v;
  }
  reset(): void {
    this.lastV = 0;
    this.lastT = null;
    this.period = NaN;
  }
}
