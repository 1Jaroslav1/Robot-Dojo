"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { ArrowHelper, Group } from "three";
import { invalidate } from "@react-three/fiber";
import {
  type Mat3,
  type Quat,
  det,
  integrateExpMap,
  integrateQuaternion,
  integrateRotationEuler,
  integrateRotationEulerOrtho,
  matVec,
  orthogonalityError,
  quatToRotmat,
  rotationError,
  rotmatToQuat,
} from "@robot-dojo/rd-core/src/kin";
import { Arrow, ControlGroup, Label3D, FrameAxes, LabButton, LabShell, MatrixView, Plot, Readouts, Scene3D, Select, SeriesBuffer, Slider, Tex, setArrow, useFixedStepLoop, useSampled, LAB_COLORS } from "@/shared/lab";
import { useT } from "@/shared/i18n";
import { DEG, fmt } from "@/shared/lab/latex";
import { poseMatrix, rows3 } from "@/shared/lab/three/convert";
import { SERIES_COLORS } from "@/shared/lab/theme";
import { BodyBox, sceneHeight, type FrameModeProps } from "./shared";
import { INTEGRATOR_LABELS, integratorsFromParams, type Integrator } from "./model";

interface Sim {
  C: Record<Integrator, Mat3>;
  q: Quat;
  diverged: Record<Integrator, boolean>;
  lastPlot: number;
}

const SPACING = 1.3;

