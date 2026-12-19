"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { FixedStepper } from "./fixed-step";

export interface FixedStepLoopOptions {
  /** Physics step (s). Default 0.001. */
  dt?: number;
  /** Max physics steps per animation frame (protects slow devices). Default 250. */
  maxSubsteps?: number;
  /** Start running on mount. Default true. */
  autoStart?: boolean;
  /** Sim seconds per wall-clock second. Default 1. */
  timeScale?: number;
  /** Called once per animation frame after the physics steps (update three objects / plots here). */
  onFrame?: (info: { t: number; alpha: number; steps: number }) => void;
}

export interface FixedStepLoop {
  running: boolean;
  pause: () => void;
  resume: () => void;
  toggle: () => void;
  /** Reset sim time to 0 (does not touch your state; reset it yourself). */
  resetTime: () => void;
  /** Advance exactly one physics step while paused. */
  stepOnce: () => void;
  /** Live stepper (t, dt, dropped). Read it in callbacks, not during render. */
  stepper: RefObject<FixedStepper>;
}

/**
 * requestAnimationFrame loop with a fixed physics step: `step(dt, t)` runs as many times as needed to
 * catch up with wall time (≤ maxSubsteps per frame), then `onFrame` renders once. Neither callback
 * causes a React render; keep sim state in refs and throttle readouts (useThrottledRender).
 * Accepts `useFixedStepLoop(step, dt, maxSubsteps)` or `useFixedStepLoop(step, { dt, … })`.
 */
export function useFixedStepLoop(step: (dt: number, t: number) => void, optsOrDt: number | FixedStepLoopOptions = {}, maxSubsteps?: number): FixedStepLoop {
  const opts: FixedStepLoopOptions = typeof optsOrDt === "number" ? { dt: optsOrDt, maxSubsteps } : optsOrDt;
  const { dt = 0.001, autoStart = true } = opts;
  const stepRef = useRef(step);
  const optsRef = useRef(opts);
  const [instance] = useState(() => new FixedStepper(dt, opts.maxSubsteps ?? 250));
  const stepper = useRef(instance);
  useLayoutEffect(() => {
    stepRef.current = step;
    optsRef.current = opts;
    stepper.current.dt = dt;
    stepper.current.maxSubsteps = opts.maxSubsteps ?? 250;
  });
  const [running, setRunning] = useState(autoStart);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const real = (now - last) / 1000;
      last = now;
      const s = stepper.current;
      const steps = s.advance(real, (h, t) => stepRef.current(h, t), optsRef.current.timeScale ?? 1);
      optsRef.current.onFrame?.({ t: s.t, alpha: s.accumulator / s.dt, steps });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const pause = useCallback(() => setRunning(false), []);
  const resume = useCallback(() => setRunning(true), []);
  const toggle = useCallback(() => setRunning((r) => !r), []);
  const resetTime = useCallback(() => stepper.current.reset(), []);
  const stepOnce = useCallback(() => {
    const s = stepper.current;
    stepRef.current(s.dt, s.t);
    s.t += s.dt;
    optsRef.current.onFrame?.({ t: s.t, alpha: 0, steps: 1 });
  }, []);
  return { running, pause, resume, toggle, resetTime, stepOnce, stepper };
}

/**
 * Re-render the calling component at most `hz` times per second while `active` (for numeric readouts
 * and "show the math" panels fed from refs). Returns a tick counter.
 */
export function useThrottledRender(hz = 10, active = true): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000 / hz);
    return () => clearInterval(id);
  }, [hz, active]);
  return tick;
}

/**
 * Sample a value from refs (sim state) `hz` times per second into React state, for readouts and
 * "show the math" panels. `get` may read refs; it is never called during render after the first one.
 */
export function useSampled<T>(get: () => T, hz = 8, active = true): T {
  const getRef = useRef(get);
  useLayoutEffect(() => {
    getRef.current = get;
  });
  const [value, setValue] = useState<T>(get);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setValue(getRef.current()), 1000 / hz);
    return () => clearInterval(id);
  }, [hz, active]);
  return value;
}
