"use client";
import { LAB_COLORS } from "@/shared/lab";
import { useLayoutEffect, useRef, type Ref } from "react";
import type { Group } from "three";
import { invalidate } from "@react-three/fiber";
import type { LabShellCommon, LabStateApi, OutputEmitter } from "@/shared/lab";
import { poseMatrix } from "@/shared/lab/three/convert";
import type { TFunction } from "@/shared/i18n";
import { DEFAULT_FRAMES, type FrameState } from "./model";

export interface FrameModeProps {
  shell: LabShellCommon;
  lab: LabStateApi<FrameState>;
  out: OutputEmitter;
  params: Record<string, unknown>;
  variant: "lesson" | "playground";
}

/** A flat box ("phone") showing a body's orientation; C may be non-orthonormal (drift shows as shear). */
export function BodyBox({ C, position = [0, 0, 0], color = LAB_COLORS.neutral, opacity = 0.35, size = [0.5, 0.3, 0.08], ref }: { C?: ArrayLike<number>[]; position?: ArrayLike<number>; color?: string; opacity?: number; size?: [number, number, number]; ref?: Ref<Group> }) {
  const g = useRef<Group>(null);
  useLayoutEffect(() => {
    if (!g.current || !C) return;
    poseMatrix(C, position, g.current.matrix);
    g.current.matrixWorldNeedsUpdate = true;
    invalidate();
  });
  return (
    <group
      ref={(o) => {
        g.current = o;
        if (typeof ref === "function") ref(o);
        else if (ref) (ref as { current: Group | null }).current = o;
      }}
      matrixAutoUpdate={false}
    >
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} transparent opacity={opacity} />
      </mesh>
    </group>
  );
}

/** Display name of a frame: the default names are translated, names from content are shown as written. */
export const frameLabel = (t: TFunction, name: string) => (DEFAULT_FRAMES.includes(name) ? t(`frameNames.${name}`) : name);

export const sceneHeight = (variant: "lesson" | "playground") => (variant === "playground" ? 440 : 320);
