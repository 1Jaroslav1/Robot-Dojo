"use client";
import { useLayoutEffect, useMemo, type ReactNode } from "react";
import { BufferAttribute, BufferGeometry, DoubleSide } from "three";
import { invalidate } from "@react-three/fiber";
import { ControlGroup, PolyLine, Scene3D, Slider, type LabShellCommon, type LabStateApi, type OutputEmitter } from "@/shared/lab";
import { LIMIT, type MatrixState, type Point } from "./model";

export interface MatrixModeProps {
  shell: LabShellCommon;
  lab: LabStateApi<MatrixState>;
  out: OutputEmitter;
  variant: "lesson" | "playground";
}

type Key = keyof MatrixState;

const flat = (pts: Point[]): [number, number, number][] => pts.map((p) => [p[0], p[1], 0]);

/** A closed or open outline in the x–y plane. */
export function Outline({ points, color, dashed }: { points: Point[]; color: string; dashed?: boolean }) {
  return <PolyLine points={flat(points)} color={color} dashed={dashed} />;
}

/** Translucent fill of a convex four-corner shape (the image of the unit square). */
export function Quad({ corners, color, opacity = 0.2 }: { corners: Point[]; color: string; opacity?: number }) {
  const geom = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(12), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }, []);
  useLayoutEffect(() => {
    const p = geom.getAttribute("position") as BufferAttribute;
    corners.slice(0, 4).forEach((q, i) => p.setXYZ(i, q[0], q[1], 0));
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

/** Small disc marking a point. */
export function Dot({ p, color, radius = 0.07 }: { p: Point; color: string; radius?: number }) {
  return (
    <mesh position={[p[0], p[1], 0.01]}>
      <circleGeometry args={[radius, 24]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

/** Sliders for the four entries of one matrix: `keys` are row-major (11, 12, 21, 22). */
export function MatrixControls({ title, name, keys, lab, limit = LIMIT }: { title: string; name: string; keys: [Key, Key, Key, Key]; lab: LabStateApi<MatrixState>; limit?: number }) {
  const { state, set } = lab;
  const subs = ["₁₁", "₁₂", "₂₁", "₂₂"];
  return (
    <ControlGroup title={title}>
      {keys.map((k, i) => (
        <Slider key={k} label={`${name}${subs[i]}`} ariaLabel={`${title}: ${name}${subs[i]}`} value={state[k] as number} min={-limit} max={limit} step={0.1} onChange={(v) => set(k, v)} />
      ))}
    </ControlGroup>
  );
}

export const sceneHeight = (variant: "lesson" | "playground") => (variant === "playground" ? 440 : 340);

/** The lab's 2D view of the plane: a 1-unit grid centred on the origin, no wheel zoom in lessons. */
export function PlaneScene({ variant, ariaLabel, children }: { variant: "lesson" | "playground"; ariaLabel: string; children: ReactNode }) {
  return (
    <Scene3D view="2d" height={sceneHeight(variant)} frameloop="demand" extent={3} target={[0.3, 0.3, 0]} controls={false} gridSection={1} zoom={false} ariaLabel={ariaLabel}>
      {children}
    </Scene3D>
  );
}
