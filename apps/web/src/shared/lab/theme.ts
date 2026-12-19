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

const FALLBACK: LabTheme = {
  dark: false,
  background: "#fbfbfa",
  foreground: "#1c1d21",
  muted: "#f0f1f3",
  mutedForeground: "#555a64",
  border: "#d9dce1",
  primary: "#2251cc",
  danger: "#b42318",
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
