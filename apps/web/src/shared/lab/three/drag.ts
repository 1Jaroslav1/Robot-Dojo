"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Plane, Vector3 } from "three";
import { useThree, type ThreeEvent } from "@react-three/fiber";

export interface PlaneDragOptions {
  /** Called with the pointer's intersection with the drag plane (world coordinates). */
  onDrag: (p: [number, number, number]) => void;
  onStart?: () => void;
  onEnd?: () => void;
  /** Plane normal (default z: drag in the x–y plane). */
  normal?: [number, number, number];
  /** Plane offset along the normal (default 0). */
  constant?: number;
}

/**
 * Pointer handlers that drag an object in a plane (default: the x–y plane of planar robots).
 * Spread onto a mesh: <mesh {...drag}>. Disables the default OrbitControls while dragging.
 */
export function usePlaneDrag({ onDrag, onStart, onEnd, normal = [0, 0, 1], constant = 0 }: PlaneDragOptions) {
  const get = useThree((s) => s.get);
  const dragging = useRef(false);
  const cb = useRef({ onDrag, onStart, onEnd });
  useLayoutEffect(() => {
    cb.current = { onDrag, onStart, onEnd };
  });
  const nkey = normal.join(",");
  return useMemo(() => {
    const plane = new Plane(new Vector3(normal[0], normal[1], normal[2]).normalize(), -constant);
    const hit = new Vector3();
    const move = (e: ThreeEvent<PointerEvent>) => {
      if (e.ray.intersectPlane(plane, hit)) cb.current.onDrag([hit.x, hit.y, hit.z]);
    };
    const setControls = (enabled: boolean) => {
      const c = get().controls as unknown as { enabled: boolean } | null;
      if (c) c.enabled = enabled;
    };
    const release = (e: ThreeEvent<PointerEvent>) => {
      if (!dragging.current) return;
      dragging.current = false;
      (e.target as unknown as Element | null)?.releasePointerCapture?.(e.pointerId);
      setControls(true);
      document.body.style.cursor = "";
      cb.current.onEnd?.();
    };
    return {
      onPointerDown: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        (e.target as unknown as Element | null)?.setPointerCapture?.(e.pointerId);
        dragging.current = true;
        setControls(false);
        document.body.style.cursor = "grabbing";
        cb.current.onStart?.();
        move(e);
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        if (dragging.current) move(e);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onPointerOver: () => {
        if (!dragging.current) document.body.style.cursor = "grab";
      },
      onPointerOut: () => {
        if (!dragging.current) document.body.style.cursor = "";
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the plane normal is keyed by nkey and the callbacks are read through refs
  }, [get, nkey, constant]);
}
