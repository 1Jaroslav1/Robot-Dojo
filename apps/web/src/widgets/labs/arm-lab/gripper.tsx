"use client";
import { useMemo, useRef, type RefObject } from "react";
import { Object3D, Shape } from "three";
import { useFrame } from "@react-three/fiber";
import { LAB_COLORS } from "@/shared/lab";

/** Grip point of the profiles below: their distance (m) from the flange to between the finger pads. */
const MODEL_REACH = 0.14;
/** Distance (m) from the mounting flange to the grip point as drawn. */
export const GRIPPER_REACH = 0.19;

/** Length of the two parallel links that carry each finger. */
const LINK = 0.045;
/** Link angle from the approach axis (rad): fingers closed and fully open. */
const CLOSED = 0.1;
const OPEN = 1;
/** Palm pivots of the upper finger's two links, as (x, y). */
const PIVOTS: [number, number][] = [
  [0.055, 0.022],
  [0.072, 0.01],
];
/** Side profiles in the x–y plane. The finger is drawn around the pivots; its pad face lies on y = 0. */
const PALM: [number, number][] = [
  [0.042, -0.034],
  [0.06, -0.034],
  [0.08, -0.016],
  [0.08, 0.016],
  [0.06, 0.034],
  [0.042, 0.034],
];
const FINGER: [number, number][] = [
  [0.048, 0.027],
  [0.062, 0.035],
  [0.086, 0.026],
  [0.112, 0.012],
  [0.112, 0],
  [0.086, 0],
  [0.08, 0.008],
  [0.066, 0.002],
];

/** A flat machined plate: the profile extruded to `depth`, centred on z = 0, with bevelled edges. */
function Plate({ points, depth, color }: { points: [number, number][]; depth: number; color: string }) {
  const shape = useMemo(() => {
    const s = new Shape();
    points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return s;
  }, [points]);
  return (
    <mesh position={[0, 0, -depth / 2]}>
      <extrudeGeometry args={[shape, { depth, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2 }]} />
      <meshStandardMaterial color={color} metalness={0.35} roughness={0.4} />
    </mesh>
  );
}

/** Round part whose axis is x (the approach axis), spanning from `from` to `to`. */
function Disc({ from, to, radius, color }: { from: number; to: number; radius: number; color: string }) {
  return (
    <mesh position={[(from + to) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[radius, radius, to - from, 36]} />
      <meshStandardMaterial color={color} metalness={0.6} roughness={0.32} />
    </mesh>
  );
}

/** Screw head or pivot pin, axis along z. */
function Pin({ x, y, radius, length }: { x: number; y: number; radius: number; length: number }) {
  return (
    <mesh position={[x, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[radius, radius, length, 16]} />
      <meshStandardMaterial color={LAB_COLORS.neutral} metalness={0.8} roughness={0.25} />
    </mesh>
  );
}

export interface GripperProps {
  /** Opening 0 (closed) … 1 (open), read every rendered frame. */
  open?: RefObject<number>;
}

/**
 * Two-finger parallel-linkage gripper. It mounts at the origin and points along +x: bolted flange,
 * wrist collar, palm, and per side two links that keep the toothed finger parallel while it moves.
 */
export function Gripper({ open }: GripperProps) {
  const links = useRef<(Object3D | null)[]>([]);
  const fingers = useRef<(Object3D | null)[]>([]);

  useFrame(() => {
    const a = CLOSED + (OPEN - CLOSED) * (open?.current ?? 1);
    links.current.forEach((l) => l && (l.rotation.z = a));
    fingers.current.forEach((g) => g && g.position.set(LINK * Math.cos(a), LINK * Math.sin(a), 0));
  });

  return (
    <group scale={GRIPPER_REACH / MODEL_REACH}>
      {/* flange with its ring of bolts, then the collar */}
      <Disc from={0} to={0.012} radius={0.038} color={LAB_COLORS.gripperBody} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return (
          <mesh key={i} position={[0.013, 0.031 * Math.cos(a), 0.031 * Math.sin(a)]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0035, 0.0035, 0.004, 10]} />
            <meshStandardMaterial color={LAB_COLORS.neutral} metalness={0.8} roughness={0.25} />
          </mesh>
        );
      })}
      <Disc from={0.012} to={0.034} radius={0.028} color={LAB_COLORS.gripperBody} />
      <Disc from={0.034} to={0.042} radius={0.032} color={LAB_COLORS.neutral} />
      <Plate points={PALM} depth={0.028} color={LAB_COLORS.gripper} />
      {/* the lower side is the upper one mirrored in y */}
      {[1, -1].map((side, s) => (
        <group key={side} scale={[1, side, 1]}>
          {PIVOTS.map(([x, y], p) => (
            <group key={p}>
              <Pin x={x} y={y} radius={0.006} length={0.046} />
              <group position={[x, y, 0]} ref={(g) => void (links.current[s * 2 + p] = g)}>
                {[0.019, -0.019].map((z) => (
                  <mesh key={z} position={[LINK / 2, 0, z]}>
                    <boxGeometry args={[LINK, 0.009, 0.005]} />
                    <meshStandardMaterial color={LAB_COLORS.gripper} metalness={0.35} roughness={0.4} />
                  </mesh>
                ))}
              </group>
            </group>
          ))}
          <group ref={(g) => void (fingers.current[s] = g)}>
            <Plate points={FINGER} depth={0.028} color={LAB_COLORS.gripper} />
            {PIVOTS.map(([x, y], p) => (
              <Pin key={p} x={x} y={y} radius={0.005} length={0.046} />
            ))}
            {/* toothed grip pad */}
            {[0.09, 0.096, 0.102, 0.108].map((x) => (
              <mesh key={x} position={[x, -0.001, 0]}>
                <boxGeometry args={[0.0036, 0.004, 0.03]} />
                <meshStandardMaterial color={LAB_COLORS.neutral} metalness={0.1} roughness={0.9} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}
