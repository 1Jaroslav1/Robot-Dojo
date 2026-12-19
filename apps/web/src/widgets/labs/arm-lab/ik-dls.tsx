"use client";
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Mesh } from "three";
import { invalidate } from "@react-three/fiber";
import { geometricJacobian, kinematicControlStep, rowsOf, smallestSingularValue } from "@robot-dojo/rd-core/src/kin";
import { useT } from "@/shared/i18n";
import { Callout, LabButton, LabShell, MatrixView, Plot, PolyLine, Readouts, SeriesBuffer, Slider, Tex, Toggle, useFixedStepLoop, useFmt, usePlaneDrag, useSampled, LAB_COLORS } from "@/shared/lab";
import { fmt } from "@/shared/lab/latex";
import { ArmModel } from "./arm-model";
import { ArmScene, RobotControls, robotLabel, type ArmModeProps } from "./shared";
import { homeOf, linePoint, oscillate, projectOnLine } from "./model";

const PINV = LAB_COLORS.secondary;
const DLS = LAB_COLORS.primary;
const VEL_LIMIT = 20; // rad/s safety clamp so the pseudo-inverse arm stays drawable

interface Sim {
  qP: number[];
  qD: number[];
  qdP: number[];
  qdD: number[];
  errP: number;
  errD: number;
  tl: number;
  s: number;
  peak: number;
  lastPlot: number;
}

function DragTarget({ meshRef, line, onDrag, onEnd }: { meshRef: RefObject<Mesh | null>; line: number[]; onDrag: (s: number) => void; onEnd: () => void }) {
  const drag = usePlaneDrag({ onDrag: (p) => onDrag(projectOnLine(line, p)), onEnd });
  return (
    <mesh ref={meshRef} {...drag}>
      <sphereGeometry args={[0.07, 24, 24]} />
      <meshStandardMaterial color={LAB_COLORS.target} />
    </mesh>
  );
}