export function AngularVelocityMode({ shell, lab, out, params, variant }: FrameModeProps) {
  const { state: s, patch } = lab;
  const t = useT("frame-lab");
  const tk = useT("labkit");
  const integrators = useMemo(() => integratorsFromParams(params.integrators), [params.integrators]);
  const C0 = useMemo(() => rows3(s.C), [s.C]);
  const offsets = integrators.map((_, i) => (i - (integrators.length - 1) / 2) * SPACING);

  const fresh = (): Sim => ({
    C: { euler: C0, "euler-ortho": C0, quat: C0, exp: C0 },
    q: rotmatToQuat(C0),
    diverged: { euler: false, "euler-ortho": false, quat: false, exp: false },
    lastPlot: -1,
  });
  const sim = useRef<Sim>(fresh());
  const groups = useRef<(Group | null)[]>([]);
  const arrows = useRef<(ArrowHelper | null)[]>([]);
  const detBuf = useMemo(() => new SeriesBuffer(["time (s)", ...integrators.map((k) => INTEGRATOR_LABELS[k])], 3000), [integrators]);
  const orthBuf = useMemo(() => new SeriesBuffer(["time (s)", ...integrators.map((k) => INTEGRATOR_LABELS[k])], 3000), [integrators]);
  const errBuf = useMemo(() => new SeriesBuffer(["time (s)", ...integrators.filter((k) => k !== "exp").map((k) => INTEGRATOR_LABELS[k])], 3000), [integrators]);

  const stateRef = useRef(s);
  useLayoutEffect(() => {
    stateRef.current = s;
  });

  const step = (dt: number) => {
    const st = stateRef.current;
    const w = st.omega;
    const f = st.omegaFrame as "body" | "world";
    const S = sim.current;
    for (const k of integrators) {
      if (S.diverged[k]) continue;
      if (k === "euler") S.C.euler = integrateRotationEuler(S.C.euler, w, dt, f);
      else if (k === "euler-ortho") S.C["euler-ortho"] = integrateRotationEulerOrtho(S.C["euler-ortho"], w, dt, f);
      else if (k === "quat") {
        S.q = integrateQuaternion(S.q, w, dt, f);
        S.C.quat = quatToRotmat(S.q);
      } else S.C.exp = integrateExpMap(S.C.exp, w, dt, f);
      const d = det(S.C[k]);
      if (!Number.isFinite(d) || d > 50) S.diverged[k] = true;
    }
  };

  const render = (t: number) => {
    const S = sim.current;
    const st = stateRef.current;
    integrators.forEach((k, i) => {
      const g = groups.current[i];
      if (g) {
        poseMatrix(S.C[k], [offsets[i], 0, 0], g.matrix);
        g.matrixWorldNeedsUpdate = true;
      }
      const a = arrows.current[i];
      if (a) setArrow(a, [offsets[i], 0, 0], st.omegaFrame === "body" ? matVec(S.C.exp, st.omega) : st.omega, 0.25);
    });
    if (t - S.lastPlot >= 1 / 60 || t < S.lastPlot) {
      S.lastPlot = t;
      detBuf.push(t, ...integrators.map((k) => det(S.C[k]) - 1));
      orthBuf.push(t, ...integrators.map((k) => orthogonalityError(S.C[k])));
      errBuf.push(t, ...integrators.filter((k) => k !== "exp").map((k) => rotationError(S.C.exp, S.C[k]) * DEG));
      const e = S.C.euler;
      out.emitAll({
        t_s: t,
        det_c: det(e),
        orth_error: orthogonalityError(e),
        det_c_ortho: det(S.C["euler-ortho"]),
        quat_norm: Math.hypot(...S.q),
        angle_error_quat_deg: rotationError(S.C.exp, S.C.quat) * DEG,
      });
    }
    invalidate();
  };

  const loop = useFixedStepLoop((dt) => step(dt), { dt: s.dt, maxSubsteps: 2000, onFrame: ({ t }) => render(t) });
  const snap = useSampled(() => ({ C: { ...sim.current.C }, q: sim.current.q.slice(), diverged: { ...sim.current.diverged }, t: loop.stepper.current.t }), 6);

  const restart = () => {
    sim.current = fresh();
    loop.resetTime();
    detBuf.clear();
    orthBuf.clear();
    errBuf.clear();
    render(0);
  };

  const S = snap;
  const time = snap.t;
  const tl = t("omega.timeAxis");
  const lbl = (ks: Integrator[]) => [tl, ...ks.map((k) => t(`integrators.${k}`))];
  const controls = (
    <>
      <div className="flex flex-wrap gap-2">
        <LabButton onClick={loop.toggle} pressed={loop.running} title={loop.running ? tk("run.pauseTitle") : tk("run.resumeTitle")}>
          {loop.running ? tk("run.pause") : tk("run.play")}
        </LabButton>
        <LabButton onClick={() => loop.stepOnce()} disabled={loop.running} title={tk("run.stepTitle")}>
          {tk("run.step")}
        </LabButton>
        <LabButton onClick={restart}>{t("omega.restart")}</LabButton>
      </div>
      <ControlGroup title={t("omega.group")}>
        {(["ωx", "ωy", "ωz"] as const).map((l, i) => (
          <Slider key={l} label={l} value={s.omega[i]} min={-6} max={6} step={0.1} unit="rad/s" onChange={(v) => patch({ omega: s.omega.map((x, j) => (j === i ? v : x)) })} />
        ))}
        <Select
          label={t("omega.expressedIn")}
          value={s.omegaFrame}
          options={[
            { value: "body", label: t("omega.body") },
            { value: "world", label: t("omega.world") },
          ]}
          onChange={(v) => patch({ omegaFrame: v })}
        />
      </ControlGroup>
      <Slider label={t("omega.dt")} value={s.dt} min={0.001} max={0.1} step={0.001} unit="s" onChange={(v) => patch({ dt: v })} hint={t("omega.dtHint")} />
    </>
  );

  const viewport = (
    <Scene3D
      height={sceneHeight(variant)}
      frameloop="demand"
      cameraPosition={[0.4, -3.3, 1.7]}
      gridSection={0.5}
      zoom={variant === "playground"}
      ariaLabel={t("omega.sceneAria", { count: integrators.length, list: integrators.map((k) => t(`integrators.${k}`)).join(", ") })}
    >
      {integrators.map((k, i) => (
        <group key={k}>
          <group ref={(g) => void (groups.current[i] = g)} matrixAutoUpdate={false}>
            <FrameAxes size={0.45} />
            <BodyBox color={SERIES_COLORS[i]} opacity={0.35} />
          </group>
          <Arrow ref={(a) => void (arrows.current[i] = a)} origin={[offsets[i], 0, 0]} vector={[0, 0, 0]} color={LAB_COLORS.accent} />
          <Label3D position={[offsets[i], 0, -0.55]} text={`${t(`integrators.${k}`)}${S.diverged[k] ? t("omega.diverged") : ""}`} color={SERIES_COLORS[i]} />
        </group>
      ))}
    </Scene3D>
  );

  const readouts = (
    <Readouts
      items={[
        { label: t("omega.time"), value: time, unit: "s", precision: 2 },
        ...integrators.flatMap((k) => [
          { label: `det C − 1 · ${t(`integrators.${k}`)}`, value: det(S.C[k]) - 1, precision: 6, tone: Math.abs(det(S.C[k]) - 1) > 1e-3 ? ("danger" as const) : ("default" as const) },
        ]),
      ]}
    />
  );

  const plots = (
    <div className="grid gap-3 lg:grid-cols-2">
      <Plot buffer={detBuf} title={t("omega.detTitle")} csvLabel="Determinant drift" labels={lbl(integrators)} xLabel={tl} yLabel="det C − 1 (–)" colors={SERIES_COLORS} />
      <Plot buffer={orthBuf} title={t("omega.orthTitle")} csvLabel="Orthogonality error" labels={lbl(integrators)} xLabel={tl} yLabel="‖CᵀC − I‖max (–)" colors={SERIES_COLORS} />
      <Plot buffer={errBuf} title={t("omega.errTitle")} csvLabel="Angle error vs exact exp map" labels={lbl(integrators.filter((k) => k !== "exp"))} xLabel={tl} yLabel={t("omega.errAxis")} colors={SERIES_COLORS} className="lg:col-span-2" />
    </div>
  );

  const math = (
    <div className="space-y-2">
      <Tex display>{`\\text{Euler: } C_{k+1} = C_k + \\Delta t\\, C_k[\\omega]_\\times,\\quad \\det C_{k+1} = \\det C_k\\,(1+\\|\\omega\\|^2\\Delta t^2)`}</Tex>
      <Tex display>{`q_{k+1} = \\frac{q_k + \\tfrac{\\Delta t}{2} q_k \\otimes (0,\\omega)}{\\|\\cdot\\|},\\qquad C_{k+1} = C_k \\exp([\\omega]_\\times \\Delta t)`}</Tex>
      <div className="grid gap-x-6 lg:grid-cols-2">
        <MatrixView M={S.C.euler} label="C_{\mathrm{Euler}}" precision={4} />
        <MatrixView M={S.C.exp} label="C_{\exp}" precision={4} />
      </div>
      <Tex display>{`\\|q\\| = ${fmt(Math.hypot(...S.q), 6)}`}</Tex>
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} plots={plots} math={math} description={t("omega.description")} />;
}
