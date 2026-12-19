/**
 * Deduplicating, rate-limited publisher for LabProps.onOutput. Values are sent when they change by
 * more than `epsilon`, at most every `intervalMs` per name, and the latest value is always flushed
 * (trailing edge), so a slider-target question sees the final value.
 */
type Sink = (name: string, value: number) => void;

export class OutputEmitter {
  private sent = new Map<string, number>();
  private pending = new Map<string, number>();
  private lastFlush = -Infinity;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    /** The onOutput callback: a getter, or a ref object read at flush time. */
    private sink: (() => Sink | undefined) | { current: Sink | undefined },
    private intervalMs = 100,
    private epsilon = 1e-9,
    private now: () => number = () => Date.now(),
  ) {}

  emit(name: string, value: number): void {
    if (!Number.isFinite(value)) return;
    const prev = this.pending.has(name) ? this.pending.get(name)! : this.sent.get(name);
    if (prev !== undefined && Math.abs(prev - value) <= this.epsilon) return;
    this.pending.set(name, value);
    this.schedule();
  }

  emitAll(values: Record<string, number>): void {
    for (const k of Object.keys(values)) this.emit(k, values[k]);
  }

  /** Send everything pending now. */
  flush(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.lastFlush = this.now();
    const fn = typeof this.sink === "function" ? this.sink() : this.sink.current;
    const batch = [...this.pending];
    this.pending.clear();
    for (const [k, v] of batch) {
      const old = this.sent.get(k);
      if (old !== undefined && Math.abs(old - v) <= this.epsilon) continue;
      this.sent.set(k, v);
      fn?.(k, v);
    }
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private schedule(): void {
    if (this.timer) return;
    const wait = this.lastFlush + this.intervalMs - this.now();
    if (wait <= 0) this.flush();
    else this.timer = setTimeout(() => this.flush(), wait);
  }
}