export function IkDlsMode({ shell, lab, out, params, variant, chain, robot, robots }: ArmModeProps) {
  const { state: s, patch } = lab;
  const tr = useT("arm-lab");
  const tk = useT("labkit");
  const nf = useFmt();
  const solvers = Array.isArray(params.solvers) ? params.solvers.map(String) : ["pseudo-inverse", "dls"];
  const hasP = solvers.some((x) => x.startsWith("pseudo") || x === "pinv");
  const hasD = solvers.some((x) => x.startsWith("dls") || x.startsWith("damped"));
  const [moving, setMoving] = useState(true);
  const dragging = useRef<number | null>(null);
  const q0 = useMemo(() => {
    // start on the IK solution of the line start (elbow up) so both arms begin on the target
    const st = linePoint(s.ikLine, 0).p;
    let q = homeOf(chain);
    for (let k = 0; k < 200; k++) q = kinematicControlStep(chain, q, { position: st }, { gain: 50, dt: 0.01, lambda: 0.05 }).q;
    return q;
  }, [chain, s.ikLine]);
  const fresh = (): Sim => ({ qP: q0.slice(), qD: q0.slice(), qdP: q0.map(() => 0), qdD: q0.map(() => 0), errP: 0, errD: 0, tl: 0, s: 0, peak: 0, lastPlot: -1 });
  const sim = useRef<Sim>(fresh());
  const qRefP = useRef<number[]>(q0.slice());
  const qRefD = useRef<number[]>(q0.slice());
  const target = useRef<Mesh | null>(null);
  const rateBuf = useMemo(() => new SeriesBuffer(["time (s)", "‖q̇‖ pseudo-inverse", "‖q̇‖ DLS"], 3000), []);
  const errBuf = useMemo(() => new SeriesBuffer(["time (s)", "error pseudo-inverse", "error DLS"], 3000), []);
  const stRef = useRef({ s, moving });
  useLayoutEffect(() => {
    stRef.current = { s, moving };
  });

  const lims = chain.joints.map(() => VEL_LIMIT);
  const step = (dt: number) => {
    const { s: st, moving: mv } = stRef.current;
    const S = sim.current;
    let sv: number;
    let ds = 0;
    if (dragging.current !== null) sv = dragging.current;
    else if (mv) {
      S.tl += dt;
      const o = oscillate(S.tl, st.period);
      sv = o.s;
      ds = o.ds;
    } else sv = st.s;
    S.s = sv;
    const { p, d } = linePoint(st.ikLine, sv);
    const ref = { position: p, linearVelocity: d.map((x) => x * ds) };
    if (hasP) {
      const r = kinematicControlStep(chain, S.qP, ref, { gain: st.gain, dt, lambda: 0, velocityLimits: lims });
      S.qP = r.q;
      S.qdP = r.qdot;
      S.errP = Math.hypot(r.error[0], r.error[1]);
    }
    if (hasD) {
      const r = kinematicControlStep(chain, S.qD, ref, { gain: st.gain, dt, lambda: st.lambda, velocityLimits: lims });
      S.qD = r.q;
      S.qdD = r.qdot;
      S.errD = Math.hypot(r.error[0], r.error[1]);
    }
  };

  const render = (t: number) => {
    const S = sim.current;
    qRefP.current = S.qP;
    qRefD.current = S.qD;
    const { p } = linePoint(stRef.current.s.ikLine, S.s);
    target.current?.position.set(p[0], p[1], 0);
    if (t - S.lastPlot >= 1 / 60 || t < S.lastPlot) {
      S.lastPlot = t;
      const nP = Math.hypot(...S.qdP);
      const nD = Math.hypot(...S.qdD);
      S.peak = Math.max(S.peak, Math.max(...S.qdP.map(Math.abs)));
      rateBuf.push(t, hasP ? nP : NaN, hasD ? nD : NaN);
      errBuf.push(t, hasP ? S.errP * 1000 : NaN, hasD ? S.errD * 1000 : NaN);
      out.emitAll({
        s: S.s,
        max_qdot: Math.max(...S.qdP.map(Math.abs)),
        max_qdot_dls: Math.max(...S.qdD.map(Math.abs)),
        peak_qdot: S.peak,
        tracking_error_mm: S.errD * 1000,
        tracking_error_pinv_mm: S.errP * 1000,
        sigma_min: smallestSingularValue(rowsOf(geometricJacobian(chain, S.qD), 0, 2)),
        lambda: stRef.current.s.lambda,
      });
    }
    invalidate();
  };

  const loop = useFixedStepLoop(step, { dt: 0.001, maxSubsteps: 100, onFrame: ({ t }) => render(t) });
  const S = useSampled(() => ({ ...sim.current }), 6);

  const restart = () => {
    sim.current = fresh();
    loop.resetTime();
    rateBuf.clear();
    errBuf.clear();
    render(0);
  };

  const sigmaMin = smallestSingularValue(rowsOf(geometricJacobian(chain, S.qD), 0, 2));
  const Jd = rowsOf(geometricJacobian(chain, S.qD), 0, 2);

  const controls = (
    <>
      <div className="flex flex-wrap gap-2">
        <LabButton onClick={loop.toggle} pressed={loop.running}>
          {loop.running ? tk("run.pause") : tk("run.play")}
        </LabButton>
        <LabButton onClick={restart}>{tr("common.restart")}</LabButton>
      </div>
      <RobotControls lab={lab} robot={robot} robots={robots} lengths={false} />
      <Toggle label={tr("ik.moveTarget")} checked={moving} onChange={setMoving} />
      <Slider label={tr("ik.targetS")} value={moving ? S.s : s.s} min={0} max={1} step={0.005} unit="–" disabled={moving} onChange={(v) => patch({ s: v })} hint={tr("ik.targetSHint")} />
      <Slider label={tr("ik.period")} value={s.period} min={2} max={30} step={0.5} unit="s" onChange={(v) => patch({ period: v })} />
      {(params.lambdaSlider !== false || variant === "playground") && <Slider label={tr("ik.dampingDls")} value={s.lambda} min={0} max={0.5} step={0.005} unit="m" onChange={(v) => patch({ lambda: v })} />}
      <Slider label={tr("common.gainK")} value={s.gain} min={0} max={50} step={0.5} unit="1/s" onChange={(v) => patch({ gain: v })} />
    </>
  );

  const pts = [linePoint(s.ikLine, 0).p, linePoint(s.ikLine, 1).p];
  const viewport = (
    <>
      <ArmScene robot={robot} s={s} variant={variant} target={[(s.ikLine[0] + s.ikLine[2]) / 2 - 0.3, 0.4, 0]} extent={(Math.abs(s.ikLine[2] - s.ikLine[0]) + 0.6) / 2 + 0.6} ariaLabel={tr("ik.aria", { robot: robotLabel(robot, tr) })}>
        {hasP && <ArmModel chain={chain} qRef={qRefP} color={PINV} opacity={0.75} radius={0.03} frameSize={0.2} />}
        {hasD && <ArmModel chain={chain} qRef={qRefD} color={DLS} radius={0.035} frameSize={0.2} />}
        <PolyLine points={pts} color={LAB_COLORS.target} dashed />
        <DragTarget
          meshRef={target}
          line={s.ikLine}
          onDrag={(v) => {
            setMoving(false);
            dragging.current = v;
          }}
          onEnd={() => {
            if (dragging.current !== null) patch({ s: dragging.current });
            dragging.current = null;
          }}
        />
      </ArmScene>
      <p className="text-xs text-muted-foreground">
        {hasP && <span style={{ color: PINV }}>{tr("ik.orange")} </span>}
        {hasD && <span style={{ color: DLS }}>{tr("ik.blue")} </span>}
        {tr("ik.clamped", { limit: VEL_LIMIT })}
      </p>
      {sigmaMin < 0.05 && <Callout tone="warning">{tr("ik.nearSingular", { sigma: nf(sigmaMin, 4) })}</Callout>}
    </>
  );

  const readouts = (
    <Readouts
      items={[
        { label: tr("ik.maxPinv"), value: Math.max(...S.qdP.map(Math.abs)), unit: "rad/s", precision: 2 },
        { label: tr("ik.maxDls"), value: Math.max(...S.qdD.map(Math.abs)), unit: "rad/s", precision: 2 },
        { label: tr("ik.peakPinv"), value: S.peak, unit: "rad/s", precision: 2 },
        { label: tr("ik.errDls"), value: S.errD * 1000, unit: "mm", precision: 1 },
        { label: tr("ik.errPinv"), value: S.errP * 1000, unit: "mm", precision: 1 },
        { label: "σ_min", value: sigmaMin, unit: "m", precision: 4 },
      ]}
    />
  );

  const plots =
    params.jointRatePlot === false ? null : (
      <div className="grid gap-3 lg:grid-cols-2">
        <Plot buffer={rateBuf} title={tr("ik.rateNorm")} csvLabel="Joint-rate norm" labels={[tr("common.time"), tr("ik.seriesRatePinv"), tr("ik.seriesRateDls")]} xLabel={tr("common.time")} yLabel="‖q̇‖ (rad/s)" colors={[PINV, DLS]} />
        <Plot buffer={errBuf} title={tr("common.trackingError")} csvLabel="Tracking error" labels={[tr("common.time"), tr("ik.seriesErrPinv"), tr("ik.seriesErrDls")]} xLabel={tr("common.time")} yLabel={tr("common.errorMm")} colors={[PINV, DLS]} />
      </div>
    );

  const math = (
    <div className="space-y-2">
      <Tex display>{`J^{+} = \\textstyle\\sum_i \\frac{1}{\\sigma_i} v_i u_i^{\\top},\\qquad J^{*} = J^{\\top}(JJ^{\\top}+\\lambda^2 I)^{-1} = \\sum_i \\frac{\\sigma_i}{\\sigma_i^2+\\lambda^2} v_i u_i^{\\top}`}</Tex>
      <Tex display>{`\\max_i \\tfrac{\\sigma_i}{\\sigma_i^2+\\lambda^2} = \\tfrac{1}{2\\lambda} = ${s.lambda > 0 ? fmt(1 / (2 * s.lambda), 2) : "\\infty"}\;\\mathrm{rad/m}`}</Tex>
      <MatrixView M={Jd} label="J_P^{DLS}" />
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} plots={plots} math={math} description={tr("ik.description")} />;
}

