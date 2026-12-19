"use client";
import { useLayoutEffect, useMemo, useRef, type Ref } from "react";
import { ArrowHelper, Color, Group, Vector3 } from "three";
import { Line } from "@react-three/drei";
import { Label3D } from "./label";
import { invalidate } from "@react-three/fiber";
import { AXIS_COLORS } from "../theme";
import { poseMatrix, toMatrix4 } from "./convert";

export interface FrameAxesProps {
  /** Pose as a 4×4 (rd-core Mat4). */
  T?: ArrayLike<number>[];
  /** Or rotation (3×3, may be non-orthonormal to show drift) + position. */
  C?: ArrayLike<number>[];
  position?: ArrayLike<number>;
  /** Axis length (m). */
  size?: number;
  /** Line width (px). */
  lineWidth?: number;
  opacity?: number;
  /** Frame name shown next to the origin. */
  label?: string;
  labelColor?: string;
  /** Draw "x y z" at the axis tips. */
  axisLabels?: boolean;
  /** Imperative access: the group's `matrix` is the pose (matrixAutoUpdate = false). */
  ref?: Ref<Group>;
}

/** RGB triad (x red, y green, z blue). Pose via T, C + position, or imperatively through `ref`. */
export function FrameAxes({ T, C, position, size = 0.3, lineWidth = 2.5, opacity = 1, label, labelColor, axisLabels, ref }: FrameAxesProps) {
  const local = useRef<Group>(null);
  useLayoutEffect(() => {
    const g = local.current;
    if (!g) return;
    if (T) toMatrix4(T, g.matrix);
    else if (C) poseMatrix(C, position ?? [0, 0, 0], g.matrix);
    else if (position) g.matrix.makeTranslation(position[0], position[1], position[2]);
    else return;
    g.matrixWorldNeedsUpdate = true;
    invalidate();
  });
  const setRef = (g: Group | null) => {
    local.current = g;
    if (typeof ref === "function") ref(g);
    else if (ref && typeof ref === "object") (ref as { current: Group | null }).current = g;
  };
  const transparent = opacity < 1;
  return (
    <group ref={setRef} matrixAutoUpdate={false}>
      <Line points={[[0, 0, 0], [size, 0, 0]]} color={AXIS_COLORS.x} lineWidth={lineWidth} transparent={transparent} opacity={opacity} />
      <Line points={[[0, 0, 0], [0, size, 0]]} color={AXIS_COLORS.y} lineWidth={lineWidth} transparent={transparent} opacity={opacity} />
      <Line points={[[0, 0, 0], [0, 0, size]]} color={AXIS_COLORS.z} lineWidth={lineWidth} transparent={transparent} opacity={opacity} />
      {label && <Label3D position={[-0.04 * size, -0.04 * size, -0.12 * size]} text={label} color={labelColor} />}
      {axisLabels && (["x", "y", "z"] as const).map((a, i) => <Label3D key={a} position={[i === 0 ? size * 1.12 : 0, i === 1 ? size * 1.12 : 0, i === 2 ? size * 1.12 : 0]} text={a} color={AXIS_COLORS[a]} className="bg-transparent font-semibold" />)}
    </group>
  );
}

const tmpDir = new Vector3();

/** Point an ArrowHelper along `vec` from `origin` (length |vec|·scale; hidden when ~0). */
export function setArrow(a: ArrowHelper, origin: ArrayLike<number>, vec: ArrayLike<number>, scale = 1): void {
  tmpDir.set(vec[0], vec[1], vec[2] ?? 0);
  const len = tmpDir.length() * scale;
  a.visible = len > 1e-6;
  if (!a.visible) return;
  a.position.set(origin[0], origin[1], origin[2] ?? 0);
  a.setDirection(tmpDir.normalize());
  const head = Math.min(0.25 * len, 0.08);
  a.setLength(len, head, head * 0.55);
}

export interface ArrowProps {
  origin: ArrayLike<number>;
  vector: ArrayLike<number>;
  color: string;
  /** Multiply the drawn length (e.g. seconds of motion for a velocity). */
  scale?: number;
  /** Imperative access (setArrow) for sim loops. */
  ref?: Ref<ArrowHelper>;
}

/** Vector arrow (THREE.ArrowHelper). */
export function Arrow({ origin, vector, color, scale = 1, ref }: ArrowProps) {
  const obj = useMemo(() => new ArrowHelper(new Vector3(1, 0, 0), new Vector3(), 1, new Color(color)), [color]);
  useLayoutEffect(() => {
    setArrow(obj, origin, vector, scale);
    invalidate();
  });
  useLayoutEffect(() => {
    if (typeof ref === "function") ref(obj);
    else if (ref && typeof ref === "object") (ref as { current: ArrowHelper | null }).current = obj;
  }, [obj, ref]);
  return <primitive object={obj} />;
}
