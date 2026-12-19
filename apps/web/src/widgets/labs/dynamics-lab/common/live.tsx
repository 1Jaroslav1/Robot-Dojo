"use client";
import type { ReactNode } from "react";
import { useT } from "@/shared/i18n";
import { LabButton, useThrottledRender, type FixedStepLoop } from "@/shared/lab";

/**
 * Re-renders only itself `hz` times per second and calls `children()` for fresh values read from a
 * live simulation object. Keeps readouts and "show the math" panels off the physics path.
 */
export function Live({ hz = 10, active = true, children }: { hz?: number; active?: boolean; children: () => ReactNode }) {
  useThrottledRender(hz, active);
  return <>{children()}</>;
}

/** Play/Pause + single step buttons for a fixed-step loop. */
export function RunButtons({ loop, onStep }: { loop: FixedStepLoop; onStep?: () => void }) {
  const t = useT("labkit");
  return (
    <>
      <LabButton onClick={loop.toggle} pressed={!loop.running} title={loop.running ? t("run.pauseTitle") : t("run.resumeTitle")}>
        {loop.running ? t("run.pause") : t("run.play")}
      </LabButton>
      <LabButton onClick={onStep ?? loop.stepOnce} disabled={loop.running} title={t("run.stepTitle")}>
        {t("run.step")}
      </LabButton>
    </>
  );
}

/** True once every `period` seconds of sim time (for decimated plotting/logging). */
export class Every {
  private next = 0;
  constructor(private period: number) {}
  tick(t: number): boolean {
    if (t + 1e-12 < this.next) return false;
    this.next = t + this.period;
    return true;
  }
  reset(): void {
    this.next = 0;
  }
}

/** Plain-language units table used in readouts. */
export const U = { m: "m", deg: "deg", rad: "rad", rads: "rad/s", N: "N", Nm: "N·m", J: "J", s: "s", kg: "kg", pct: "%", ms: "ms", mm: "mm", cm: "cm", mps: "m/s" } as const;

/** Fixed-length 2D polyline history (e.g. tip trace) for canvas drawing. */
export class PointTrail {
  private xs: Float64Array;
  private ys: Float64Array;
  private n = 0;
  private head = 0;
  constructor(readonly capacity = 600) {
    this.xs = new Float64Array(capacity);
    this.ys = new Float64Array(capacity);
  }
  push(x: number, y: number): void {
    this.xs[this.head] = x;
    this.ys[this.head] = y;
    this.head = (this.head + 1) % this.capacity;
    this.n = Math.min(this.n + 1, this.capacity);
  }
  points(): number[][] {
    const out: number[][] = [];
    const start = (this.head - this.n + this.capacity) % this.capacity;
    for (let i = 0; i < this.n; i++) {
      const k = (start + i) % this.capacity;
      out.push([this.xs[k], this.ys[k]]);
    }
    return out;
  }
  clear(): void {
    this.n = 0;
    this.head = 0;
  }
}
