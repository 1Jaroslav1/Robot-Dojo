/**
 * Contract between lesson pages / playground (owned by the web shell) and the labs
 * (owned by src/widgets/labs and src/shared/lab). Do not change without updating both sides.
 */
import type { ComponentType } from "react";

export type WidgetId = "frame-lab" | "arm-lab" | "dynamics-lab" | "control-lab" | "legged-lab" | "drone-lab" | "vector-lab" | "matrix-lab" | "math-lab";

export interface LabProps {
  /** Preset: topic.widget.params from content (e.g. { mode: "euler-zyx", showGimbalLock: true }), merged with URL state. */
  params: Record<string, unknown>;
  /** "lesson" = compact, embedded in a lesson page; "playground" = full page with all controls. */
  variant: "lesson" | "playground";
  /**
   * Named numeric outputs the lab publishes on every change (e.g. "ee_x", "manipulability", "energy_drift").
   * Used by slider-target quick-check questions and widget: acceptance criteria.
   */
  onOutput?: (name: string, value: number) => void;
}

export interface LabDefinition {
  id: WidgetId;
  title: string;
  /** short description for the playground index */
  description: string;
  /** supported params.mode values; the first is the default */
  modes: string[];
  load: () => Promise<{ default: ComponentType<LabProps> }>;
}
