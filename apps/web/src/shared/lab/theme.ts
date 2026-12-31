"use client";
import { useEffect, useState } from "react";

export interface LabTheme {
  dark: boolean;
  background: string;
  foreground: string;
  muted: string;
  mutedForeground: string;
  border: string;
  primary: string;
  danger: string;
  success: string;
  warning: string;
}

/** Axis colours of the RGB triad (x red, y green, z blue), readable on light and dark. */
export const AXIS_COLORS = { x: "#e03131", y: "#2f9e44", z: "#1c7ed6" } as const;
/** Series palette shared by plots and 3D overlays (index-stable). */
export const SERIES_COLORS = ["#2f6fe0", "#e8590c", "#2b8a3e", "#ae3ec9", "#c92a2a", "#1098ad", "#f08c00"];

/**
 * Named colours for 3D objects and canvas overlays, readable on light and dark backgrounds.
 * Labs use these names instead of hex values, so one palette owns every lab colour.
 */
export const LAB_COLORS = {
  /** Robot links */
  link: "#5c7cfa",
  /** Joints, neutral bodies, helper lines */
  neutral: "#868e96",
  /** Gripper fingers, links and palm */
  gripper: "#7cb518",
  /** Gripper flange and collar (bare metal) */
  gripperBody: "#ced4da",
  /** Targets, goals and desired paths */
  target: "#f59f00",
  /** Main quantity: actual path, velocity, the method being taught */
  primary: "#2f6fe0",
  /** Compared quantity: force, the naive method, reach limits */
  secondary: "#e8590c",
  /** Reachable or planned regions */
  positive: "#2b8a3e",
  /** Extra overlays: null space, rotation axis, disturbances */
  accent: "#ae3ec9",
  /** Dark vectors drawn on the light grid */
  ink: "#212529",
  /** Fixed structure: frames, posts */
  structure: "#495057",
  /** Warnings and the forward marker */
  alert: "#e03131",
  /** Thrust and force arrows */
  thrust: "#f08c00",
  /** Alternating second colour, such as every other race gate */
  alternate: "#1098ad",
  /** Ghost or invalid bodies */
  ghost: "#748ffc",
  /** Counter-rotating rotors */
  rotorCcw: "#1c7ed6",
  /** Halo around canvas markers */
  halo: "#ffffff",
  /** The three Euler rotation axes, in rotation order */
  eulerAxes: ["#7048e8", "#f08c00", "#0ca678"],
} as const;

const FALLBACK: LabTheme = {
  dark: false,
  background: "#faf9f7",
  foreground: "#17181a",
  muted: "#f1efeb",
  mutedForeground: "#5a5c61",
  border: "#dedbd5",
  primary: "#c4321d",
  danger: "#9f1239",
  success: "#17733a",
  warning: "#8a5a00",
};

function read(): LabTheme {
  if (typeof document === "undefined") return FALLBACK;
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
  return {
    dark: document.documentElement.classList.contains("dark"),
    background: v("--background", FALLBACK.background),
    foreground: v("--foreground", FALLBACK.foreground),
    muted: v("--muted", FALLBACK.muted),
    mutedForeground: v("--muted-foreground", FALLBACK.mutedForeground),
    border: v("--border", FALLBACK.border),
    primary: v("--primary", FALLBACK.primary),
    danger: v("--danger", FALLBACK.danger),
    success: v("--success", FALLBACK.success),
    warning: v("--warning", FALLBACK.warning),
  };
}

/** Current site theme colours (CSS variables), updated when the `dark` class on <html> changes. */
export function useLabTheme(): LabTheme {
  const [theme, setTheme] = useState<LabTheme>(read);
  useEffect(() => {
    const el = document.documentElement;
    const mo = new MutationObserver(() => setTheme(read()));
    mo.observe(el, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => mo.disconnect();
  }, []);
  return theme;
}
