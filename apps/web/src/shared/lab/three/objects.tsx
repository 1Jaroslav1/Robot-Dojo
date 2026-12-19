"use client";
import { LAB_COLORS } from "../theme";
import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color, Line as ThreeLine, LineBasicMaterial, LineDashedMaterial, Points, PointsMaterial } from "three";
import { invalidate } from "@react-three/fiber";

/**
 * Fixed-capacity polyline for traces (EE path, tip path). Push points from a sim loop without React;
 * add `trail.object` to the scene with <primitive object={trail.object} />.
 */
export class Trail {
  readonly object: ThreeLine;
  private pos: Float32Array;
  private n = 0;
  readonly capacity: number;

  constructor(capacity = 2000, color: string = LAB_COLORS.primary, opts: { dashed?: boolean; opacity?: number } = {}) {
    this.capacity = capacity;
    this.pos = new Float32Array(capacity * 3);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(this.pos, 3));
    g.setDrawRange(0, 0);
    const mat = opts.dashed
      ? new LineDashedMaterial({ color: new Color(color), dashSize: 0.04, gapSize: 0.03, transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1 })
      : new LineBasicMaterial({ color: new Color(color), transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1 });
    this.object = new ThreeLine(g, mat);
    this.object.frustumCulled = false;
  }

  push(x: number, y: number, z = 0): void {
    if (this.n === this.capacity) {
      this.pos.copyWithin(0, 3);
      this.n--;
    }
    this.pos[this.n * 3] = x;
    this.pos[this.n * 3 + 1] = y;
    this.pos[this.n * 3 + 2] = z;
    this.n++;
    this.commit();
  }

  set(points: ArrayLike<number>[]): void {
    this.n = Math.min(points.length, this.capacity);
    for (let i = 0; i < this.n; i++) {
      this.pos[i * 3] = points[i][0];
      this.pos[i * 3 + 1] = points[i][1];
      this.pos[i * 3 + 2] = points[i][2] ?? 0;
    }
    this.commit();
  }

  clear(): void {
    this.n = 0;
    this.commit();
  }

  get length(): number {
    return this.n;
  }

  dispose(): void {
    this.object.geometry.dispose();
    (this.object.material as LineBasicMaterial).dispose();
  }

  private commit(): void {
    const g = this.object.geometry;
    (g.attributes.position as BufferAttribute).needsUpdate = true;
    g.setDrawRange(0, this.n);
    if (this.object.material instanceof LineDashedMaterial) this.object.computeLineDistances();
    g.computeBoundingSphere();
  }
}

/** Static polyline from points (recreated when points change). */
export function PolyLine({ points, color, dashed, opacity }: { points: ArrayLike<number>[]; color: string; dashed?: boolean; opacity?: number }) {
  const trail = useMemo(() => new Trail(Math.max(2, points.length), color, { dashed, opacity }), [points.length, color, dashed, opacity]);
  useEffect(() => {
    trail.set(points);
    invalidate();
  }, [trail, points]);
  useEffect(() => () => trail.dispose(), [trail]);
  return <primitive object={trail.object} />;
}

/** Point cloud (e.g. sampled workspace). */
export function PointCloud({ points, color, size = 3 }: { points: ArrayLike<number>[]; color: string; size?: number }) {
  const obj = useMemo(() => {
    const pos = new Float32Array(points.length * 3);
    for (let i = 0; i < points.length; i++) {
      pos[i * 3] = points[i][0];
      pos[i * 3 + 1] = points[i][1];
      pos[i * 3 + 2] = points[i][2] ?? 0;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    return new Points(g, new PointsMaterial({ color: new Color(color), size, sizeAttenuation: false, transparent: true, opacity: 0.7 }));
  }, [points, color, size]);
  useEffect(() => {
    invalidate();
    return () => {
      obj.geometry.dispose();
      (obj.material as PointsMaterial).dispose();
    };
  }, [obj]);
  return <primitive object={obj} />;
}
