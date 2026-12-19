/** One test result as returned by python/runner.py. */
export interface TestResult {
  name: string;
  status: "pass" | "fail" | "error";
  message: string;
}

/** The runner.py `run()` return value, plus grader-side flags. */
export interface GradeResult {
  ok: boolean;
  results: TestResult[];
  /** plot data a test file sets via __viz__ (dict of lists of numbers) */
  viz: Record<string, number[]>;
  stdout: string;
  load_error: string | null;
  /** true when the 10 s limit was hit and the worker was restarted */
  timedOut?: boolean;
  /** infrastructure error (Pyodide failed to load, worker crashed) */
  infraError?: string;
}

export type GraderStatus = "idle" | "loading" | "ready" | "running" | "error";

export interface GraderOptions {
  /** Pyodide index URL (folder with pyodide.js), default: pinned jsDelivr version */
  indexURL?: string;
  /** hard limit per run in ms, default 10 000 */
  timeoutMs?: number;
  /** extra Pyodide packages, default ["numpy"] */
  packages?: string[];
}
