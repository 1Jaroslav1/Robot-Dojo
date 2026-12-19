"use client";
import { useEffect, useRef } from "react";
import type uPlotType from "uplot";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import type { SeriesBuffer } from "../series-buffer";
import { SERIES_COLORS, useLabTheme } from "../theme";
import { useCsvSource } from "./lab-shell-context";

export interface PlotProps {
  /** Data source: names[0] is x, the rest are series labels. */
  buffer: SeriesBuffer;
  /** Axis labels MUST carry units, e.g. "time (s)", "det C − 1 (–)". */
  xLabel: string;
  yLabel: string;
  title?: string;
  /**
   * Display names for the series (same order as buffer.names, x first). Defaults to buffer.names.
   * Buffer names stay machine ids: they are the CSV column names.
   */
  labels?: string[];
  /** Label of this plot in the exported CSV (column prefix when several sources). Default: title ?? yLabel. Keep it English. */
  csvLabel?: string;
  height?: number;
  /** Fixed y range; default auto. */
  yRange?: [number, number];
  /** Log-scale y (values ≤ 0 are not drawn). */
  yLog?: boolean;
  colors?: string[];
  /** Dashed series (by index). */
  dashed?: number[];
  /** Register this plot for the shell's Export CSV (default true). */
  exportCsv?: boolean;
  className?: string;
}

/**
 * uPlot wrapper bound to a SeriesBuffer. Pushing into the buffer never re-renders React; the plot
 * redraws at most once per animation frame. Rebuilt on theme change (light/dark axis colours).
 */
export function Plot({ buffer, xLabel, yLabel, title, labels, csvLabel, height = 200, yRange, yLog, colors = SERIES_COLORS, dashed = [], exportCsv = true, className }: PlotProps) {
  const ref = useRef<HTMLDivElement>(null);
  const theme = useLabTheme();
  const t = useT("labkit");
  useCsvSource(exportCsv ? (csvLabel ?? title ?? yLabel) : null, () => buffer.columns());
  const names = labels && labels.length === buffer.names.length ? labels : buffer.names;
  const namesKey = names.join("\u0000");
  const yKey = yRange ? yRange.join(",") : "";
  const dashKey = dashed.join(",");
  const colorKey = colors.join(",");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let plot: uPlotType | null = null;
    let cancelled = false;
    let raf = 0;
    let unsub = () => {};
    const ro = new ResizeObserver(() => plot?.setSize({ width: Math.max(200, el.clientWidth), height }));
    void import("uplot").then(({ default: uPlot }) => {
      if (cancelled) return;
      const axis = { stroke: theme.mutedForeground, grid: { stroke: theme.border, width: 1 }, ticks: { stroke: theme.border, width: 1 } };
      plot = new uPlot(
        {
          width: Math.max(200, el.clientWidth || 400),
          height,
          title,
          legend: { live: true },
          cursor: { drag: { x: false, y: false } },
          scales: {
            x: { time: false },
            y: yRange ? { auto: false, range: yRange } : yLog ? { distr: 3 } : { auto: true },
          },
          axes: [
            { ...axis, label: xLabel },
            { ...axis, label: yLabel, size: 60 },
          ],
          series: [
            { label: names[0] },
            ...names.slice(1).map((label, i) => ({
              label,
              stroke: colors[i % colors.length],
              width: 2,
              dash: dashKey.split(",").includes(String(i)) ? [6, 4] : undefined,
              points: { show: false },
            })),
          ],
        },
        buffer.views() as unknown as uPlotType.AlignedData,
        el,
      );
      let seen = buffer.version;
      const draw = () => {
        raf = 0;
        if (!plot || seen === buffer.version) return;
        seen = buffer.version;
        plot.setData(buffer.views() as unknown as uPlotType.AlignedData);
      };
      unsub = buffer.subscribe(() => {
        if (!raf) raf = requestAnimationFrame(draw);
      });
      ro.observe(el);
    });
    return () => {
      cancelled = true;
      unsub();
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      plot?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- series names, ranges and colours are keyed by content; rebuilding uPlot on every new array would drop its state
  }, [buffer, namesKey, xLabel, yLabel, title, height, yKey, yLog, dashKey, colorKey, theme.dark, theme.mutedForeground, theme.border]);

  return (
    <div className={cn("min-w-0", className)}>
      <div ref={ref} role="img" aria-label={t("plot.aria", { title: title ?? t("plot.plot"), series: names.slice(1).join(", "), y: yLabel, x: xLabel })} className="w-full text-foreground" />
    </div>
  );
}
