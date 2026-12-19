"use client";
import { useEffect, useMemo, useRef, type KeyboardEvent, type RefObject } from "react";
import type { Mesh } from "three";
import { invalidate } from "@react-three/fiber";
import { fk, ikSolve, translationOf } from "@robot-dojo/rd-core/src/kin";
import { useT } from "@/shared/i18n";
import { LabShell, Scene3D, useFixedStepLoop, usePlaneDrag, useFmt, LAB_COLORS } from "@/shared/lab";
import { ArmModel } from "./arm-model";
import type { ArmModeProps } from "./shared";
import { homeOf, reachOf } from "./model";

function Handle({ meshRef, onDrag, onStart }: { meshRef: RefObject<Mesh | null>; onDrag: (p: [number, number, number]) => void; onStart: () => void }) {
  const drag = usePlaneDrag({ onDrag, onStart });
  return (
    <mesh ref={meshRef} {...drag}>
      <sphereGeometry args={[0.11, 28, 28]} />
      <meshStandardMaterial color={LAB_COLORS.target} transparent opacity={0.85} />
    </mesh>
  );
}

/** Landing-page hero: a 3R arm whose end-effector you drag; iterative IK (rd-core ikSolve) keeps up. */
export function HeroMode({ shell, out, chain, robot, lab }: ArmModeProps) {
  const reach = reachOf(robot, lab.state.l2, lab.state.l3);
  const qRef = useRef<number[]>(homeOf(chain));
  const target = useRef<[number, number, number]>([1.2, 0.8, 0]);
  const touched = useRef(false);
  const handle = useRef<Mesh | null>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const tIdle = useRef(0);
  const t = useT("arm-lab");
  const f = useFmt();

  const clampReach = (p: [number, number, number]): [number, number, number] => {
    const r = Math.hypot(p[0], p[1]);
    const max = reach * 0.995;
    return r > max ? [(p[0] * max) / r, (p[1] * max) / r, 0] : [p[0], p[1], 0];
  };

  const solve = () => {
    const r = ikSolve(chain, { position: target.current }, qRef.current, { maxIterations: 12, restarts: false, tolerance: 1e-4 });
    qRef.current = r.q;
  };

  useFixedStepLoop(
    (dt) => {
      if (!touched.current) {
        tIdle.current += dt;
        const ti = tIdle.current;
        target.current = [1.2 + 0.45 * Math.cos(0.6 * ti), 0.7 + 0.35 * Math.sin(1.2 * ti), 0];
      }
    },
    {
      dt: 1 / 120,
      maxSubsteps: 8,
      onFrame: () => {
        solve();
        const p = translationOf(fk(chain, qRef.current).ee);
        handle.current?.position.set(p[0], p[1], 0);
        if (status.current) status.current.textContent = t("hero.status", { x: f(p[0], 2), y: f(p[1], 2) });
        out.emitAll({ ee_x: p[0], ee_y: p[1] });
        invalidate();
      },
    },
  );

  const onKey = (e: KeyboardEvent) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    touched.current = true;
    target.current = clampReach([target.current[0] + m[0], target.current[1] + m[1], 0]);
  };

  const viewport = useMemo(
    () => (
      <div tabIndex={0} onKeyDown={onKey} aria-label={t("hero.aria")} className="rounded-lg focus-visible:outline-2">
        <Scene3D view="2d" height={340} extent={reach * 0.75} target={[reach * 0.35, reach * 0.3, 0]} controls={false} axes={false} gridSection={1} ariaLabel={t("hero.sceneAria")}>
          <ArmModel chain={chain} qRef={qRef} radius={0.05} frameSize={0.3} />
          <Handle
            meshRef={handle}
            onStart={() => {
              touched.current = true;
            }}
            onDrag={(p) => {
              target.current = clampReach(p);
            }}
          />
        </Scene3D>
      </div>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the scene is built once per robot; drag handlers write refs, so other values must not rebuild it
    [chain, reach, t],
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
