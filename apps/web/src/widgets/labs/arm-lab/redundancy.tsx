"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Group, Mesh, Object3D } from "three";
import { invalidate } from "@react-three/fiber";
import { TransformControls } from "@react-three/drei";
import {
  clampToLimits,
  fk,
  ikSolve,
  jointLimits,
  manipulability,
  matVec,
  norm,
  nullSpaceProjector,
  rotationOf,
  scaleToVelocityLimits,
  taskPriority,
  translationOf,
  vadd,
  vscale,
} from "@robot-dojo/rd-core/src/kin";
import { useT } from "@/shared/i18n";
import { ControlGroup, LabButton, LabShell, MatrixView, Plot, Readouts, SeriesBuffer, Slider, Tex, Toggle, useFixedStepLoop, usePlaneDrag, useSampled, LAB_COLORS } from "@/shared/lab";
import { DEG, fmt } from "@/shared/lab/latex";
import { cn } from "@/shared/lib/cn";
import { ArmModel, Marker } from "./arm-model";
import { ArmScene, RobotControls, robotLabel, type ArmModeProps } from "./shared";
import { buildTasks, elbowIndex, homeOf, isPlanar, trajectoryRef, type TaskId } from "./model";

interface Sim {
  target?: number[];
  q: number[];
  qdot: number[];
  errors: Record<TaskId, number>;
  w: number;
  tAnim: number;
  lastPlot: number;
}

function PlanarTarget({ meshRef, onDrag, onEnd }: { meshRef: RefObject<Mesh | null>; onDrag: (p: [number, number, number]) => void; onEnd: () => void }) {
  const drag = usePlaneDrag({ onDrag, onEnd });
  return (
    <mesh ref={meshRef} {...drag}>
      <sphereGeometry args={[0.07, 24, 24]} />
      <meshStandardMaterial color={LAB_COLORS.target} />
    </mesh>
  );
}

