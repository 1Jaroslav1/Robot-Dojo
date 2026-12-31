"use client";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Group, Object3D, Quaternion, Vector3 } from "three";
import { invalidate, useFrame } from "@react-three/fiber";
import { type Chain, fk, transformVector, translationOf } from "@robot-dojo/rd-core/src/kin";
import { FrameAxes, LAB_COLORS } from "@/shared/lab";
import { toMatrix4 } from "@/shared/lab/three/convert";
import { Gripper } from "./gripper";

const Y = new Vector3(0, 1, 0);
const tmpA = new Vector3();
const tmpB = new Vector3();
const tmpQ = new Quaternion();

function placeSegment(m: Object3D, a: ArrayLike<number>, b: ArrayLike<number>) {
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
  /** Mount a two-finger gripper on the end-effector, pointing along its z axis, instead of the triad. */
  gripper?: boolean;
  /** Opening 0 (closed) … 1 (open), read every rendered frame. */
  gripperOpen?: RefObject<number>;
  /** Futuristic look: tapered housings, glowing accent strips and ringed joints instead of plain sticks. */
  sleek?: boolean;
}

/**
 * Stick-and-cylinder arm: links between consecutive link-frame origins (rd-core fk), a cylinder per
 * joint along its axis, optional triads for every link frame and the end-effector.
 */
export function ArmModel({ chain, q, qRef, color = LAB_COLORS.link, jointColor = LAB_COLORS.neutral, opacity = 1, showFrames = false, radius = 0.03, frameSize = 0.15, gripper = false, gripperOpen, sleek = false }: ArmModelProps) {
  const n = chain.joints.length;
  const links = useRef<(Object3D | null)[]>([]);
  const joints = useRef<(Object3D | null)[]>([]);
  const frames = useRef<(Group | null)[]>([]);
  const ee = useRef<Group>(null);
  const grip = useRef<Group>(null);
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
      if (grip.current) {
        toMatrix4(f.ee, grip.current.matrix);
        grip.current.matrixWorldNeedsUpdate = true;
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
      {Array.from({ length: n + 1 }, (_, i) =>
        sleek ? (
          <group key={`l${i}`} ref={(m) => void (links.current[i] = m)}>
            <mesh>
              <cylinderGeometry args={[radius * 1.9, radius * 1.4, 1, 6]} />
              <meshStandardMaterial color={color} metalness={0.05} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, radius * 1.45]}>
              <boxGeometry args={[radius * 0.55, 0.9, radius * 0.28]} />
              <meshStandardMaterial color={LAB_COLORS.target} emissive={LAB_COLORS.target} emissiveIntensity={0.9} />
            </mesh>
          </group>
        ) : (
          <mesh key={`l${i}`} ref={(m) => void (links.current[i] = m)}>
            <cylinderGeometry args={[radius, radius, 1, 14]} />
            <meshStandardMaterial color={color} transparent={transparent} opacity={opacity} />
          </mesh>
        ),
      )}
      {Array.from({ length: n }, (_, i) =>
        sleek ? (
          <group key={`j${i}`} ref={(m) => void (joints.current[i] = m)} scale={n >= 6 && i >= 3 ? 0.6 : 1}>
            <mesh>
              <cylinderGeometry args={[radius * 2.6, radius * 2.6, radius * 4, 32]} />
              <meshStandardMaterial color={jointColor} metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, radius * 2.0, 0]}>
              <torusGeometry args={[radius * 1.8, radius * 0.22, 12, 40]} />
              <meshStandardMaterial color={LAB_COLORS.target} emissive={LAB_COLORS.target} emissiveIntensity={0.9} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[radius * 1.1, radius * 1.1, radius * 4.4, 20]} />
              <meshStandardMaterial color={color} metalness={0.4} roughness={0.3} />
            </mesh>
          </group>
        ) : (
          <mesh key={`j${i}`} ref={(m) => void (joints.current[i] = m)}>
            <cylinderGeometry args={[radius * 1.7, radius * 1.7, radius * 4, 20]} />
            <meshStandardMaterial color={jointColor} transparent={transparent} opacity={opacity} />
          </mesh>
        ),
      )}
      {showFrames && Array.from({ length: n + 1 }, (_, i) => <FrameAxes key={`f${i}`} ref={(g) => void (frames.current[i] = g)} size={frameSize * 0.7} lineWidth={1.5} opacity={0.8} />)}
      {!gripper && <FrameAxes ref={ee} size={frameSize} lineWidth={2.5} opacity={opacity} />}
      {gripper && (
        <group ref={grip} matrixAutoUpdate={false}>
          {/* the gripper points along +x; turn that onto the end-effector z axis, jaws opening along x */}
          <group rotation={[0, -Math.PI / 2, 0]}>
            <group rotation={[Math.PI / 2, 0, 0]}>
              <Gripper open={gripperOpen} />
            </group>
          </group>
        </group>
      )}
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
