/**
 * Drone Lab core (no React): rd-core quadrotor (RK4, 1 ms, rotor lag), controllers at 1 kHz, seeded
 * gusty wind, min-snap references and a gate tracker for the race.
 * Conventions (DECISIONS P10): X configuration, rotors 1 FL, 2 RL, 3 RR, 4 FR; 1 and 3 spin CCW.
 */
import {
  DEFAULT_CASCADED_GAINS,
  DEFAULT_GEOMETRIC_GAINS,
  DEFAULT_QUAD,
  createCascadedController,
  geometricController,
  minimumSnapTrajectory,
  quadHoverSpeed,
  quadInitialState,
  quadRotation,
  quadStep,
  so3AttitudeError,
  type CascadedController,
  type CascadedGains,
  type GeometricGains,
  type MinSnapTrajectory,
  type QuadParams,
  type QuadReference,
} from "@robot-dojo/rd-core";
import { mulberry32 } from "@/shared/lib/rng";

export type DroneMode = "rotors" | "cascaded" | "geometric" | "min-snap" | "race";

/** Seeded wind: mean speed U along heading ψ plus Ornstein–Uhlenbeck gusts (σ = 0.3 U, τ = 1.5 s). */
export class WindModel {
  private rand: () => number;
  private g = [0, 0, 0];
  private spare: number | null = null;
  vec = [0, 0, 0];

  constructor(
    public speed: number,
    public heading: number,
    seed: number,
    private tau = 1.5,
  ) {
    this.rand = mulberry32(seed);
    this.update(0);
  }

  private normal(): number {
    if (this.spare !== null) {
      const s = this.spare;
      this.spare = null;
      return s;
    }
    const u = Math.max(1e-12, this.rand());
    const v = this.rand();
    const r = Math.sqrt(-2 * Math.log(u));
    this.spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  }

  update(dt: number): number[] {
    const sigma = 0.3 * this.speed;
    if (dt > 0) for (let i = 0; i < 3; i++) this.g[i] += (-this.g[i] / this.tau) * dt + sigma * Math.sqrt((2 * dt) / this.tau) * this.normal() * (i === 2 ? 0.3 : 1);
    this.vec = [this.speed * Math.cos(this.heading) + this.g[0], this.speed * Math.sin(this.heading) + this.g[1], this.g[2]];
    return this.vec;
  }
}

export interface Gate {
  p: number[];
  /** unit normal: direction of flight through the gate */
  n: number[];
}

/**
 * Closest-approach error per gate, gates in order. A gate is passed when the drone crosses its plane
 * (in the flight direction) within 1 m of the centre; its error is the closest approach while active.
 */
export class GateTracker {
  active = 0;
  errors: number[] = [];
  private best = Infinity;
  private lastS: number | null = null;

  constructor(readonly gates: Gate[]) {}

  get done(): boolean {
    return this.active >= this.gates.length;
  }

  update(p: ArrayLike<number>): boolean {
    if (this.done) return false;
    const g = this.gates[this.active];
    const d = [p[0] - g.p[0], p[1] - g.p[1], p[2] - g.p[2]];
    const dist = Math.hypot(d[0], d[1], d[2]);
    this.best = Math.min(this.best, dist);
    const s = d[0] * g.n[0] + d[1] * g.n[1] + d[2] * g.n[2];
    const inPlane = Math.sqrt(Math.max(0, dist * dist - s * s));
    let passed = false;
    if (this.lastS !== null && this.lastS < 0 && s >= 0 && inPlane < 1) {
      this.errors.push(this.best);
      this.active++;
      this.best = Infinity;
      this.lastS = null;
      passed = true;
    } else this.lastS = s;
    return passed;
  }

  maxError(): number {
    return this.errors.length ? Math.max(...this.errors) : NaN;
  }
}

export const RACE_START = [-4.5, -3, 1];
export const RACE_GATES: Gate[] = [
  { p: [-1, -3, 1.5], n: [1, 0, 0] },
  { p: [3, -2, 2], n: [0.6, 0.8, 0] },
  { p: [4, 2, 1.5], n: [0, 1, 0] },
  { p: [0, 4, 2.5], n: [-1, 0, 0] },
  { p: [-4, 2, 1.5], n: [0, -1, 0] },
  { p: [-3.5, -1.2, 1.2], n: [0.45, -0.89, 0] },
];
export const RACE_END = [-1.5, -2.6, 1.2];

