"use client";
import { useEffect, useRef } from "react";
import type uPlotType from "uplot";

export interface PlotSeries {
  label: string;
  values: number[];
}

const COLORS = ["#2f6fe0", "#d9480f", "#2b8a3e", "#ae3ec9", "#e8590c", "#1098ad"];

/** Line plot with uPlot. x defaults to the sample index. Axis labels should carry units. */
export function Plot({ x, series, xLabel, yLabel, height = 240, title }: { x?: number[]; series: PlotSeries[]; xLabel: string; yLabel: string; height?: number; title?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !series.length) return;
    let plot: uPlotType | null = null;
    let cancelled = false;
    void import("uplot").then(({ default: uPlot }) => {
      if (cancelled) return;
      const n = Math.max(...series.map((s) => s.values.length));
      const xs = x && x.length === n ? x : Array.from({ length: n }, (_, i) => i);
      const axisColor = getComputedStyle(document.documentElement).getPropertyValue("--muted-foreground") || "#555";
      plot = new uPlot(
        {
          width: el.clientWidth || 600,
          height,
          title,
          scales: { x: { time: false } },
          axes: [
            { label: xLabel, stroke: axisColor },
            { label: yLabel, stroke: axisColor },
          ],
          series: [{ label: xLabel }, ...series.map((s, i) => ({ label: s.label, stroke: COLORS[i % COLORS.length], width: 2 }))],
        },
        [xs, ...series.map((s) => s.values)] as uPlotType.AlignedData,
        el,
      );
    });
    const ro = new ResizeObserver(() => plot?.setSize({ width: el.clientWidth, height }));
    ro.observe(el);
    return () => {
      cancelled = true;
      ro.disconnect();
      plot?.destroy();
    };
  }, [x, series, xLabel, yLabel, height, title]);
  return <div ref={ref} role="img" aria-label={`${title ?? "Plot"}: ${series.map((s) => s.label).join(", ")} against ${xLabel}`} className="w-full" />;
}
