/**
 * Fixed-step accumulator: decouples the physics step (e.g. 1 ms) from the render rate (rAF).
 * Pure so it can be unit-tested; `useFixedStepLoop` (loop.ts) drives it from requestAnimationFrame.
 */
export class FixedStepper {
  dt: number;
  maxSubsteps: number;
  /** Simulated time (s). */
  t = 0;
  /** Leftover real time not yet simulated (s), always < dt after advance(). */
  accumulator = 0;
  /** Steps skipped because a frame needed more than maxSubsteps (the sim then runs slower than real time). */
  dropped = 0;

  constructor(dt = 0.001, maxSubsteps = 250) {
    if (!(dt > 0)) throw new RangeError("FixedStepper: dt must be > 0");
    this.dt = dt;
    this.maxSubsteps = Math.max(1, Math.floor(maxSubsteps));
  }

  /**
   * Advance by `realDt` seconds of wall time (scaled by `timeScale`), calling `step(dt, t)` for every
   * whole physics step. Returns the number of steps taken. The interpolation factor for rendering is
   * `accumulator / dt`.
   */
  advance(realDt: number, step: (dt: number, t: number) => void, timeScale = 1): number {
    if (!(realDt > 0)) return 0;
    this.accumulator += Math.min(realDt, 0.25) * timeScale;
    let n = 0;
    while (this.accumulator >= this.dt - 1e-12 && n < this.maxSubsteps) {
      step(this.dt, this.t);
      this.t += this.dt;
      this.accumulator -= this.dt;
      n++;
    }
    if (this.accumulator >= this.dt) {
      const skip = Math.floor(this.accumulator / this.dt);
      this.dropped += skip;
      this.accumulator -= skip * this.dt;
    }
    return n;
  }

  reset(): void {
    this.t = 0;
    this.accumulator = 0;
    this.dropped = 0;
  }
}
