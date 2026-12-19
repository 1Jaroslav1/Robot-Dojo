"use client";
import { useCallback, useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { useLabTheme, type LabTheme } from "@/shared/lab";
import { cn } from "@/shared/lib/cn";

/**
 * 2D canvas for planar systems (arms in x–y, legged robots in x–z drawn as x–y). Drawing is
 * imperative: the owner calls `ref.current.draw(fn)` from its animation frame, so physics steps
 * never re-render React. Shared by the dynamics, control and legged labs (candidate for the kit).
 */

export interface Bounds {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface Painter {
  ctx: CanvasRenderingContext2D;
  theme: LabTheme;
  /** pixels per metre */
  scale: number;
  /** visible world rectangle (may be larger than the requested bounds to keep the aspect ratio) */
  view: Bounds;
  X: (x: number) => number;
  Y: (y: number) => number;
  line: (pts: ArrayLike<number>[], color: string, width?: number, dash?: number[]) => void;
  /** filled/stroked circle; radius in pixels */
  dot: (x: number, y: number, rPx: number, fill?: string, stroke?: string) => void;
  /** circle with a radius in metres */
  disc: (x: number, y: number, r: number, fill?: string, stroke?: string, alpha?: number) => void;
  arrow: (x: number, y: number, dx: number, dy: number, color: string, width?: number) => void;
  text: (x: number, y: number, s: string, color?: string, align?: CanvasTextAlign, dyPx?: number) => void;
  poly: (pts: ArrayLike<number>[], fill: string, alpha?: number, stroke?: string) => void;
  rect: (x: number, y: number, w: number, h: number, fill: string, alpha?: number, stroke?: string) => void;
}

export interface PlanarCanvasHandle {
  /** Clear and draw (world coordinates). `bounds` overrides the default view for this frame. */
  draw: (fn: (p: Painter) => void, bounds?: Bounds) => void;
}

export type PointerPhase = "down" | "move" | "up";

export interface PlanarCanvasProps {
  bounds: Bounds;
  height?: number;
  ariaLabel: string;
  /** Pointer in world coordinates; return true from "down" to capture the pointer (drag). */
  onPointer?: (phase: PointerPhase, x: number, y: number) => boolean | void;
  className?: string;
  ref?: Ref<PlanarCanvasHandle>;
}

function fitView(b: Bounds, w: number, h: number): { scale: number; view: Bounds } {
  const bw = b.x1 - b.x0;
  const bh = b.y1 - b.y0;
  const scale = Math.max(1e-6, Math.min(w / bw, h / bh));
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const hw = w / scale / 2;
  const hh = h / scale / 2;
  return { scale, view: { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh } };
}

export function PlanarCanvas({ bounds, height = 340, ariaLabel, onPointer, className, ref }: PlanarCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const theme = useLabTheme();
  const themeRef = useRef(theme);
  const boundsRef = useRef(bounds);
  const lastFn = useRef<((p: Painter) => void) | null>(null);
  const lastBounds = useRef<Bounds | undefined>(undefined);
  const viewRef = useRef<{ scale: number; view: Bounds; w: number; h: number }>({ scale: 1, view: bounds, w: 1, h: 1 });
  const pointerRef = useRef(onPointer);
  const dragging = useRef(false);

  const draw = useCallback((fn: (p: Painter) => void, b?: Bounds) => {
    lastFn.current = fn;
    lastBounds.current = b;
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
    const w = c.clientWidth || 400;
    const h = c.clientHeight || 300;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const { scale, view } = fitView(b ?? boundsRef.current, w, h);
    viewRef.current = { scale, view, w, h };
    const th = themeRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
    const X = (x: number) => (x - view.x0) * scale;
    const Y = (y: number) => h - (y - view.y0) * scale;
    const p: Painter = {
      ctx,
      theme: th,
      scale,
      view,
      X,
      Y,
      line(pts, color, width = 2, dash) {
        if (pts.length < 2) return;
        ctx.beginPath();
        ctx.setLineDash(dash ?? []);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
        for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i][0]), Y(pts[i][1]));
        ctx.stroke();
        ctx.setLineDash([]);
      },
      dot(x, y, r, fill, stroke) {
        ctx.beginPath();
        ctx.arc(X(x), Y(y), r, 0, 2 * Math.PI);
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      },
      disc(x, y, r, fill, stroke, alpha = 1) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(X(x), Y(y), Math.max(1, r * scale), 0, 2 * Math.PI);
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      },
      arrow(x, y, dx, dy, color, width = 2) {
        const x0 = X(x);
        const y0 = Y(y);
        const x1 = X(x + dx);
        const y1 = Y(y + dy);
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 1) return;
        const ux = (x1 - x0) / len;
        const uy = (y1 - y0) / len;
        const head = Math.min(10, 0.35 * len);
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1 - ux * head * 0.8, y1 - uy * head * 0.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - ux * head - uy * head * 0.45, y1 - uy * head + ux * head * 0.45);
        ctx.lineTo(x1 - ux * head + uy * head * 0.45, y1 - uy * head - ux * head * 0.45);
        ctx.closePath();
        ctx.fill();
      },
      text(x, y, s, color = th.mutedForeground, align = "left", dyPx = 0) {
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.textBaseline = "middle";
        ctx.fillText(s, X(x), Y(y) + dyPx);
      },
      poly(pts, fill, alpha = 1, stroke) {
        if (pts.length < 2) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
        for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i][0]), Y(pts[i][1]));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      },
      rect(x, y, w2, h2, fill, alpha = 1, stroke) {
        p.poly(
          [
            [x, y],
            [x + w2, y],
            [x + w2, y + h2],
            [x, y + h2],
          ],
          fill,
          alpha,
          stroke,
        );
      },
    };
    fn(p);
  }, []);

  useImperativeHandle(ref, () => ({ draw }), [draw]);

  useEffect(() => {
    themeRef.current = theme;
    boundsRef.current = bounds;
    pointerRef.current = onPointer;
    if (lastFn.current) draw(lastFn.current, lastBounds.current);
  });

  useEffect(() => {
    const c = canvas.current;
    if (!c || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (lastFn.current) draw(lastFn.current, lastBounds.current);
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, [draw]);

  const toWorld = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const { scale, view, h } = viewRef.current;
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    return [view.x0 + px / scale, view.y0 + (h - py) / scale];
  };

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={ariaLabel}
      className={cn("block w-full rounded-md border border-border bg-background", onPointer && "touch-none", className)}
      style={{ height }}
      onPointerDown={(e) => {
        const f = pointerRef.current;
        if (!f) return;
        const [x, y] = toWorld(e);
        if (f("down", x, y)) {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }}
      onPointerMove={(e) => {
        const f = pointerRef.current;
        if (!f) return;
        const [x, y] = toWorld(e);
        if (dragging.current) f("move", x, y);
      }}
      onPointerUp={(e) => {
        if (!dragging.current) return;
        dragging.current = false;
        e.currentTarget.releasePointerCapture(e.pointerId);
        const [x, y] = toWorld(e);
        pointerRef.current?.("up", x, y);
      }}
    />
  );
}
