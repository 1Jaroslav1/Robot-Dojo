/**
 * Append-only time series storage for live plots. Fixed capacity: when full, the oldest samples
 * are dropped (ring-buffer semantics) but the data stays contiguous so uPlot can read typed-array
 * views without copying. Pushing is allocation-free; physics code may push at any rate and the
 * plot redraws at most once per animation frame.
 */
export class SeriesBuffer {
  readonly names: string[];
  readonly capacity: number;
  private cols: Float64Array[];
  private start = 0;
  private end = 0;
  /** Incremented on every change; plots compare it to decide whether to redraw. */
  version = 0;
  private listeners = new Set<() => void>();

  /** `names[0]` is the x column (e.g. "time (s)"), the rest are y series. */
  constructor(names: string[], capacity = 2000) {
    if (names.length < 2) throw new RangeError("SeriesBuffer needs an x column and at least one series");
    this.names = names.slice();
    this.capacity = Math.max(2, Math.floor(capacity));
    this.cols = names.map(() => new Float64Array(this.capacity * 2));
  }

  get length(): number {
    return this.end - this.start;
  }

  /** Append one sample: x then one value per series (missing values become NaN = gap). */
  push(x: number, ...ys: number[]): void {
    if (this.end === this.cols[0].length) {
      // compact: keep the newest capacity−1 samples at the front
      const keep = this.capacity - 1;
      for (const c of this.cols) c.copyWithin(0, this.end - keep, this.end);
      this.start = 0;
      this.end = keep;
    }
    this.cols[0][this.end] = x;
    for (let i = 1; i < this.cols.length; i++) this.cols[i][this.end] = ys[i - 1] ?? NaN;
    this.end++;
    if (this.end - this.start > this.capacity) this.start = this.end - this.capacity;
    this.touch();
  }

  clear(): void {
    this.start = 0;
    this.end = 0;
    this.touch();
  }

  /** Replace everything with the given columns (static plots). */
  set(columns: ArrayLike<number>[]): void {
    this.clear();
    const n = Math.min(this.capacity, ...columns.map((c) => c.length));
    for (let i = 0; i < n; i++) {
      this.cols[0][i] = columns[0][i];
      for (let k = 1; k < this.cols.length; k++) this.cols[k][i] = columns[k]?.[i] ?? NaN;
    }
    this.end = n;
    this.touch();
  }

  /** Typed-array views [x, y1, y2, …] of the stored samples (valid until the next push). */
  views(): Float64Array[] {
    return this.cols.map((c) => c.subarray(this.start, this.end));
  }

  /** Copies, for CSV export. */
  columns(): { name: string; values: number[] }[] {
    return this.names.map((name, i) => ({ name, values: Array.from(this.cols[i].subarray(this.start, this.end)) }));
  }

  last(series: number): number {
    return this.length ? this.cols[series + 1][this.end - 1] : NaN;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private touch(): void {
    this.version++;
    for (const l of this.listeners) l();
  }
}
