"use client";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Group, Mesh, Quaternion, Vector3 } from "three";
import { invalidate, useFrame } from "@react-three/fiber";
import { type Chain, fk, transformVector, translationOf } from "@robot-dojo/rd-core/src/kin";
import { FrameAxes, LAB_COLORS } from "@/shared/lab";
import { toMatrix4 } from "@/shared/lab/three/convert";

const Y = new Vector3(0, 1, 0);
const tmpA = new Vector3();
const tmpB = new Vector3();
const tmpQ = new Quaternion();

function placeSegment(m: Mesh, a: ArrayLike<number>, b: ArrayLike<number>) {
  tmpA.set(a[0], a[1], a[2]);
  tmpB.set(b[0], b[1], b[2]).sub(tmpA);
  const len = tmpB.length();
  m.visible = len > 1e-4;
  if (!m.visible) return;
  m.position.copy(tmpA).addScaledVector(tmpB, 0.5);
  m.quaternion.copy(tmpQ.setFromUnitVectors(Y, tmpB.normalize()));
  m.scale.set(1, len, 1);
}

export interface ArmModelProps {
  chain: Chain;
  /** Static joint angles (React-driven) … */
  q?: number[];
  /** … or a ref read every rendered frame (sim-driven; call invalidate() after changing it). */
  qRef?: RefObject<number[]>;
  color?: string;
  jointColor?: string;
  opacity?: number;
  showFrames?: boolean;
  /** Link radius (m); joints are drawn 1.7× wider. */
  radius?: number;
  frameSize?: number;
}

/**
 * Stick-and-cylinder arm: links between consecutive link-frame origins (rd-core fk), a cylinder per
 * joint along its axis, optional triads for every link frame and the end-effector.
 */
export function ArmModel({ chain, q, qRef, color = LAB_COLORS.link, jointColor = LAB_COLORS.neutral, opacity = 1, showFrames = false, radius = 0.03, frameSize = 0.15 }: ArmModelProps) {
  const n = chain.joints.length;
  const links = useRef<(Mesh | null)[]>([]);
  const joints = useRef<(Mesh | null)[]>([]);
  const frames = useRef<(Group | null)[]>([]);
  const ee = useRef<Group>(null);
  const transparent = opacity < 1;

  const update = useMemo(
    () => (qv: number[]) => {
      if (qv.length !== n) return;
      const f = fk(chain, qv);
      const pts = f.frames.map(translationOf);
      pts.push(translationOf(f.ee));
      for (let i = 0; i < n + 1; i++) {
        const m = links.current[i];
        if (m) placeSegment(m, pts[i], pts[i + 1]);
      }
      for (let i = 0; i < n; i++) {
        const m = joints.current[i];
        if (!m) continue;
        const o = translationOf(f.jointFrames[i]);
        const ax = transformVector(f.jointFrames[i], chain.joints[i].axis);
        m.position.set(o[0], o[1], o[2]);
        m.quaternion.copy(tmpQ.setFromUnitVectors(Y, tmpA.set(ax[0], ax[1], ax[2]).normalize()));
      }
      for (let i = 0; i <= n; i++) {
        const g = frames.current[i];
        if (g) {
          toMatrix4(f.frames[i], g.matrix);
          g.matrixWorldNeedsUpdate = true;
        }
      }
      if (ee.current) {
        toMatrix4(f.ee, ee.current.matrix);
        ee.current.matrixWorldNeedsUpdate = true;
      }
    },
    [chain, n],
  );

  useLayoutEffect(() => {
    if (q) {
      update(q);
      invalidate();
    }
  });
  useFrame(() => {
    if (qRef?.current) update(qRef.current);
  });

  return (
    <group>
      {Array.from({ length: n + 1 }, (_, i) => (
        <mesh key={`l${i}`} ref={(m) => void (links.current[i] = m)}>
          <cylinderGeometry args={[radius, radius, 1, 14]} />
          <meshStandardMaterial color={color} transparent={transparent} opacity={opacity} />
        </mesh>
      ))}
      {Array.from({ length: n }, (_, i) => (
        <mesh key={`j${i}`} ref={(m) => void (joints.current[i] = m)}>
          <cylinderGeometry args={[radius * 1.7, radius * 1.7, radius * 4, 20]} />
          <meshStandardMaterial color={jointColor} transparent={transparent} opacity={opacity} />
        </mesh>
      ))}
      {showFrames && Array.from({ length: n + 1 }, (_, i) => <FrameAxes key={`f${i}`} ref={(g) => void (frames.current[i] = g)} size={frameSize * 0.7} lineWidth={1.5} opacity={0.8} />)}
      <FrameAxes ref={ee} size={frameSize} lineWidth={2.5} opacity={opacity} />
    </group>
  );
}

/** Marker sphere. */
export function Marker({ position, color, radius = 0.04, opacity = 1 }: { position: ArrayLike<number>; color: string; radius?: number; opacity?: number }) {
  return (
    <mesh position={[position[0], position[1], position[2] ?? 0]}>
      <sphereGeometry args={[radius, 20, 20]} />
      <meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}