export const WAYPOINT_SETS: Record<string, number[][]> = {
  square: [
    [2, 0, 1.5],
    [2, 2, 2],
    [0, 2, 1.5],
    [0, 0, 1.5],
  ],
  zigzag: [
    [1.5, -1, 1.2],
    [3, 1, 2.2],
    [4.5, -1, 1.2],
    [0, 0, 1.5],
  ],
  vertical: [
    [0, 0, 3],
    [0, 0, 0.8],
    [0, 0, 1.5],
  ],
};

/** Segment durations proportional to distance at an average speed (min 0.5 s). */
export function allocateTimes(points: number[][], speed: number): number[] {
  const out: number[] = [];
  for (let i = 1; i < points.length; i++) out.push(Math.max(0.5, Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]) / Math.max(0.1, speed)));
  return out;
}

export function raceTrajectory(speed: number): MinSnapTrajectory {
  const pts = [RACE_START, ...RACE_GATES.map((g) => g.p), RACE_END];
  return minimumSnapTrajectory(pts, allocateTimes(pts, speed));
}

function quatAboutAxis(axis: number[], angle: number): number[] {
  const s = Math.sin(angle / 2);
  return [Math.cos(angle / 2), axis[0] * s, axis[1] * s, axis[2] * s];
}

export interface DroneOptions {
  mode: DroneMode;
  seed: number;
  windSpeed: number;
  windHeading: number;
  cascaded?: CascadedGains;
  geometric?: GeometricGains;
  waypoints?: number[][];
  trajectory?: MinSnapTrajectory;
  hover?: number[];
}

export class DroneSim {
  readonly P: QuadParams = DEFAULT_QUAD;
  readonly mode: DroneMode;
  x: number[];
  t = 0;
  omegaCmd: number[];
  pin = true;
  readonly hover: number[];
  readonly wind: WindModel;
  cascaded: CascadedController;
  geoGains: GeometricGains;
  waypoints: number[][];
  wpIndex = 0;
  traj: MinSnapTrajectory | null;
  readonly gates: GateTracker | null;
  collisions = 0;
  finishTime = NaN;
  maxWind = 0;
  private e2 = 0;
  private outside = false;
  private crashed = false;
  /** visual rotor angles (rad) */
  readonly spin = [0, 0, 0, 0];

  constructor(o: DroneOptions) {
    this.mode = o.mode;
    const hs = quadHoverSpeed(this.P);
    this.hover = o.hover ?? (o.mode === "race" ? RACE_START.slice() : [0, 0, 1.5]);
    this.x = quadInitialState({ p: this.hover, params: this.P });
    this.omegaCmd = [hs, hs, hs, hs];
    this.wind = new WindModel(o.windSpeed, o.windHeading, o.seed);
    this.cascaded = createCascadedController(this.P, o.cascaded ?? DEFAULT_CASCADED_GAINS);
    this.geoGains = o.geometric ?? DEFAULT_GEOMETRIC_GAINS;
    this.waypoints = o.waypoints ?? WAYPOINT_SETS.square;
    this.traj = o.trajectory ?? null;
    this.gates = o.mode === "race" ? new GateTracker(RACE_GATES) : null;
  }

  setCascadedGains(g: CascadedGains): void {
    this.cascaded = createCascadedController(this.P, g);
  }

  setPin(pin: boolean): void {
    this.pin = pin;
  }

  setGeometricGains(g: GeometricGains): void {
    this.geoGains = g;
  }

  setWind(speed: number, heading: number): void {
    this.wind.speed = speed;
    this.wind.heading = heading;
  }

  setRotors(w: number[]): void {
    this.omegaCmd = w.slice(0, 4);
  }

  /** Rotate the drone by `angle` about a body axis (0 roll x, 1 pitch y) — the geometric-control "flip". */
  flip(axis: 0 | 1, angle: number): void {
    const q = quatAboutAxis(axis === 0 ? [1, 0, 0] : [0, 1, 0], angle);
    this.x[6] = q[0];
    this.x[7] = q[1];
    this.x[8] = q[2];
    this.x[9] = q[3];
    for (let i = 10; i < 13; i++) this.x[i] = 0;
  }

