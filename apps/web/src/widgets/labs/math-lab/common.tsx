"use client";
import { useLayoutEffect, useMemo, type ReactNode } from "react";
import { BufferAttribute, BufferGeometry, DoubleSide } from "three";
import { invalidate } from "@react-three/fiber";
import { ControlGroup, PolyLine, Scene3D, Slider, type LabShellCommon, type LabStateApi, type OutputEmitter } from "@/shared/lab";
import type { MathState, Point } from "./model";

export interface ModeProps {
  shell: LabShellCommon;
  lab: LabStateApi<MathState>;
  out: OutputEmitter;
  variant: "lesson" | "playground";
}

export const sceneHeight = (variant: "lesson" | "playground") => (variant === "playground" ? 440 : 340);

const flat = (pts: Point[]): [number, number, number][] => pts.map((p) => [p[0], p[1], 0]);

export function Outline({ points, color, dashed }: { points: Point[]; color: string; dashed?: boolean }) {
  return <PolyLine points={flat(points)} color={color} dashed={dashed} />;
}

/** Translucent fill of a closed outline (fan of triangles from its first point; fine for convex shapes). */
export function Fill({ points, color, opacity = 0.2 }: { points: Point[]; color: string; opacity?: number }) {
  const n = points.length;
  const geom = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(Math.max(3, n) * 3), 3));
    const idx: number[] = [];
    for (let i = 1; i < n - 1; i++) idx.push(0, i, i + 1);
    g.setIndex(idx);
    return g;
  }, [n]);
  useLayoutEffect(() => {
    const p = geom.getAttribute("position") as BufferAttribute;
    points.forEach((q, i) => p.setXYZ(i, q[0], q[1], 0));
    p.needsUpdate = true;
    geom.computeBoundingSphere();
    invalidate();
  });
  useLayoutEffect(() => () => geom.dispose(), [geom]);
  return (
    <mesh geometry={geom}>
      <meshBasicMaterial color={color} transparent opacity={opacity} side={DoubleSide} depthWrite={false} />
    </mesh>
  );
}

export function Dot({ p, color, radius = 0.07 }: { p: Point; color: string; radius?: number }) {
  return (
    <mesh position={[p[0], p[1], 0.01]}>
      <circleGeometry args={[radius, 24]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

export function PlaneScene({ variant, ariaLabel, extent = 3, target = [0.3, 0.3, 0], children }: { variant: "lesson" | "playground"; ariaLabel: string; extent?: number; target?: [number, number, number]; children: ReactNode }) {
  return (
    <Scene3D view="2d" height={sceneHeight(variant)} frameloop="demand" extent={extent} target={target} controls={false} gridSection={1} zoom={false} ariaLabel={ariaLabel}>
      {children}
    </Scene3D>
  );
}

type Key = keyof MathState;

/** Sliders for the four entries of the matrix A (row-major). */
export function MatrixSliders({ title, lab, limit = 3 }: { title: string; lab: LabStateApi<MathState>; limit?: number }) {
  const keys: Key[] = ["a11", "a12", "a21", "a22"];
  const subs = ["₁₁", "₁₂", "₂₁", "₂₂"];
  return (
    <ControlGroup title={title}>
      {keys.map((k, i) => (
        <Slider key={k} label={`A${subs[i]}`} ariaLabel={`${title}: A${subs[i]}`} value={lab.state[k] as number} min={-limit} max={limit} step={0.1} onChange={(v) => lab.set(k, v)} />
      ))}
    </ControlGroup>
  );
}
