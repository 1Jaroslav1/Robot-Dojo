"use client";
import { useEffect, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Grid, OrbitControls, OrthographicCamera, PerspectiveCamera } from "@react-three/drei";
import { cn } from "@/shared/lib/cn";
import { useLabTheme } from "../theme";
import { FrameAxes } from "./frame-axes";

export interface Scene3DProps {
  children?: ReactNode;
  /** "3d": perspective, orbit; "2d": orthographic top view of the x–y plane (planar robots). */
  view?: "3d" | "2d";
  /** CSS height of the canvas. */
  height?: number | string;
  /** 3D camera position (z is up). */
  cameraPosition?: [number, number, number];
  /** Orbit target / 2D view centre. */
  target?: [number, number, number];
  /** Half-size of the region to fit in 2D (m). */
  extent?: number;
  grid?: boolean;
  /** Grid cell / section size (m). */
  gridCell?: number;
  gridSection?: number;
  /** World frame triad at the origin. */
  axes?: boolean;
  /** Orbit/pan controls (false for the hero). */
  controls?: boolean;
  /** Wheel zoom; off by default in lessons so the page scrolls. */
  zoom?: boolean;
  /** "demand" (default): render only on change, call invalidate() from sims; "always": continuous. */
  frameloop?: "demand" | "always";
  /** Describe the scene for screen readers (what is drawn, what the controls do). */
  ariaLabel: string;
  className?: string;
}

function Fit2D({ extent, tx, ty }: { extent: number; tx: number; ty: number }) {
  const get = useThree((s) => s.get);
  const size = useThree((s) => s.size);
  const cameraId = useThree((s) => s.camera.uuid);
  useEffect(() => {
    const { camera, invalidate } = get();
    camera.zoom = Math.max(1, Math.min(size.width, size.height) / (2 * extent));
    camera.position.set(tx, ty, 50);
    camera.lookAt(tx, ty, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [get, cameraId, size.width, size.height, extent, tx, ty]);
  return null;
}

/**
 * r3f Canvas with z-up camera, orbit controls, grid in the x–y plane and a world triad. Client-only:
 * labs are loaded with dynamic import from the registry, so this never renders on the server.
 */
export function Scene3D({
  children,
  view = "3d",
  height = 360,
  cameraPosition = [2.2, -2.8, 1.8],
  target = [0, 0, 0],
  extent = 2,
  grid = true,
  gridCell = 0.1,
  gridSection = 1,
  axes = true,
  controls = true,
  zoom = true,
  frameloop = "demand",
  ariaLabel,
  className,
}: Scene3DProps) {
  const theme = useLabTheme();
  const tkey = target.join(",");
  return (
    <div role="img" aria-label={ariaLabel} className={cn("relative w-full overflow-hidden rounded-md border border-border bg-background", className)} style={{ height }}>
      <Canvas frameloop={frameloop} dpr={[1, 2]} gl={{ antialias: true, alpha: true }} style={{ touchAction: controls ? "none" : "auto" }}>
        {view === "2d" ? (
          <>
            <OrthographicCamera makeDefault position={[target[0], target[1], 50]} up={[0, 1, 0]} near={0.01} far={200} />
            <Fit2D extent={extent} tx={target[0]} ty={target[1]} />
          </>
        ) : (
          <PerspectiveCamera makeDefault position={cameraPosition} up={[0, 0, 1]} fov={40} near={0.01} far={200} />
        )}
        {controls && <OrbitControls key={`${view}:${tkey}`} makeDefault target={target} enableRotate={view === "3d"} enableZoom={zoom} enableDamping={false} screenSpacePanning />}
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, -4, 6]} intensity={1.2} />
        <directionalLight position={[-3, 2, 2]} intensity={0.4} />
        {grid && (
          <Grid
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, 0, -0.001]}
            cellSize={gridCell}
            sectionSize={gridSection}
            cellThickness={0.6}
            sectionThickness={1}
            cellColor={theme.border}
            sectionColor={theme.mutedForeground}
            fadeDistance={view === "2d" ? 1000 : 25}
            infiniteGrid
            followCamera={false}
          />
        )}
        {axes && <FrameAxes size={gridSection * 0.3} opacity={0.6} />}
        {children}
      </Canvas>
    </div>
  );
}