  nextWaypoint(): void {
    this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
  }

  reference(t = this.t): QuadReference {
    if ((this.mode === "min-snap" || this.mode === "race") && this.traj) {
      return { p: this.traj.evaluate(t), v: this.traj.evaluate(t, 1), a: this.traj.evaluate(t, 2), yaw: 0 };
    }
    if (this.mode === "cascaded") return { p: this.waypoints[this.wpIndex], yaw: 0 };
    return { p: this.hover, yaw: 0 };
  }

  step(dt: number): void {
    const wind = this.mode === "cascaded" || this.mode === "race" ? this.wind.update(dt) : null;
    if (wind) this.maxWind = Math.max(this.maxWind, Math.hypot(wind[0], wind[1], wind[2]));
    const ref = this.reference();
    let cmd = this.omegaCmd;
    if (this.mode === "cascaded") cmd = this.cascaded.update(this.x, ref, dt);
    else if (this.mode !== "rotors") cmd = geometricController(this.P, this.x, ref, this.geoGains).omegaCmd;
    quadStep(this.P, this.x, cmd, dt, wind, this.x);
    this.t += dt;
    for (let i = 0; i < 4; i++) this.spin[i] += (i % 2 === 0 ? 1 : -1) * this.x[13 + i] * dt * 0.05;
    if (this.mode === "rotors" && this.pin) {
      for (let i = 0; i < 3; i++) {
        this.x[i] = this.hover[i];
        this.x[3 + i] = 0;
      }
    }
    // ground
    if (this.x[2] < 0) {
      if (this.x[5] < -2 && !this.crashed) {
        this.collisions++;
        this.crashed = true;
      }
      this.x[2] = 0;
      for (let i = 3; i < 6; i++) this.x[i] = 0;
    } else if (this.x[2] > 0.3) this.crashed = false;
    if (this.mode === "race") {
      const out = Math.abs(this.x[0]) > 7 || Math.abs(this.x[1]) > 7 || this.x[2] > 5;
      if (out && !this.outside) this.collisions++;
      this.outside = out;
      if (this.gates && !this.gates.done) {
        this.gates.update(this.x);
        if (this.gates.done) this.finishTime = this.t;
      }
    }
    if (this.mode === "cascaded") {
      const w = this.waypoints[this.wpIndex];
      if (Math.hypot(this.x[0] - w[0], this.x[1] - w[1], this.x[2] - w[2]) < 0.15 && Math.hypot(this.x[3], this.x[4], this.x[5]) < 0.3) this.nextWaypoint();
    }
    const e = this.positionError();
    this.e2 += dt * (e * e - this.e2);
    if (!this.x.every(Number.isFinite)) {
      this.x = quadInitialState({ p: this.hover, params: this.P });
      this.collisions++;
    }
  }

  positionError(): number {
    const r = this.reference().p;
    return Math.hypot(this.x[0] - r[0], this.x[1] - r[1], this.x[2] - r[2]);
  }

  positionErrorRms(): number {
    return Math.sqrt(Math.max(0, this.e2));
  }

  /** rotor thrusts f_i = k Ω_i² (N) */
  thrusts(): number[] {
    return [13, 14, 15, 16].map((i) => this.P.k * this.x[i] * this.x[i]);
  }

  R(): number[][] {
    return quadRotation(this.x);
  }

  /** angle between the current and the desired attitude (rad), geometric mode */
  attitudeError(): number {
    const ref = this.reference();
    const Rd = geometricController(this.P, this.x, ref, this.geoGains).Rd;
    const R = this.R();
    let tr = 0;
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) tr += Rd[k][i] * R[k][i];
    return Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
  }

  attitudeErrorVector(): number[] {
    const Rd = geometricController(this.P, this.x, this.reference(), this.geoGains).Rd;
    return so3AttitudeError(this.R(), Rd);
  }

  /** roll, pitch, yaw (ZYX) in rad */
  euler(): number[] {
    const R = this.R();
    return [Math.atan2(R[2][1], R[2][2]), Math.asin(Math.max(-1, Math.min(1, -R[2][0]))), Math.atan2(R[1][0], R[0][0])];
  }
}
