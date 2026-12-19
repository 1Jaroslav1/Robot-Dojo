"use client";
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { viridis } from "../colormap";
import { useT } from "@/shared/i18n";
import { useFmt } from "../format";
import { useLabTheme, LAB_COLORS } from "../theme";

export interface HeatmapProps {
  /** Row-major values, values[iy * nx + ix]; iy = 0 is the bottom row (y = yRange[0]). */
  values: ArrayLike<number>;
  nx: number;
  ny: number;
  xRange: [number, number];
  yRange: [number, number];
  /** Axis labels with units, e.g. "q1 (deg)". */
  xLabel: string;
  yLabel: string;
  /** Colour-scale label with unit, e.g. "w (m²)". */
  valueLabel: string;
  /** Current point marker in axis units. */
  marker?: [number, number];
  /** Click / drag / arrow keys pick a point (axis units). */
  onPick?: (x: number, y: number) => void;
  /** Step for arrow keys (axis units). */
  keyStep?: number;
  height?: number;
  className?: string;
}

/** Canvas heatmap with axes, colour bar and a draggable marker (keyboard: arrows move the marker). */
export function Heatmap({ values, nx, ny, xRange, yRange, xLabel, yLabel, valueLabel, marker, onPick, keyStep, height = 220, className }: HeatmapProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLCanvasElement | null>(null);
  const theme = useLabTheme();
  const t = useT("labkit");
  const f = useFmt();
  let vmin = Infinity;
  let vmax = -Infinity;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (Number.isFinite(v)) {
      if (v < vmin) vmin = v;
      if (v > vmax) vmax = v;
    }
  }
  if (!Number.isFinite(vmin)) vmin = vmax = 0;

  // offscreen image of the field (only when data change)
  useEffect(() => {
    const off = document.createElement("canvas");
    off.width = nx;
    off.height = ny;
    const ctx = off.getContext("2d");
    if (!ctx) return;
    const data = ctx.createImageData(nx, ny);
    const span = vmax - vmin || 1;
    for (let iy = 0; iy < ny; iy++)
      for (let ix = 0; ix < nx; ix++) {
        const [r, g, b] = viridis((values[iy * nx + ix] - vmin) / span);
        const o = ((ny - 1 - iy) * nx + ix) * 4;
        data.data[o] = r;
        data.data[o + 1] = g;
        data.data[o + 2] = b;
        data.data[o + 3] = 255;
      }
    ctx.putImageData(data, 0, 0);
    img.current = off;
  }, [values, nx, ny, vmin, vmax]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !img.current) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img.current, 0, 0, w, h);
    if (marker) {
      const px = ((marker[0] - xRange[0]) / (xRange[1] - xRange[0])) * w;
      const py = h - ((marker[1] - yRange[0]) / (yRange[1] - yRange[0])) * h;
      ctx.lineWidth = 2;
      ctx.strokeStyle = LAB_COLORS.halo;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = LAB_COLORS.alert;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  const pick = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!onPick) return;
    const r = e.currentTarget.getBoundingClientRect();
    const fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const fy = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
    onPick(xRange[0] + fx * (xRange[1] - xRange[0]), yRange[0] + fy * (yRange[1] - yRange[0]));
  };
  const onKey = (e: KeyboardEvent) => {
    if (!onPick || !marker) return;
    const sx = keyStep ?? (xRange[1] - xRange[0]) / nx;
    const sy = keyStep ?? (yRange[1] - yRange[0]) / ny;
    const d: Record<string, [number, number]> = { ArrowLeft: [-sx, 0], ArrowRight: [sx, 0], ArrowUp: [0, sy], ArrowDown: [0, -sy] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    onPick(Math.min(xRange[1], Math.max(xRange[0], marker[0] + m[0])), Math.min(yRange[1], Math.max(yRange[0], marker[1] + m[1])));
  };

  const stops = Array.from({ length: 8 }, (_, i) => {
    const [r, g, b] = viridis(i / 7);
    return `rgb(${r},${g},${b}) ${(i / 7) * 100}%`;
  }).join(",");

  return (
    <figure className={cn("space-y-1", className)}>
      <div className="flex gap-2">
        <div className="flex w-5 items-center justify-center">
          <span className="-rotate-90 whitespace-nowrap text-xs text-muted-foreground">{yLabel}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
            <span>{f(yRange[1], 0)}</span>
          </div>
          <canvas
            ref={canvas}
            tabIndex={onPick ? 0 : -1}
            role="img"
            aria-label={`${t("heatmap.aria", { value: valueLabel, x: xLabel, y: yLabel, min: f(vmin), max: f(vmax) })}${marker ? t("heatmap.marker", { x: f(marker[0], 1), y: f(marker[1], 1) }) : ""}. ${onPick ? t("heatmap.pick") : ""}`}
            style={{ height, borderColor: theme.border }}
            className={cn("block w-full rounded border", onPick && "cursor-crosshair")}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              pick(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons & 1) pick(e);
            }}
            onKeyDown={onKey}
          />
          <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
            <span>{f(xRange[0], 0)}</span>
            <span className="text-xs">{xLabel}</span>
            <span>{f(xRange[1], 0)}</span>
          </div>
        </div>
      </div>
      <figcaption className="flex items-center gap-2 pl-7 text-xs text-muted-foreground">
        <span>{valueLabel}</span>
        <span className="tabular-nums">{f(vmin)}</span>
        <span className="h-2 flex-1 rounded" style={{ background: `linear-gradient(to right, ${stops})` }} aria-hidden />
        <span className="tabular-nums">{f(vmax)}</span>
      </figcaption>
    </figure>
  );
}
