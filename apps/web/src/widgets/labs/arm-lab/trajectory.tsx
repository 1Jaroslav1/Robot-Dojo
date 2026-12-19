"use client";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Mesh } from "three";
import { invalidate } from "@react-three/fiber";
import { fk, kinematicControlStep, translationOf } from "@robot-dojo/rd-core/src/kin";
import { useT } from "@/shared/i18n";
import { LabButton, LabShell, Plot, PolyLine, Readouts, Select, SeriesBuffer, Slider, Tex, Toggle, Trail, useFixedStepLoop, useSampled, LAB_COLORS } from "@/shared/lab";
import { fmt } from "@/shared/lab/latex";
import { ArmModel } from "./arm-model";
import { ArmScene, RobotControls, robotLabel, type ArmModeProps } from "./shared";
import { homeOf, isPlanar, trajectoryRef } from "./model";

interface Sim {
  q: number[];
  t: number;
  err: number;
  sq: number;
  n: number;
  maxErr: number;
  qdMax: number;
  lastPlot: number;
}

export function TrajectoryMode({ shell, lab, out, variant, chain, robot, robots }: ArmModeProps) {
  const { state: s, patch } = lab;
  const tr = useT("arm-lab");
  const tk = useT("labkit");
  const planar = isPlanar(robot);
  const kind = s.traj;
  const q0 = useMemo(() => homeOf(chain), [chain]);
  const fresh = (): Sim => ({ q: q0.slice(), t: 0, err: 0, sq: 0, n: 0, maxErr: 0, qdMax: 0, lastPlot: -1 });
  const sim = useRef<Sim>(fresh());
  const qRef = useRef<number[]>(q0.slice());
  const desired = useRef<Mesh>(null);
  const trail = useMemo(() => new Trail(1500, LAB_COLORS.primary), []);
  const errBuf = useMemo(() => new SeriesBuffer(["time (s)", "‖e‖"], 4000), []);
  const [lambdaOn, setLambdaOn] = useState(false);
  const stRef = useRef({ s, kind, lambdaOn });
  useLayoutEffect(() => {
    stRef.current = { s, kind, lambdaOn };
  });
  const path = useMemo(() => Array.from({ length: 201 }, (_, i) => trajectoryRef(kind, s.trajCenter, s.trajR, 1, (2 * Math.PI * i) / 200, planar).p), [kind, s.trajCenter, s.trajR, planar]);

  const step = (dt: number) => {
    const { s: st, kind: k, lambdaOn: lo } = stRef.current;
    const S = sim.current;
    const ref = trajectoryRef(k, st.trajCenter, st.trajR, st.trajW, S.t, planar);
    const r = kinematicControlStep(chain, S.q, { position: ref.p, linearVelocity: st.feedForward ? ref.v : [0, 0, 0] }, { gain: st.gain, dt, lambda: lo ? st.lambda : 0 });
    S.q = r.q;
    S.t += dt;
    S.err = Math.hypot(...(planar ? r.error.slice(0, 2) : r.error));
    S.qdMax = Math.max(...r.qdot.map(Math.abs));
    if (S.t > 2 * Math.PI / st.trajW) {
      // statistics after the first lap (transient excluded)
      S.sq += S.err * S.err;
      S.n++;
      S.maxErr = Math.max(S.maxErr, S.err);
    }
  };

  const render = (t: number) => {
    const S = sim.current;
    const { s: st, kind: k } = stRef.current;
    qRef.current = S.q;
    const p = translationOf(fk(chain, S.q).ee);
    const d = trajectoryRef(k, st.trajCenter, st.trajR, st.trajW, S.t, planar).p;
    desired.current?.position.set(d[0], d[1], d[2]);
    if (t - S.lastPlot >= 1 / 60 || t < S.lastPlot) {
      S.lastPlot = t;
      trail.push(p[0], p[1], p[2]);
      errBuf.push(S.t, S.err * 1000);
      const rms = S.n ? Math.sqrt(S.sq / S.n) * 1000 : NaN;
      out.emitAll({ tracking_error_mm: S.err * 1000, rms_error_mm: rms, max_error_mm: S.maxErr * 1000, max_qdot: S.qdMax, ee_x: p[0], ee_y: p[1], ee_z: p[2] });
    }
    invalidate();
  };

  const loop = useFixedStepLoop(step, { dt: 0.001, maxSubsteps: 100, onFrame: ({ t }) => render(t) });
  const S = useSampled(() => ({ ...sim.current }), 6);

  const restart = () => {
    sim.current = fresh();
    trail.clear();
    errBuf.clear();
    loop.resetTime();
    render(0);
  };

  const rms = S.n ? Math.sqrt(S.sq / S.n) * 1000 : NaN;
  const controls = (
    <>
      <div className="flex flex-wrap gap-2">
        <LabButton onClick={loop.toggle} pressed={loop.running}>
          {loop.running ? tk("run.pause") : tk("run.play")}
        </LabButton>
        <LabButton onClick={restart}>{tr("common.restart")}</LabButton>
      </div>
      <RobotControls lab={lab} robot={robot} robots={robots} lengths={false} />
      <Select
        label={tr("traj.path")}
        value={kind}
        options={[
          { value: "circle", label: tr("traj.circle") },
          { value: "figure-8", label: tr("traj.figure8") },
        ]}
        onChange={(v) => patch({ traj: v })}
      />
      <Slider label={tr("common.gainK")} value={s.gain} min={0} max={50} step={0.5} unit="1/s" onChange={(v) => patch({ gain: v })} />
      <Slider label={tr("traj.angularSpeed")} value={s.trajW} min={0.1} max={5} step={0.05} unit="rad/s" onChange={(v) => patch({ trajW: v })} />
      <Slider label={tr("traj.radius")} value={s.trajR} min={0.02} max={planar ? 0.8 : 0.3} step={0.01} unit="m" onChange={(v) => patch({ trajR: v })} />
      <Toggle label={tr("traj.feedForward")} checked={s.feedForward} onChange={(v) => patch({ feedForward: v })} hint={tr("traj.feedForwardHint")} />
      <Toggle label={tr("traj.dls")} checked={lambdaOn} onChange={setLambdaOn} />
      {lambdaOn && <Slider label={tr("common.damping")} value={s.lambda} min={0} max={0.3} step={0.005} unit="m" onChange={(v) => patch({ lambda: v })} />}
    </>
  );

  const viewport = (
    <ArmScene robot={robot} s={s} variant={variant} ariaLabel={tr("traj.aria", { robot: robotLabel(robot, tr), path: tr(kind === "circle" ? "traj.circle" : "traj.figure8"), gain: s.gain })}>
      <ArmModel chain={chain} qRef={qRef} radius={planar ? 0.035 : 0.025} frameSize={planar ? 0.2 : 0.08} />
      <PolyLine points={path} color={LAB_COLORS.target} dashed />
      <primitive object={trail.object} />
      <mesh ref={desired}>
        <sphereGeometry args={[planar ? 0.04 : 0.015, 16, 16]} />
        <meshStandardMaterial color={LAB_COLORS.target} />
      </mesh>
    </ArmScene>
  );

  const readouts = (
    <Readouts
      items={[
        { label: tr("traj.trackingError"), value: S.err * 1000, unit: "mm", precision: 2 },
        { label: tr("traj.rms"), value: Number.isFinite(rms) ? rms : "—", unit: "mm", precision: 2 },
        { label: tr("traj.maxError"), value: S.n ? S.maxErr * 1000 : "—", unit: "mm", precision: 2 },
        { label: tr("common.maxQd"), value: S.qdMax, unit: "rad/s", precision: 2 },
        { label: tr("traj.time"), value: S.t, unit: "s", precision: 1 },
      ]}
    />
  );

  const plots = <Plot buffer={errBuf} title={tr("common.trackingError")} csvLabel="Tracking error" labels={[tr("common.time"), "‖e‖"]} xLabel={tr("common.time")} yLabel="‖x_d − x‖ (mm)" />;

  const math = (
    <div className="space-y-2">
      <Tex display>{`\\dot q = J_P^{+}\\big(\\dot x_d + K(x_d - x)\\big)\;\\Rightarrow\; \\dot e = -K e\;(\\text{${tr("tex.withFf")}})`}</Tex>
      <Tex display>{`\\text{${tr("tex.withoutFf")}: } \\|e_\\infty\\| \\approx \\frac{R\\,\\omega}{K} = ${s.gain > 0 ? fmt((s.trajR * s.trajW * 1000) / s.gain, 1) : "\\infty"}\\,\\mathrm{mm}`}</Tex>
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} plots={plots} math={math} description={tr("traj.description")} />;
}
