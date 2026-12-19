/**
 * Step-response metrics from sampled data (pure, unit-tested).
 *
 * Definitions (standard control texts, applied to whatever value the response settles at):
 *  - final value y∞ = mean of the samples in the last `tailWindow` seconds,
 *  - overshoot % = max excursion beyond y∞ in the step direction / |y∞ − y0| · 100 (≥ 0),
 *  - settling time = time after the step of the last sample outside the band |y − y∞| ≤ band,
 *    band = max(bandFrac · |y∞ − y0|, minBand),
 *  - steady-state error = r − y∞ (reference minus final value).
 * The response counts as settled only when the tail is quiet (peak-to-peak < band).
 */
export interface StepResult {
  overshootPct: number;
  settlingTime: number;
  steadyStateError: number;
  finalValue: number;
  settled: boolean;
}

export interface StepMetricOptions {
  bandFrac?: number;
  minBand?: number;
  tailWindow?: number;
}

export function stepMetrics(t: ArrayLike<number>, y: ArrayLike<number>, y0: number, r: number, opts: StepMetricOptions = {}): StepResult {
  const bandFrac = opts.bandFrac ?? 0.02;
  const minBand = opts.minBand ?? 1e-6;
  const tail = opts.tailWindow ?? 0.3;
  const n = Math.min(t.length, y.length);
  if (n < 2) return { overshootPct: 0, settlingTime: NaN, steadyStateError: r - (n ? y[n - 1] : y0), finalValue: n ? y[n - 1] : y0, settled: false };
  const t0 = t[0];
  const tEnd = t[n - 1];
  let sum = 0;
  let cnt = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = n - 1; i >= 0 && t[i] >= tEnd - tail; i--) {
    sum += y[i];
    cnt++;
    lo = Math.min(lo, y[i]);
    hi = Math.max(hi, y[i]);
  }
  const yf = sum / cnt;
  const span = yf - y0;
  const dir = Math.sign(span) || Math.sign(r - y0) || 1;
  const band = Math.max(bandFrac * Math.abs(span), minBand);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, (y[i] - yf) * dir);
  const overshootPct = Math.abs(span) > minBand ? (peak / Math.abs(span)) * 100 : 0;
  let lastOut = -1;
  for (let i = 0; i < n; i++) if (Math.abs(y[i] - yf) > band) lastOut = i;
  const settled = hi - lo < band && tEnd - t0 > tail;
  const settlingTime = lastOut < 0 ? 0 : lastOut === n - 1 ? NaN : t[lastOut + 1] - t0;
  return { overshootPct, settlingTime: settled ? settlingTime : NaN, steadyStateError: r - yf, finalValue: yf, settled };
}

/** Records one step (per coordinate) from the moment the reference changes. */
export class StepRecorder {
  t: number[] = [];
  y: number[][] = [];
  y0: number[] = [];
  r: number[] = [];

  start(t: number, y0: ArrayLike<number>, r: ArrayLike<number>): void {
    this.t = [t];
    this.y0 = Array.from(y0);
    this.r = Array.from(r);
    this.y = Array.from(y0, (v) => [v]);
  }

  push(t: number, y: ArrayLike<number>): void {
    if (!this.y.length) return;
    this.t.push(t);
    for (let i = 0; i < this.y.length; i++) this.y[i].push(y[i]);
    // keep at most 30 s at the logging rate
    if (this.t.length > 6000) {
      this.t.splice(0, 1000);
      for (const c of this.y) c.splice(0, 1000);
    }
  }

  results(opts?: StepMetricOptions): StepResult[] {
    return this.y.map((c, i) => stepMetrics(this.t, c, this.y0[i], this.r[i], opts));
  }

  get elapsed(): number {
    return this.t.length ? this.t[this.t.length - 1] - this.t[0] : 0;
  }
}
