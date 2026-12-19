"use client";
import { useLayoutEffect, useMemo, type ReactNode } from "react";
import { BufferAttribute, BufferGeometry, DoubleSide } from "three";
import { invalidate } from "@react-three/fiber";
import type { Vec3 } from "@robot-dojo/rd-core/src/kin";
import { Arrow, ControlGroup, Label3D, Scene3D, Slider, type LabShellCommon, type LabStateApi, type OutputEmitter } from "@/shared/lab";
import { LIMIT, type VectorState } from "./model";

export interface VectorModeProps {
  shell: LabShellCommon;
  lab: LabStateApi<VectorState>;
  out: OutputEmitter;
  variant: "lesson" | "playground";
}

const ORIGIN: Vec3 = [0, 0, 0];

/** Arrow from `from` along `v`, with a label just past its tip. Nothing is drawn for a zero vector. */
export function VecArrow({ v, from = ORIGIN, color, label, scale = 1 }: { v: Vec3; from?: Vec3; color: string; label: string; scale?: number }) {
  const tip: [number, number, number] = [from[0] + v[0] * scale * 1.08, from[1] + v[1] * scale * 1.08, from[2] + v[2] * scale * 1.08];
  const visible = Math.hypot(v[0], v[1], v[2]) > 1e-9;
  return (
    <>
      <Arrow origin={from} vector={v} color={color} scale={scale} />
      {visible && <Label3D position={tip} text={label} color={color} />}
    </>
  );
}

/** Translucent parallelogram spanned by a and b at the origin. */
export function Parallelogram({ a, b, color }: { a: Vec3; b: Vec3; color: string }) {
  const geom = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(12), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }, []);
  useLayoutEffect(() => {
    const p = geom.getAttribute("position") as BufferAttribute;
    const pts = [ORIGIN, a, [a[0] + b[0], a[1] + b[1], a[2] + b[2]], b];
    pts.forEach((q, i) => p.setXYZ(i, q[0], q[1], q[2]));
    p.needsUpdate = true;
    geom.computeBoundingSphere();
    invalidate();
  });
  useLayoutEffect(() => () => geom.dispose(), [geom]);
  return (
    <mesh geometry={geom}>
      <meshBasicMaterial color={color} transparent opacity={0.22} side={DoubleSide} depthWrite={false} />
    </mesh>
  );
}

/** Small sphere marking a point. */
export function Dot({ p, color, radius = 0.06 }: { p: Vec3; color: string; radius?: number }) {
  return (
    <mesh position={[p[0], p[1], p[2]]}>
      <sphereGeometry args={[radius, 16, 12]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

/** Three sliders (x, y, z) for one vector of the state. */
export function VectorControls({ title, keys, unit, lab }: { title: string; keys: [keyof VectorState, keyof VectorState, keyof VectorState]; unit?: string; lab: LabStateApi<VectorState> }) {
  const { state, set } = lab;
  return (
    <ControlGroup title={title}>
      {keys.map((k, i) => (
        <Slider key={k} label={["x", "y", "z"][i]} ariaLabel={`${title}: ${["x", "y", "z"][i]}`} value={state[k] as number} min={-LIMIT} max={LIMIT} step={0.1} unit={unit} onChange={(v) => set(k, v)} />
      ))}
    </ControlGroup>
  );
}

export const sceneHeight = (variant: "lesson" | "playground") => (variant === "playground" ? 440 : 340);

/** The lab's 3D view: z up, a 1 m grid, wheel zoom only in the playground. */
export function VectorScene({ variant, ariaLabel, children }: { variant: "lesson" | "playground"; ariaLabel: string; children: ReactNode }) {
  return (
    <Scene3D height={sceneHeight(variant)} frameloop="demand" cameraPosition={[3.4, -4.4, 3.2]} target={[0.6, 0.4, 0.6]} gridSection={1} zoom={variant === "playground"} ariaLabel={ariaLabel}>
      {children}
    </Scene3D>
  );
}
