"use client";
import { useEffect, useMemo, useRef, type KeyboardEvent, type RefObject } from "react";
import { Plane, Vector3, type Mesh } from "three";
import { invalidate, useThree, type ThreeEvent } from "@react-three/fiber";
import { fk, ikSolve, translationOf } from "@robot-dojo/rd-core/src/kin";
import { useT } from "@/shared/i18n";
import { LabShell, Scene3D, useFixedStepLoop, useFmt, LAB_COLORS } from "@/shared/lab";
import { ArmModel } from "./arm-model";
import type { ArmModeProps } from "./shared";
import { homeOf } from "./model";

type V3 = [number, number, number];
/** Tool z pointing straight down: the gripper approaches from above. */
const DOWN = [
  [1, 0, 0],
  [0, -1, 0],
  [0, 0, -1],
];
/** Where the idle sweep puts the target at time ti. */
const idleTarget = (ti: number): V3 => clampTarget([0.45 + 0.16 * Math.cos(0.6 * ti), 0.12 * Math.sin(0.9 * ti) + 0.1, 0.32 + 0.12 * Math.sin(1.2 * ti)]);

/** The arm's shoulder, and how far (m) the target may sit from it. */
const SHOULDER: V3 = [0, 0, 0.09];
const MAX_REACH = 0.8;

const clampTarget = (p: V3): V3 => {
  const d: V3 = [p[0] - SHOULDER[0], p[1] - SHOULDER[1], p[2] - SHOULDER[2]];
  const r = Math.hypot(d[0], d[1], d[2]);
  const k = r > MAX_REACH ? MAX_REACH / r : 1;
  return [SHOULDER[0] + d[0] * k, SHOULDER[1] + d[1] * k, Math.max(0.08, SHOULDER[2] + d[2] * k)];
};

/** Drag in the plane that faces the camera and passes through the target. */
function useScreenDrag(onDrag: (p: V3) => void, onStart: () => void) {
  const get = useThree((s) => s.get);
  const cb = useRef({ onDrag, onStart });
  useEffect(() => {
    cb.current = { onDrag, onStart };
  });
  const dragging = useRef(false);
  return useMemo(() => {
    const plane = new Plane();
    const hit = new Vector3();
    const dir = new Vector3();
    const setControls = (on: boolean) => {
      const c = get().controls as unknown as { enabled: boolean } | null;
      if (c) c.enabled = on;
    };
    const move = (e: ThreeEvent<PointerEvent>) => {
      if (e.ray.intersectPlane(plane, hit)) cb.current.onDrag([hit.x, hit.y, hit.z]);
    };
    const release = (e: ThreeEvent<PointerEvent>) => {
      if (!dragging.current) return;
      dragging.current = false;
      (e.target as unknown as Element | null)?.releasePointerCapture?.(e.pointerId);
      setControls(true);
      document.body.style.cursor = "";
    };
    return {
      onPointerDown: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        (e.target as unknown as Element | null)?.setPointerCapture?.(e.pointerId);
        dragging.current = true;
        setControls(false);
        document.body.style.cursor = "grabbing";
        get().camera.getWorldDirection(dir);
        plane.setFromNormalAndCoplanarPoint(dir, e.object.position);
        cb.current.onStart();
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
  }, [get]);
}

function Handle({ meshRef, onDrag, onStart }: { meshRef: RefObject<Mesh | null>; onDrag: (p: V3) => void; onStart: () => void }) {
  const drag = useScreenDrag(onDrag, onStart);
  return (
    <mesh ref={meshRef} {...drag}>
      <sphereGeometry args={[0.05, 28, 28]} />
      <meshStandardMaterial color={LAB_COLORS.target} transparent opacity={0.3} depthWrite={false} />
    </mesh>
  );
}

/**
 * Landing-page hero: a 6-axis arm with a two-finger gripper in 3D. Drag the orange target (or use
 * the keys) and iterative IK (rd-core ikSolve, tool kept pointing down) keeps up; drag the
 * background to orbit; the gripper opens and closes.
 */
export function HeroMode({ shell, out, chain }: ArmModeProps) {
  const qRef = useRef<number[]>(homeOf(chain));
  const target = useRef<V3>([0.45, 0.1, 0.35]);
  const touched = useRef(false);
  const handle = useRef<Mesh | null>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const tIdle = useRef(0);
  const open = useRef(1);
  const openGoal = useRef(1);
  const t = useT("arm-lab");
  const f = useFmt();

  const toggleGrip = () => {
    openGoal.current = openGoal.current > 0.5 ? 0 : 1;
    invalidate();
  };

  useFixedStepLoop(
    (dt) => {
      if (!touched.current) {
        tIdle.current += dt;
        const ti = tIdle.current;
        target.current = idleTarget(ti);
        openGoal.current = Math.sin(0.5 * ti) > 0.7 ? 0.1 : 1;
      }
    },
    {
      dt: 1 / 120,
      maxSubsteps: 8,
      onFrame: () => {
        const r = ikSolve(chain, { position: target.current, rotation: DOWN }, qRef.current, { mode: "pose", maxIterations: 12, restarts: false, tolerance: 1e-4, rotationTolerance: 1e-2 });
        qRef.current = r.q;
        open.current += (openGoal.current - open.current) * 0.25;
        const p = translationOf(fk(chain, qRef.current).ee);
        handle.current?.position.set(target.current[0], target.current[1], target.current[2]);
        if (status.current) status.current.textContent = t("hero.status", { x: f(p[0], 2), y: f(p[1], 2), z: f(p[2], 2) });
        out.emitAll({ ee_x: p[0], ee_y: p[1], ee_z: p[2] });
        invalidate();
      },
    },
  );

  const onKey = (e: KeyboardEvent) => {
    if (e.key === " ") {
      e.preventDefault();
      toggleGrip();
      return;
    }
    const d: Record<string, V3> = { ArrowLeft: [0, 0.04, 0], ArrowRight: [0, -0.04, 0], ArrowUp: [0.04, 0, 0], ArrowDown: [-0.04, 0, 0], PageUp: [0, 0, 0.04], PageDown: [0, 0, -0.04] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    touched.current = true;
    const c = target.current;
    target.current = clampTarget([c[0] + m[0], c[1] + m[1], c[2] + m[2]]);
  };

  const viewport = useMemo(
    () => (
      <div tabIndex={0} onKeyDown={onKey} aria-label={t("hero.aria")} className="rounded-lg focus-visible:outline-2">
        <Scene3D view="3d" height={380} extent={1} target={[0.35, 0, 0.2]} cameraPosition={[0.85, -1.15, 0.65]} zoom={false} axes={false} gridCell={0.1} gridSection={0.5} ariaLabel={t("hero.sceneAria")}>
          <ArmModel chain={chain} qRef={qRef} color={LAB_COLORS.secondary} radius={0.022} frameSize={0.08} gripper gripperAxis="z" gripperScale={0.75} gripperOpen={open} sleek />
          <Handle
            meshRef={handle}
            onStart={() => {
              touched.current = true;
            }}
            onDrag={(p) => {
              target.current = clampTarget(p);
            }}
          />
        </Scene3D>
      </div>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the scene is built once per robot; drag handlers write refs, so other values must not rebuild it
    [chain, t],
  );

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  return (
    <LabShell
      {...shell}
      chrome="none"
      viewport={viewport}
      readouts={
        <p ref={status} className="mt-1 text-center text-xs text-muted-foreground tabular-nums" aria-live="off">
          {t("hero.drag")}
        </p>
      }
    />
  );
}