export function RedundancyMode({ shell, lab, out, params, variant, chain, robot, robots }: ArmModeProps) {
  const { state: s, patch } = lab;
  const tr = useT("arm-lab");
  const tk = useT("labkit");
  const taskLabel = (id: TaskId) => tr(`red.tasks.${id}`);
  const planar = isPlanar(robot);
  const qHome = useMemo(() => homeOf(chain), [chain]);
  const R0 = useMemo(() => rotationOf(fk(chain, qHome).ee), [chain, qHome]);
  const kElbow = elbowIndex(robot);
  const sim = useRef<Sim>({ q: qHome.slice(), qdot: qHome.map(() => 0), errors: { ee: 0, elbow: 0, posture: 0 }, w: 0, tAnim: 0, lastPlot: -1 });
  const qRef = useRef<number[]>(qHome.slice());
  const targetRef = useRef<number[]>(s.target.slice());
  const dragging = useRef(false);
  const handle = useRef<Group>(null);
  const [handleObj, setHandleObj] = useState<Group | null>(null);
  const handleRef = useCallback((g: Group | null) => {
    handle.current = g;
    setHandleObj(g);
  }, []);
  const targetMesh = useRef<Mesh | null>(null);
  const elbowNow = useRef<Mesh>(null);
  const elbowGoal = useRef<Mesh>(null);
  const errBuf = useMemo(() => new SeriesBuffer(["time (s)", "end-effector", "elbow"], 3000), []);
  const stRef = useRef(s);
  useLayoutEffect(() => {
    stRef.current = s;
  });
  const active = s.stack.filter((_, i) => s.stackOn[i]) as TaskId[];
  const activeRef = useRef(active);
  const animate = s.animateTarget;
  const animRef = useRef(animate);
  useLayoutEffect(() => {
    activeRef.current = active;
    animRef.current = animate;
  });

  useEffect(() => {
    if (!dragging.current) targetRef.current = s.target.slice();
  }, [s.target]);

  const vlim = jointLimits(chain).map((l) => l.velocity ?? 3);
  const step = (dt: number) => {
    const st = stRef.current;
    const S = sim.current;
    let target = targetRef.current;
    if (animRef.current && !dragging.current) {
      S.tAnim += dt;
      target = trajectoryRef("figure-8", target, planar ? 0.3 : 0.12, 0.6, S.tAnim, planar).p;
    }
    const act = activeRef.current;
    let qdot = S.q.map(() => 0);
    const { tasks, errors, Jee } = buildTasks(robot, chain, S.q, act.length ? act : ["ee"], {
      position: target,
      rotation: !planar && st.holdOrientation ? R0 : undefined,
      elbowHeight: st.elbowHeight,
      qHome,
      gain: st.gain,
    });
    if (act.length) qdot = taskPriority(tasks, st.lambda).qdot;
    if (Math.abs(st.selfMotion) > 1e-9) {
      const N = nullSpaceProjector(Jee);
      let dir = matVec(N, S.q.map((_, i) => (i === (planar ? 0 : 2) ? 1 : 0)));
      if (norm(dir) < 1e-6) dir = matVec(N, S.q.map((_, i) => (i === 0 ? 1 : 0)));
      const nd = norm(dir);
      if (nd > 1e-9) qdot = vadd(qdot, vscale(dir, st.selfMotion / nd));
    }
    qdot = scaleToVelocityLimits(qdot, vlim).qdot;
    S.q = clampToLimits(chain, vadd(S.q, vscale(qdot, dt)));
    S.qdot = qdot;
    S.errors = errors;
    S.w = manipulability(Jee.slice(0, planar ? 2 : 3));
    S.target = target;
  };

  const render = (t: number) => {
    const S = sim.current;
    qRef.current = S.q;
    const f = fk(chain, S.q);
    const e = translationOf(f.frames[kElbow]);
    elbowNow.current?.position.set(e[0], e[1], e[2]);
    if (planar) elbowGoal.current?.position.set(e[0], stRef.current.elbowHeight, 0);
    else elbowGoal.current?.position.set(e[0], e[1], stRef.current.elbowHeight);
    const tg = S.target ?? targetRef.current;
    if (!dragging.current) {
      targetMesh.current?.position.set(tg[0], tg[1], tg[2]);
      handle.current?.position.set(tg[0], tg[1], tg[2]);
    }
    if (t - S.lastPlot >= 1 / 30 || t < S.lastPlot) {
      S.lastPlot = t;
      errBuf.push(t, S.errors.ee * 1000, S.errors.elbow * 1000);
      out.emitAll({
        ik_error_mm: S.errors.ee * 1000,
        elbow_error_mm: S.errors.elbow * 1000,
        posture_error_deg: S.errors.posture * DEG,
        elbow_z: e[planar ? 1 : 2],
        manipulability: S.w,
        self_motion: stRef.current.selfMotion,
        ee_x: translationOf(f.ee)[0],
        ee_y: translationOf(f.ee)[1],
        ee_z: translationOf(f.ee)[2],
      });
    }
    invalidate();
  };

  const loop = useFixedStepLoop(step, { dt: 0.004, maxSubsteps: 30, onFrame: ({ t }) => render(t) });
  const S = useSampled(() => ({ ...sim.current }), 6);

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= s.stack.length) return;
    const st = s.stack.slice();
    const on = s.stackOn.slice();
    [st[i], st[j]] = [st[j], st[i]];
    [on[i], on[j]] = [on[j], on[i]];
    patch({ stack: st, stackOn: on });
  };

  const solveNow = () => {
    const tgt = targetRef.current;
    const r = ikSolve(chain, !planar && s.holdOrientation ? { position: tgt, rotation: R0 } : { position: tgt }, sim.current.q, { seed: s.seed, maxIterations: 200 });
    sim.current.q = r.q;
    render(loop.stepper.current?.t ?? 0);
  };

  const showStack = params.taskStackEditor !== false || variant === "playground";
  const controls = (
    <>
      <div className="flex flex-wrap gap-2">
        <LabButton onClick={loop.toggle} pressed={loop.running}>
          {loop.running ? tk("run.pause") : tk("run.play")}
        </LabButton>
        <LabButton onClick={solveNow} title={tr("red.solveTitle")}>
          {tr("red.solve")}
        </LabButton>
        <LabButton
          onClick={() => {
            sim.current.q = qHome.slice();
            render(0);
          }}
        >
          {tr("common.home")}
        </LabButton>
      </div>
      <RobotControls lab={lab} robot={robot} robots={robots} lengths={false} />
      <ControlGroup title={tr("red.targetPosition")}>
        {(planar ? ["x", "y"] : ["x", "y", "z"]).map((l, i) => (
          <Slider key={l} label={tr("red.target", { axis: l })} value={s.target[i]} min={planar ? -2.3 : -1} max={planar ? 2.3 : 1.2} step={0.01} unit="m" onChange={(v) => patch({ target: s.target.map((x, j) => (j === i ? v : x)) })} />
        ))}
        {!planar && <Toggle label={tr("red.holdOrientation")} checked={s.holdOrientation} onChange={(v) => patch({ holdOrientation: v })} />}
        <Toggle label={tr("red.animate")} checked={animate} onChange={(v) => patch({ animateTarget: v })} />
      </ControlGroup>
      {(params.nullSpaceSlider !== false || variant === "playground") && (
        <Slider label={tr("red.selfMotion")} value={s.selfMotion} min={-1.5} max={1.5} step={0.05} unit="rad/s" onChange={(v) => patch({ selfMotion: v })} hint={tr("red.selfMotionHint")} />
      )}
      {showStack && (
        <ControlGroup title={tr("red.stack")}>
          <ol className="space-y-1">
            {s.stack.map((id, i) => (
              <li key={id} className={cn("flex items-center gap-2 rounded-md border border-border px-2 py-1 text-sm", !s.stackOn[i] && "opacity-60")}>
                <span className="w-4 text-xs text-muted-foreground">{i + 1}.</span>
                <label className="flex flex-1 items-center gap-2">
                  <input type="checkbox" checked={s.stackOn[i]} onChange={(e) => patch({ stackOn: s.stackOn.map((x, k) => (k === i ? e.target.checked : x)) })} className="accent-[var(--primary)]" />
                  {taskLabel(id as TaskId)}
                </label>
                <button type="button" className="rounded px-1 hover:bg-muted disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={tr("red.moveUp", { task: taskLabel(id as TaskId) })}>
                  ↑
                </button>
                <button type="button" className="rounded px-1 hover:bg-muted disabled:opacity-30" disabled={i === s.stack.length - 1} onClick={() => move(i, 1)} aria-label={tr("red.moveDown", { task: taskLabel(id as TaskId) })}>
                  ↓
                </button>
              </li>
            ))}
          </ol>
        </ControlGroup>
      )}
      <Slider label={tr(planar ? "red.elbowY" : "red.elbowZ")} value={s.elbowHeight} min={planar ? -1 : 0} max={planar ? 1 : 1} step={0.01} unit="m" onChange={(v) => patch({ elbowHeight: v })} />
      <Slider label={tr("red.taskGain")} value={s.gain} min={0.5} max={20} step={0.5} unit="1/s" onChange={(v) => patch({ gain: v })} />
      <Slider label={tr("common.damping")} value={s.lambda} min={0} max={0.2} step={0.005} unit="–" onChange={(v) => patch({ lambda: v })} />
    </>
  );

  const viewport = (
    <>
      <ArmScene robot={robot} s={s} variant={variant} ariaLabel={tr("red.aria", { robot: robotLabel(robot, tr) })}>
        <ArmModel chain={chain} qRef={qRef} radius={planar ? 0.035 : 0.025} frameSize={planar ? 0.2 : 0.1} />
        <mesh ref={elbowNow}>
          <sphereGeometry args={[planar ? 0.06 : 0.035, 16, 16]} />
          <meshStandardMaterial color={LAB_COLORS.accent} />
        </mesh>
        <mesh ref={elbowGoal}>
          <sphereGeometry args={[planar ? 0.05 : 0.03, 16, 16]} />
          <meshStandardMaterial color={LAB_COLORS.accent} transparent opacity={0.35} />
        </mesh>
        {planar ? (
          <PlanarTarget
            meshRef={targetMesh}
            onDrag={(p) => {
              dragging.current = true;
              targetRef.current = [p[0], p[1], 0];
              targetMesh.current?.position.set(p[0], p[1], 0);
            }}
            onEnd={() => {
              dragging.current = false;
              patch({ target: targetRef.current.map((v) => Math.round(v * 1000) / 1000), animateTarget: false });
            }}
          />
        ) : (
          <>
            <group ref={handleRef}>
              <Marker position={[0, 0, 0]} color={LAB_COLORS.target} radius={0.03} />
            </group>
            {handleObj && (
            <TransformControls
              object={handleObj as Object3D}
              mode="translate"
              size={1.2}
              onMouseDown={() => {
                dragging.current = true;
              }}
              onMouseUp={() => {
                dragging.current = false;
                patch({ target: targetRef.current.map((v) => Math.round(v * 1000) / 1000), animateTarget: false });
              }}
              onObjectChange={() => {
                const h = handle.current;
                if (h && dragging.current) targetRef.current = [h.position.x, h.position.y, h.position.z];
              }}
            />
            )}
          </>
        )}
      </ArmScene>
      <p className="text-xs text-muted-foreground">{tr(planar ? "red.legendPlanar" : "red.legendSpatial")}</p>
    </>
  );

  const readouts = (
    <Readouts
      items={[
        { label: tr("red.eeError"), value: S.errors.ee * 1000, unit: "mm", precision: 1, tone: S.errors.ee > 0.005 ? "warning" : "success" },
        { label: tr("red.elbowError"), value: S.errors.elbow * 1000, unit: "mm", precision: 1 },
        { label: tr("red.postureError"), value: S.errors.posture * DEG, unit: "deg", precision: 1 },
        ...(params.manipulabilityReadout !== false ? [{ label: tr("common.manipulability"), value: S.w, precision: 4 }] : []),
        { label: "‖q̇‖", value: Math.hypot(...S.qdot), unit: "rad/s", precision: 3 },
      ]}
    />
  );

  const plots = <Plot buffer={errBuf} title={tr("red.taskErrors")} csvLabel="Task errors" labels={[tr("common.time"), tr("red.seriesEe"), tr("red.seriesElbow")]} xLabel={tr("common.time")} yLabel={tr("common.errorMm")} />;

  const math = (
    <div className="space-y-2">
      <Tex display>{`\\dot q_1 = J_1^{+}\\dot x_1,\; P_1 = I - J_1^{+}J_1,\\qquad \\dot q_k = \\dot q_{k-1} + (J_k P_{k-1})^{+}(\\dot x_k - J_k\\dot q_{k-1})`}</Tex>
      <Tex display>{`\\dot q \\mathrel{+}= N_{EE}\\,\\nu,\\quad N_{EE} = I - J_{EE}^{+}J_{EE}\;(\\text{${tr("tex.selfMotion")} } \\nu = ${fmt(s.selfMotion, 2)}\\,\\mathrm{rad/s})`}</Tex>
      <p className="text-xs text-muted-foreground">{tr("red.activeOrder", { order: active.map((id) => taskLabel(id)).join(" ≻ ") || tr("red.none") })}</p>
      <MatrixView M={S.q.map((v) => v * DEG)} label="q\;(\mathrm{deg})" precision={1} />
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} plots={plots} math={math} description={tr("red.description")} />;
}
