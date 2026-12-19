"use client";
import { useCallback, useSyncExternalStore } from "react";
import { getGrader } from "./grader";
import type { GradeResult, GraderStatus } from "./types";

/**
 * React hook over the shared grader. `status` drives the loading UI
 * ("loading" while Pyodide downloads, "running" during a run).
 */
export function useGrader(): {
  status: GraderStatus;
  error: string | undefined;
  run: (learner: string | string[], tests: string | string[]) => Promise<GradeResult>;
  load: () => Promise<void>;
} {
  const status = useSyncExternalStore(
    (cb) => getGrader().subscribe(cb),
    () => getGrader().getStatus(),
    () => "idle" as GraderStatus,
  );
  const error = status === "error" ? getGrader().getError() : undefined;
  const run = useCallback((l: string | string[], t: string | string[]) => getGrader().run(l, t), []);
  const load = useCallback(() => getGrader().load().catch(() => undefined), []);
  return { status, error, run, load };
}
