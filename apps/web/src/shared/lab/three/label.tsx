"use client";
import { useEffect, useRef } from "react";
import { Object3D, Vector3 } from "three";
import { useFrame, useThree } from "@react-three/fiber";

const v = new Vector3();

export interface Label3DProps {
  /** Local position (inside the parent group). */
  position?: [number, number, number];
  text: string;
  color?: string;
  /** Extra classes for the DOM label. */
  className?: string;
}

/**
 * Text label anchored to a 3D point. A plain DOM element over the canvas, positioned every rendered
 * frame (no extra React root, unlike drei <Html>, so it is safe under React 19 strict mode).
 */
export function Label3D({ position = [0, 0, 0], text, color, className }: Label3DProps) {
  const anchor = useRef<Object3D>(null);
  const el = useRef<HTMLSpanElement | null>(null);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const parent = gl.domElement.parentElement;
    if (!parent) return;
    const span = document.createElement("span");
    span.setAttribute("aria-hidden", "true");
    span.className = `pointer-events-none absolute left-0 top-0 select-none whitespace-nowrap rounded bg-background/70 px-1 text-[11px] font-medium ${className ?? ""}`;
    span.style.willChange = "transform";
    parent.appendChild(span);
    el.current = span;
    return () => {
      span.remove();
      el.current = null;
    };
  }, [gl, className]);
  useEffect(() => {
    if (!el.current) return;
    el.current.textContent = text;
    el.current.style.color = color ?? "";
  });
  useFrame(({ camera, size }) => {
    const a = anchor.current;
    const span = el.current;
    if (!a || !span) return;
    a.getWorldPosition(v).project(camera);
    const hidden = v.z > 1 || v.z < -1;
    span.style.display = hidden ? "none" : "";
    const x = (v.x * 0.5 + 0.5) * size.width;
    const y = (-v.y * 0.5 + 0.5) * size.height;
    span.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  });
  return <object3D ref={anchor} position={position} />;
}
