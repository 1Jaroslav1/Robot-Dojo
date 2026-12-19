import { RUNNER_SOURCE } from "./runner-source.generated";
import { buildWorkerSource } from "./worker-source";
import type { GradeResult, GraderOptions, GraderStatus } from "./types";

/** Pinned Pyodide release (DECISIONS E6). Python 3.14, numpy 2.4. */
export const PYODIDE_VERSION = "314.0.8";
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
export const DEFAULT_TIMEOUT_MS = 10_000;

type Listener = (s: GraderStatus, error?: string) => void;

interface Pending {
  id: number;
  resolve: (r: GradeResult) => void;
  timer?: ReturnType<typeof setTimeout>;
}

function failure(message: string, extra: Partial<GradeResult> = {}): GradeResult {
  return { ok: false, results: [], viz: {}, stdout: "", load_error: null, infraError: message, ...extra };
}

/**
 * Runs learner code + tests in a Pyodide worker. Loads Pyodide once and keeps the worker;
 * a run that exceeds the time limit terminates the worker and a fresh one is spawned.
 * Runs are serialised (one at a time).
 */
export class Grader {
  private worker: Worker | null = null;
  private readyPromise: Promise<void> | null = null;
  private status: GraderStatus = "idle";
  private lastError: string | undefined;
  private listeners = new Set<Listener>();
  private pending: Pending | null = null;
  private seq = 0;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly indexURL: string;
  private readonly timeoutMs: number;
  private readonly packages: string[];

  constructor(opts: GraderOptions = {}) {
    this.indexURL = opts.indexURL ?? PYODIDE_INDEX_URL;
    this.timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.packages = opts.packages ?? ["numpy"];
  }

  getStatus(): GraderStatus {
    return this.status;
  }
  getError(): string | undefined {
    return this.lastError;
  }
  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private setStatus(s: GraderStatus, error?: string) {
    this.status = s;
    this.lastError = error;
    this.listeners.forEach((l) => l(s, error));
  }

  /** Start downloading Pyodide (idempotent). */
  load(): Promise<void> {
    if (this.readyPromise) return this.readyPromise;
    this.setStatus("loading");
    const src = buildWorkerSource(this.indexURL, this.packages, RUNNER_SOURCE);
    const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
    const worker = new Worker(url, { type: "module" });
    // the worker fetches its script asynchronously; revoke the blob URL only after it has started
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    this.worker = worker;
    this.readyPromise = new Promise<void>((resolve, reject) => {
      worker.onmessage = (e: MessageEvent) => {
        const m = e.data;
        if (m?.type === "ready") {
          this.setStatus("ready");
          resolve();
        } else if (m?.type === "load-error") {
          this.setStatus("error", m.error);
          this.resetWorker();
          reject(new Error(m.error));
        } else if (m?.type === "result") {
          this.onResult(m);
        }
      };
      worker.onerror = (e) => {
        const msg = e.message || "worker error";
        if (this.status === "loading") {
          this.setStatus("error", msg);
          this.resetWorker();
          reject(new Error(msg));
        } else if (this.pending) {
          this.finish(failure(msg));
        }
      };
    });
    return this.readyPromise;
  }

  private resetWorker() {
    this.worker?.terminate();
    this.worker = null;
    this.readyPromise = null;
  }

  private onResult(m: { id: number; result?: GradeResult; error?: string }) {
    if (!this.pending || this.pending.id !== m.id) return;
    if (m.error) this.finish(failure(m.error));
    else this.finish(normalise(m.result));
  }

  private finish(r: GradeResult) {
    const p = this.pending;
    if (!p) return;
    if (p.timer) clearTimeout(p.timer);
    this.pending = null;
    if (this.worker) this.setStatus("ready");
    p.resolve(r);
  }

  /** Run learner sources then test sources (runner.py contract). Never rejects. */
  run(learner: string | string[], tests: string | string[]): Promise<GradeResult> {
    const job = this.queue.then(() => this.runNow(learner, tests));
    this.queue = job.catch(() => undefined);
    return job;
  }

  private async runNow(learner: string | string[], tests: string | string[]): Promise<GradeResult> {
    try {
      await this.load();
    } catch (e) {
      return failure(`Python runtime failed to load: ${(e as Error).message}`);
    }
    const worker = this.worker!;
    const id = ++this.seq;
    this.setStatus("running");
    return new Promise<GradeResult>((resolve) => {
      this.pending = { id, resolve };
      this.pending.timer = setTimeout(() => {
        // hard limit: kill the worker, start a fresh one in the background
        this.pending = null;
        this.resetWorker();
        this.setStatus("idle");
        void this.load().catch(() => undefined);
        resolve({
          ok: false,
          results: [{ name: "time_limit", status: "error", message: `Time limit of ${this.timeoutMs / 1000} s exceeded. Check for infinite loops.` }],
          viz: {},
          stdout: "",
          load_error: null,
          timedOut: true,
        });
      }, this.timeoutMs);
      worker.postMessage({ type: "run", id, learner: toArr(learner), tests: toArr(tests) });
    });
  }

  dispose() {
    this.resetWorker();
    this.setStatus("idle");
  }
}

const toArr = (x: string | string[]) => (Array.isArray(x) ? x : [x]);

function normalise(r: unknown): GradeResult {
  const o = (r ?? {}) as Partial<GradeResult> & { viz?: unknown };
  const viz: Record<string, number[]> = {};
  if (o.viz && typeof o.viz === "object")
    for (const [k, v] of Object.entries(o.viz as Record<string, unknown>))
      if (Array.isArray(v)) viz[k] = v.map(Number);
  return {
    ok: Boolean(o.ok),
    results: Array.isArray(o.results) ? o.results : [],
    viz,
    stdout: typeof o.stdout === "string" ? o.stdout : "",
    load_error: o.load_error ?? null,
  };
}

let shared: Grader | null = null;
/** Process-wide grader (one Pyodide per tab). */
export function getGrader(): Grader {
  if (!shared) {
    shared = new Grader();
    // exposed for e2e smoke tests and debugging in the console
    if (typeof window !== "undefined") (window as unknown as { __robotDojoGrader?: Grader }).__robotDojoGrader = shared;
  }
  return shared;
}
