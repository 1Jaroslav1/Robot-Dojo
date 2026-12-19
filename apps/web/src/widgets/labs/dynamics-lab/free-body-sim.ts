/**
 * Torque-free rigid body (T-handle) for the free-body mode, stepped live with rd-core's attitude
 * derivative. State x = [q (w,x,y,z), ω_B]; quaternion renormalised after every step.
 */
import { angularMomentumWorld, rigidBodyAttitudeDerivative, rotationalEnergy, step, tHandleInertia, DEFAULT_T_HANDLE } from "@robot-dojo/rd-core";

export type SpinAxis = "minor" | "intermediate" | "major";

export class FreeBodySim {
  readonly I: number[][];
  readonly com: number[];
  /** body axis index (0 x, 1 y, 2 z) of the minor, intermediate and major principal axes */
  readonly axes: Record<SpinAxis, number>;
  readonly spinIndex: number;
  x: number[];
  t = 0;
  flips = 0;
  readonly L0: number;
  readonly E0: number;
  private lastSign: number;

  constructor(opts: { spin: number; perturbation: number; axis: SpinAxis; method: "rk4" | "euler"; rand?: () => number }) {
    const ti = tHandleInertia(DEFAULT_T_HANDLE);
    this.I = ti.I;
    this.com = ti.com;
    const d = [ti.I[0][0], ti.I[1][1], ti.I[2][2]];
    const order = [0, 1, 2].sort((a, b) => d[a] - d[b]);
    this.axes = { minor: order[0], intermediate: order[1], major: order[2] };
    this.spinIndex = this.axes[opts.axis];
    const r = opts.rand ?? (() => 1);
    const w = [0, 1, 2].map(() => opts.perturbation * (r() * 2 - 1 || 1));
    w[this.spinIndex] = opts.spin;
    this.x = [1, 0, 0, 0, w[0], w[1], w[2]];
    this.method = opts.method;
    this.L0 = this.Lnorm();
    this.E0 = this.energy();
    this.lastSign = Math.sign(w[this.spinIndex]);
  }

  readonly method: "rk4" | "euler";

  step(dt: number): void {
    const I = this.I;
    this.x = step(this.x, dt, (s) => rigidBodyAttitudeDerivative(I, s), this.method === "euler" ? "euler" : "rk4", this.t);
    const n = Math.hypot(this.x[0], this.x[1], this.x[2], this.x[3]) || 1;
    for (let i = 0; i < 4; i++) this.x[i] /= n;
    this.t += dt;
    const sg = Math.sign(this.x[4 + this.spinIndex]);
    if (sg !== 0 && sg !== this.lastSign) {
      this.flips++;
      this.lastSign = sg;
    }
  }

  omega(): number[] {
    return [this.x[4], this.x[5], this.x[6]];
  }

  L(): number[] {
    return angularMomentumWorld(this.I, this.x);
  }

  Lnorm(): number {
    const L = this.L();
    return Math.hypot(L[0], L[1], L[2]);
  }

  energy(): number {
    return rotationalEnergy(this.I, this.omega());
  }

  /** Rotation C_IB (body → world) from the quaternion. */
  R(): number[][] {
    const [w, x, y, z] = this.x;
    return [
      [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
      [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
      [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
    ];
  }
}
