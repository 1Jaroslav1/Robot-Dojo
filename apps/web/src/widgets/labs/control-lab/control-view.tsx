"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { chainKinematics, crba, gainsFromNaturalFrequency, gravityTorques, operationalSpaceTerms } from "@robot-dojo/rd-core";
import {
  Callout,
  ControlGroup,
  DEG,
  LabButton,
  LabShell,
  MatrixView,
  Plot,
  Readouts,
  Select,
  SeriesBuffer,
  Slider,
  Tex,
  Toggle,
  fmt,
  useFixedStepLoop,
  useFmt,
  type ReadoutItem,
} from "@/shared/lab";
import { useT } from "@/shared/i18n";
import { mulberry32 } from "@/shared/lib/rng";
import { Every, Live, PointTrail, RunButtons } from "../dynamics-lab/common/live";
import { PlanarCanvas, type Bounds, type PlanarCanvasHandle } from "../dynamics-lab/common/planar-canvas";
import { ArmControlSim, DEFAULT_PARAMS, tableFrame, type CtrlMode } from "./control-sim";
import { toParams, type ModeProps } from "./state";

function boundsFor(mode: CtrlMode): Bounds {
  if (mode === "pd" || mode === "computed-torque") return { x0: -2.2, x1: 2.2, y0: -2.2, y1: 2.2 };
  if (mode === "impedance") return { x0: -0.35, x1: 1.15, y0: -0.55, y1: 0.75 };
  return { x0: -0.45, x1: 1.25, y0: -0.95, y1: 0.85 };
}

function makeBuffers(mode: CtrlMode) {
  // buffer names are CSV column ids (English); `labels` are message keys under "series" (null = keep the symbol)
  if (mode === "pd" || mode === "computed-torque")
    return {
      a: { buf: new SeriesBuffer(["time (s)", "q1", "q1 ref", "q2", "q2 ref"], 4000), labels: ["time", null, "q1Ref", null, "q2Ref"], title: "stepResponse", csv: "Step response", y: "jointAngle", dashed: [1, 3] },
      b: { buf: new SeriesBuffer(["time (s)", "τ1", "τ2"], 4000), labels: ["time", null, null], title: "jointTorques", csv: "Joint torques", y: "torque", dashed: [] as number[] },
    };
  if (mode === "osc")
    return {
      a: { buf: new SeriesBuffer(["time (s)", "x", "x ref", "y", "y ref"], 4000), labels: ["time", null, "xRef", null, "yRef"], title: "eePosition", csv: "End-effector position", y: "position", dashed: [1, 3] },
      b: { buf: new SeriesBuffer(["time (s)", "tracking error"], 4000), labels: ["time", "trackingError"], title: "trackingError", csv: "Tracking error", y: "errorMm", dashed: [] as number[] },
    };
  if (mode === "impedance")
    return {
      a: { buf: new SeriesBuffer(["time (s)", "contact force", "predicted steady force"], 4000), labels: ["time", "contactForce", "predictedForce"], title: "contactForce", csv: "Contact force", y: "force", dashed: [1] },
      b: { buf: new SeriesBuffer(["time (s)", "penetration"], 4000), labels: ["time", "penetration"], title: "wallPenetration", csv: "Wall penetration", y: "penetrationMm", dashed: [] as number[] },
    };
  return {
    a: { buf: new SeriesBuffer(["time (s)", "normal force", "target", "+2 N", "−2 N"], 4000), labels: ["time", "normalForce", "target", null, null], title: "contactForce", csv: "Contact force", y: "force", dashed: [1, 2, 3] },
    b: { buf: new SeriesBuffer(["time (s)", "path error"], 4000), labels: ["time", "pathError"], title: "pathError", csv: "Path error", y: "errorMm", dashed: [] as number[] },
  };
}

type BufSpec = ReturnType<typeof makeBuffers>["a"];

export function ControlView({ api, common, out }: ModeProps) {
  const { state: s, set, patch } = api;
  const mode = s.mode as CtrlMode;
  const [sim] = useState(() => new ArmControlSim(mode, { ...DEFAULT_PARAMS, ...toParams(s) }));
  const [bufs] = useState(() => makeBuffers(mode));
  const [every] = useState(() => new Every(0.01));
  const [trail] = useState(() => new PointTrail(800));
  const [payloadOn, setPayloadOn] = useState(false);
  const canvas = useRef<PlanarCanvasHandle>(null);
  const jointMode = mode === "pd" || mode === "computed-torque";
  const t = useT("control-lab");
  const f = useFmt();
  const seriesLabels = (b: BufSpec) => b.buf.names.map((n, i) => (b.labels[i] ? t(`series.${b.labels[i]}`) : n));

  useEffect(() => sim.setParams(toParams(s)), [sim, s]);
  useEffect(() => sim.setPayload(payloadOn ? s.payloadKg : 0), [sim, payloadOn, s.payloadKg]);

  const draw = useCallback(() => {
    const k = chainKinematics(sim.plant, sim.q);
    const ref = sim.reference();
    canvas.current?.draw((p) => {
      const th = p.theme;
      const v = p.view;
      // environment
      if (mode === "impedance") {
        p.rect(sim.p.wallX, v.y0, v.x1 - sim.p.wallX, v.y1 - v.y0, th.mutedForeground, 0.25);
        p.line([[sim.p.wallX, v.y0], [sim.p.wallX, v.y1]], th.mutedForeground, 2);
        p.text(sim.p.wallX + 0.02, v.y1 - 0.05, t("canvas.wall", { k: f(sim.p.kEnv, 0) }), th.mutedForeground);
      }
      if (mode === "hybrid") {
        const f = tableFrame(sim.p.tilt);
        const a = [f.point[0] - 0.5 * f.t[0], f.point[1] - 0.5 * f.t[1]];
        const b = [f.point[0] + 0.5 * f.t[0], f.point[1] + 0.5 * f.t[1]];
        const d = 0.08;
        p.poly([a, b, [b[0] - d * f.nOut[0], b[1] - d * f.nOut[1]], [a[0] - d * f.nOut[0], a[1] - d * f.nOut[1]]], th.mutedForeground, 0.3, th.mutedForeground);
        const s0 = [f.point[0] - sim.p.sweep * f.t[0], f.point[1] - sim.p.sweep * f.t[1]];
        const s1 = [f.point[0] + sim.p.sweep * f.t[0], f.point[1] + sim.p.sweep * f.t[1]];
        p.line([s0, s1], th.success, 3, [6, 4]);
      }
      p.rect(-0.08, -0.04, 0.16, 0.04, th.mutedForeground, 0.6);
      // reference
      if (jointMode) {
        const kr = chainKinematics(sim.base, ref.q);
        p.line([...kr.p, kr.eePos], th.mutedForeground, 3, [6, 5]);
      } else if (mode === "osc" && sim.p.circle) {
        const pts: number[][] = [];
        for (let i = 0; i <= 64; i++) pts.push([sim.p.target[0] + sim.p.circleR * Math.cos((i / 64) * 2 * Math.PI), sim.p.target[1] + sim.p.circleR * Math.sin((i / 64) * 2 * Math.PI)]);
        p.line(pts, th.success, 1.5, [4, 4]);
      }
      p.line(trail.points(), th.primary, 1.5, [3, 3]);
      if (!jointMode) {
        const tx = mode === "osc" || mode === "impedance" ? sim.p.target : ref.x;
        p.dot(tx[0], tx[1], 9, undefined, th.danger);
        p.line([[tx[0] - 0.04, tx[1]], [tx[0] + 0.04, tx[1]]], th.danger, 1.5);
        p.line([[tx[0], tx[1] - 0.04], [tx[0], tx[1] + 0.04]], th.danger, 1.5);
        if (mode === "osc" && sim.p.circle) p.dot(ref.x[0], ref.x[1], 4, th.success);
      }
      // robot
      const pts = [...k.p, k.eePos];
      p.line(pts, th.foreground, 7);
      for (const q of k.p) p.dot(q[0], q[1], 5, th.background, th.foreground);
      p.dot(k.eePos[0], k.eePos[1], 4, th.primary);
      if (sim.payload > 0) {
        const r = 0.03 + 0.03 * Math.cbrt(sim.payload);
        p.rect(k.eePos[0] - r / 2, k.eePos[1] - r / 2, r, r, th.warning, 0.9, th.foreground);
      }
      // contact force the robot exerts on the environment
      const plane = sim.contactPlane();
      if (plane && sim.normalForce > 0.05) {
        const sc = mode === "impedance" ? 0.004 : 0.012;
        p.arrow(k.eePos[0], k.eePos[1], -plane.normal[0] * sim.normalForce * sc, -plane.normal[1] * sim.normalForce * sc, th.danger, 2.5);
        p.text(k.eePos[0] + 0.03, k.eePos[1] + 0.05, `${f(sim.normalForce, 1)} N`, th.danger);
      }
      if (sim.diverged) p.text((v.x0 + v.x1) / 2, v.y1 - 0.06 * (v.y1 - v.y0), t("canvas.unstable"), th.danger, "center");
    });
  }, [sim, mode, jointMode, trail, t, f]);

  const publish = useCallback(() => {
    const err = sim.eeError() * 1000;
    const o: Record<string, number> = { time: sim.t, tracking_error_mm: err, tracking_error_rms_mm: sim.trackingRms() * 1000, payload_kg: sim.payload };
    for (let i = 0; i < sim.n; i++) o[`torque${i + 1}`] = sim.tau[i];
    if (jointMode) {
      const r = sim.rec.results({ minBand: 0.2 * (Math.PI / 180) });
      let os = 0;
      let st = 0;
      let sse = 0;
      let settled = true;
      r.forEach((x, i) => {
        o[`overshoot_pct_q${i + 1}`] = x.overshootPct;
        o[`steady_state_error_q${i + 1}`] = x.settled ? x.steadyStateError * DEG : NaN;
        os = Math.max(os, x.overshootPct);
        st = Math.max(st, x.settlingTime);
        if (Math.abs(x.steadyStateError) > Math.abs(sse)) sse = x.steadyStateError;
        settled &&= x.settled;
      });
      o.overshoot_pct = os;
      o.settling_time = settled ? st : NaN;
      o.steady_state_error = settled ? Math.abs(sse) * DEG : NaN;
      if (sim.p.reference === "sine") o.tracking_error_deg = Math.max(...sim.q.map((q, i) => Math.abs(sim.reference().q[i] - q))) * DEG;
      if (mode === "computed-torque") {
        const g = gainsFromNaturalFrequency(sim.p.wn, sim.p.zeta);
        o.kp = g.kp;
        o.kd = g.kd;
      } else {
        o.kp = sim.p.kp;
        o.kd = sim.p.kd;
      }
    } else {
      const ee = sim.ee();
      o.ee_x = ee[0];
      o.ee_y = ee[1];
    }
    if (mode === "impedance" || mode === "hybrid") {
      o.contact_force = sim.normalForce;
      o.penetration_mm = sim.penetration * 1000;
    }
    if (mode === "impedance") o.contact_force_predicted = sim.predictedWallForce();
    if (mode === "hybrid") {
      o.force_error = sim.normalForce - sim.p.forceDes;
      o.path_error_mm = err;
      if (sim.bandSamples > 0) o.in_band_pct = (100 * sim.inBand) / sim.bandSamples;
    }
    out.emitAll(o);
  }, [sim, mode, jointMode, out]);

  const loop = useFixedStepLoop(
    (dt) => {
      sim.step(dt);
      if (!every.tick(sim.t)) return;
      const ref = sim.reference();
      const ee = sim.ee();
      trail.push(ee[0], ee[1]);
      const { a, b } = bufs;
      if (jointMode) {
        a.buf.push(sim.t, sim.q[0] * DEG, ref.q[0] * DEG, sim.q[1] * DEG, ref.q[1] * DEG);
        b.buf.push(sim.t, sim.tau[0], sim.tau[1]);
      } else if (mode === "osc") {
        a.buf.push(sim.t, ee[0], ref.x[0], ee[1], ref.x[1]);
        b.buf.push(sim.t, sim.eeError() * 1000);
      } else if (mode === "impedance") {
        a.buf.push(sim.t, sim.normalForce, sim.predictedWallForce());
        b.buf.push(sim.t, sim.penetration * 1000);
      } else {
        a.buf.push(sim.t, sim.normalForce, sim.p.forceDes, sim.p.forceDes + 2, sim.p.forceDes - 2);
        b.buf.push(sim.t, sim.eeError() * 1000);
      }
    },
    {
      dt: 0.001,
      onFrame: () => {
        draw();
        publish();
      },
    },
  );

  useEffect(() => {
    draw();
    publish();
  }, [draw, publish, s]);

  const onPointer = (phase: "down" | "move" | "up", x: number, y: number) => {
    if (mode !== "osc" && mode !== "impedance") return false;
    if (phase === "up") return;
    const r = (v: number) => Math.round(v * 1000) / 1000;
    if (mode === "osc") patch({ tx: r(x), ty: r(y) });
    else patch({ itx: r(x), ity: r(y) });
    return true;
  };

  const randomTarget = () => {
    const rnd = mulberry32(s.seed);
    if (jointMode) patch({ q1t: Math.round(-60 + 150 * rnd()), q2t: Math.round(-90 + 180 * rnd()) });
    else if (mode === "osc") {
      const a = rnd() * Math.PI - Math.PI / 4;
      const rr = 0.45 + 0.6 * rnd();
      patch({ tx: Math.round(rr * Math.cos(a) * 100) / 100, ty: Math.round(rr * Math.sin(a) * 100) / 100 });
    } else if (mode === "impedance") patch({ itx: Math.round((0.6 + 0.35 * rnd()) * 100) / 100, ity: Math.round((-0.1 + 0.4 * rnd()) * 100) / 100 });
  };

  const showPayload = s.payloadChange || common.variant === "playground";
  const controls = (
    <>
      {jointMode && (
        <ControlGroup title={t("controls.reference")}>
          <Slider label={t("controls.targetQ1")} value={s.q1t} min={-90} max={180} step={1} unit="deg" onChange={(v) => set("q1t", v)} />
          <Slider label={t("controls.targetQ2")} value={s.q2t} min={-150} max={150} step={1} unit="deg" onChange={(v) => set("q2t", v)} />
          <Select label={t("controls.reference")} value={s.reference} options={[{ value: "step", label: t("controls.step") }, { value: "sine", label: t("controls.sine") }]} onChange={(v) => set("reference", v)} />
          <LabButton onClick={randomTarget} title={t("controls.randomTargetTitle")}>
            {t("controls.randomTarget")}
          </LabButton>
        </ControlGroup>
      )}
      {mode === "pd" && (
        <ControlGroup title={t("controls.pdGains")}>
          <Slider label="Kp" value={s.kp} min={0} max={1000} step={5} unit="N·m/rad" onChange={(v) => set("kp", v)} />
          <Slider label="Kd" value={s.kd} min={0} max={150} step={1} unit="N·m·s/rad" onChange={(v) => set("kd", v)} />
          {(s.gravityCompensationToggle || common.variant === "playground") && <Toggle label={t("controls.gravityComp")} checked={s.gravityComp} onChange={(v) => set("gravityComp", v)} />}
        </ControlGroup>
      )}
      {mode === "computed-torque" && (
        <ControlGroup title={t("controls.closedLoop")}>
          <Slider label={t("controls.wn")} value={s.wn} min={1} max={40} step={0.5} unit="rad/s" onChange={(v) => set("wn", v)} />
          <Slider label={t("controls.zeta")} value={s.zeta} min={0} max={2} step={0.05} unit="–" onChange={(v) => set("zeta", v)} />
          <Slider label={t("controls.massError")} value={s.massError} min={-20} max={20} step={1} unit="%" onChange={(v) => set("massError", v)} hint={t("controls.massErrorHint")} />
        </ControlGroup>
      )}
      {(mode === "osc" || mode === "hybrid") && (
        <ControlGroup title={t("controls.taskGains")}>
          <Slider label={t("controls.kpTask")} value={s.kpTask} min={0} max={600} step={5} unit="1/s²" onChange={(v) => set("kpTask", v)} />
          <Slider label={t("controls.kdTask")} value={s.kdTask} min={0} max={80} step={1} unit="1/s" onChange={(v) => set("kdTask", v)} />
          {(s.nullSpacePostureToggle || common.variant === "playground") && !(mode === "osc" && s.orientation) && <Toggle label={t("controls.posture")} checked={s.posture} onChange={(v) => set("posture", v)} hint="τ₀ = 20(q₀ − q) − 4 q̇, projected by Nᵀ = I − Jᵀ J̄ᵀ" />}
        </ControlGroup>
      )}
      {mode === "osc" && (
        <ControlGroup title={t("controls.targetPose")}>
          <Slider label={t("controls.targetX")} value={s.tx} min={-1} max={1.2} step={0.01} unit="m" onChange={(v) => set("tx", v)} />
          <Slider label={t("controls.targetY")} value={s.ty} min={-1} max={1.2} step={0.01} unit="m" onChange={(v) => set("ty", v)} />
          <Toggle label={t("controls.orientation")} checked={s.orientation} onChange={(v) => set("orientation", v)} />
          {s.orientation && <Slider label={t("controls.targetPhi")} value={s.tphi} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("tphi", v)} />}
          <Toggle label={t("controls.circle")} checked={s.circle} onChange={(v) => set("circle", v)} />
          {s.circle && (
            <>
              <Slider label={t("controls.circleR")} value={s.circleR} min={0.02} max={0.3} step={0.01} unit="m" onChange={(v) => set("circleR", v)} />
              <Slider label={t("controls.circleW")} value={s.circleW} min={0.2} max={6} step={0.1} unit="rad/s" onChange={(v) => set("circleW", v)} />
            </>
          )}
          <LabButton onClick={randomTarget} title={t("controls.randomTargetTitle")}>
            {t("controls.randomTarget")}
          </LabButton>
        </ControlGroup>
      )}
      {mode === "impedance" && (
        <ControlGroup title={t("controls.robotEnv")}>
          <Slider label={t("controls.kRobot")} value={s.kRobot} min={10} max={3000} step={10} unit="N/m" onChange={(v) => set("kRobot", v)} />
          <Slider label={t("controls.dRobot")} value={s.dRobot} min={0} max={200} step={1} unit="N·s/m" onChange={(v) => set("dRobot", v)} />
          <Slider label={t("controls.kEnv")} value={s.kEnv} min={100} max={50000} step={100} unit="N/m" onChange={(v) => set("kEnv", v)} />
          <Slider label={t("controls.wallX")} value={s.wallX} min={0.4} max={0.95} step={0.01} unit="m" onChange={(v) => set("wallX", v)} />
          <Slider label={t("controls.mu")} value={s.mu} min={0} max={1} step={0.05} unit="–" onChange={(v) => set("mu", v)} />
          <Slider label={t("controls.targetX")} value={s.itx} min={0} max={1} step={0.01} unit="m" onChange={(v) => set("itx", v)} />
          <Slider label={t("controls.targetY")} value={s.ity} min={-0.4} max={0.7} step={0.01} unit="m" onChange={(v) => set("ity", v)} />
          <LabButton onClick={randomTarget} title={t("controls.randomTargetTitle")}>
            {t("controls.randomTarget")}
          </LabButton>
        </ControlGroup>
      )}
      {mode === "hybrid" && (
        <ControlGroup title={t("controls.wiping")}>
          <Slider label={t("controls.forceDes")} value={s.forceDes} min={0} max={30} step={0.5} unit="N" onChange={(v) => set("forceDes", v)} />
          {(s.tiltedTable || common.variant === "playground") && <Slider label={t("controls.tilt")} value={s.tilt} min={-20} max={20} step={1} unit="deg" onChange={(v) => set("tilt", v)} />}
          <Slider label={t("controls.sweep")} value={s.sweep} min={0} max={0.3} step={0.01} unit="m" onChange={(v) => set("sweep", v)} />
          <Slider label={t("controls.sweepW")} value={s.sweepW} min={0} max={4} step={0.1} unit="rad/s" onChange={(v) => set("sweepW", v)} />
          <Slider label={t("controls.kf")} value={s.kf} min={0} max={3} step={0.1} unit="–" onChange={(v) => set("kf", v)} />
          <Slider label={t("controls.kTable")} value={s.kEnv} min={500} max={50000} step={100} unit="N/m" onChange={(v) => set("kEnv", v)} />
          <Slider label={t("controls.mu")} value={s.mu} min={0} max={1} step={0.05} unit="–" onChange={(v) => set("mu", v)} />
        </ControlGroup>
      )}
      {showPayload && (
        <ControlGroup title={t("controls.payloadGroup")}>
          <Slider label={t("controls.payloadKg")} value={s.payloadKg} min={0} max={3} step={0.1} unit="kg" onChange={(v) => set("payloadKg", v)} />
          <LabButton onClick={() => setPayloadOn((p) => !p)} pressed={payloadOn} title={t("controls.payloadTitle")}>
            {payloadOn ? t("controls.dropPayload") : t("controls.attachPayload")}
          </LabButton>
        </ControlGroup>
      )}
    </>
  );

  const readouts = (
    <Live hz={8}>
      {() => {
        const items: ReadoutItem[] = [{ label: t("readouts.time"), value: sim.t, unit: "s", precision: 2 }];
        if (jointMode) {
          const r = sim.rec.results({ minBand: 0.2 * (Math.PI / 180) });
          r.forEach((x, i) => {
            items.push({ label: `q${i + 1}`, value: sim.q[i] * DEG, unit: "deg", precision: 1 });
            items.push({ label: t("readouts.overshoot", { q: `q${i + 1}` }), value: x.overshootPct, unit: "%", precision: 1 });
            items.push({ label: t("readouts.settling", { q: `q${i + 1}` }), value: Number.isFinite(x.settlingTime) ? x.settlingTime : t("readouts.settlingNow"), unit: Number.isFinite(x.settlingTime) ? "s" : undefined, precision: 2 });
            items.push({ label: t("readouts.sse", { q: `q${i + 1}` }), value: x.settled ? x.steadyStateError * DEG : "—", unit: x.settled ? "deg" : undefined, precision: 2, tone: x.settled && Math.abs(x.steadyStateError * DEG) > 0.5 ? "warning" : "default" });
          });
        } else {
          const ee = sim.ee();
          items.push({ label: t("readouts.eeX"), value: ee[0], unit: "m" }, { label: t("readouts.eeY"), value: ee[1], unit: "m" });
          items.push({ label: mode === "hybrid" ? t("readouts.pathError") : t("readouts.trackingError"), value: sim.eeError() * 1000, unit: "mm", precision: 1 });
        }
        if (mode === "impedance" || mode === "hybrid") items.push({ label: t("readouts.contactForce"), value: sim.normalForce, unit: "N", precision: 2, tone: mode === "hybrid" && sim.normalForce > 0 ? (Math.abs(sim.normalForce - sim.p.forceDes) <= 2 ? "success" : "warning") : "default" });
        if (mode === "impedance") items.push({ label: t("readouts.predictedForce"), value: sim.predictedWallForce(), unit: "N", precision: 2 });
        if (mode === "hybrid" && sim.bandSamples > 0) items.push({ label: t("readouts.inBand"), value: (100 * sim.inBand) / sim.bandSamples, unit: "%", precision: 1 });
        items.push({ label: t("readouts.payload"), value: sim.payload, unit: "kg", precision: 1 });
        const sat = Array.from(sim.tau).some((tau) => Math.abs(tau) >= 1999);
        return (
          <div className="space-y-2">
            {sim.diverged && <Callout tone="danger">{t("readouts.unstable")}</Callout>}
            {sat && <Callout tone="warning">{t("readouts.saturated")}</Callout>}
            <Readouts items={items} />
          </div>
        );
      }}
    </Live>
  );

  const math = (
    <Live hz={4}>
      {() => {
        const nominal = sim.controllerModel();
        if (mode === "pd")
          return (
            <div className="space-y-3">
              <Tex display>{`\\tau = K_p (q_d - q) - K_d \\dot q ${sim.p.gravityComp ? "+ g(q)" : ""},\\qquad K_p = ${fmt(sim.p.kp, 1)},\\; K_d = ${fmt(sim.p.kd, 1)}`}</Tex>
              <div className="flex flex-wrap gap-6">
                <MatrixView M={gravityTorques(sim.plant, sim.q)} label="g(q)" suffix="\;\mathrm{N\,m}" />
                <MatrixView M={gravityTorques(nominal, sim.q)} label="\hat g(q)" suffix="\;\mathrm{N\,m}" caption={t("math.gHat")} />
                <MatrixView M={Array.from(sim.tau)} label="\tau" suffix="\;\mathrm{N\,m}" />
              </div>
              <Tex display>{`\\text{${t("math.noG")} } g(q):\\; \\text{${t("math.equilibrium")} } K_p\\, e_{ss} = g(q_{ss}) \\Rightarrow e_{ss} = K_p^{-1} g(q_{ss})`}</Tex>
            </div>
          );
        if (mode === "computed-torque") {
          const g = gainsFromNaturalFrequency(sim.p.wn, sim.p.zeta);
          return (
            <div className="space-y-3">
              <Tex display>{`\\tau = \\hat M(q)\\,(\\ddot q_d + K_d \\dot e + K_p e) + \\hat b + \\hat g,\\qquad K_p = \\omega_n^2 = ${fmt(g.kp, 1)},\\; K_d = 2\\zeta\\omega_n = ${fmt(g.kd, 2)}`}</Tex>
              <div className="flex flex-wrap gap-6">
                <MatrixView M={crba(sim.plant, sim.q)} label="M(q)" caption={t("math.truePlant")} />
                <MatrixView M={crba(nominal, sim.q)} label="\hat M(q)" caption={t("math.model")} />
              </div>
              <Tex display>{`\\text{${t("math.exactModel")}} \\Rightarrow \\ddot e + K_d \\dot e + K_p e = 0 \\text{ ${t("math.everyJoint")} } q`}</Tex>
            </div>
          );
        }
        const rows = mode === "osc" && sim.p.orientation ? [0, 1, 5] : [0, 1];
        const T = operationalSpaceTerms(nominal, sim.q, sim.qd, rows);
        if (mode === "impedance")
          return (
            <div className="space-y-3">
              <Tex display>{`\\tau = J^\\top\\big(K_r (x_d - x) - D_r \\dot x\\big) + g(q),\\quad F_{ss} = \\frac{K_r K_e}{K_r + K_e}(x_d - x_w) = ${fmt(sim.predictedWallForce(), 2)}\\,\\mathrm{N}`}</Tex>
              <div className="flex flex-wrap gap-6">
                <MatrixView M={T.J} label="J_P" caption={t("math.jp")} />
                <MatrixView M={T.Lambda} label="\Lambda" caption={t("math.lambda")} />
              </div>
            </div>
          );
        if (mode === "hybrid") {
          const f = tableFrame(sim.p.tilt);
          const n = [-f.nOut[0], -f.nOut[1]];
          const Om = [
            [1 - n[0] * n[0], -n[0] * n[1]],
            [-n[1] * n[0], 1 - n[1] * n[1]],
          ];
          return (
            <div className="space-y-3">
              <Tex display>{"F = \\Omega\\,\\Lambda\\,\\Omega\\,\\ddot x^* + n\\,\\big(f_d + k_f (f_d - f) - k_{dn}\\, n^\\top \\dot x\\big) + \\mu + p,\\qquad \\tau = J^\\top F + N^\\top \\tau_0"}</Tex>
              <div className="flex flex-wrap gap-6">
                <MatrixView M={n} label="n" caption={t("math.pressing")} />
                <MatrixView M={Om} label="\Omega = I - n n^\top" caption={t("math.motionSel")} />
                <MatrixView M={T.Lambda} label="\Lambda" />
              </div>
            </div>
          );
        }
        return (
          <div className="space-y-3">
            <Tex display>{"F = \\Lambda\\,\\ddot x^* + \\mu + p,\\quad \\ddot x^* = \\ddot x_d + K_d(\\dot x_d - \\dot x) + K_p (x_d - x),\\quad \\tau = J^\\top F + (I - J^\\top \\bar J^\\top)\\,\\tau_0"}</Tex>
            <div className="flex flex-wrap gap-6">
              <MatrixView M={T.J} label="J" caption={sim.p.orientation ? t("math.rowsPhi") : t("math.rowsXY")} />
              <MatrixView M={T.Lambda} label="\Lambda = (J M^{-1} J^\top)^{-1}" />
              <MatrixView M={T.mu} label="\mu" />
              <MatrixView M={T.p} label="p" />
            </div>
          </div>
        );
      }}
    </Live>
  );

  return (
    <LabShell
      {...common}
      description={t(`descriptions.${mode}`)}
      actions={<RunButtons loop={loop} />}
      controls={controls}
      viewport={
        <PlanarCanvas
          ref={canvas}
          bounds={boundsFor(mode)}
          onPointer={mode === "osc" || mode === "impedance" ? onPointer : undefined}
          ariaLabel={`${t("canvas.aria", { mode: t(`modes.${mode}`) })}${mode === "osc" || mode === "impedance" ? t("canvas.ariaDrag") : ""}`}
        />
      }
      readouts={readouts}
      plots={
        <>
          {(mode !== "pd" || s.stepResponsePlot || common.variant === "playground") && (mode !== "impedance" || s.forcePlot || common.variant === "playground") && (
            <Plot buffer={bufs.a.buf} title={t(`plots.${bufs.a.title}`)} csvLabel={bufs.a.csv} labels={seriesLabels(bufs.a)} xLabel={t("plots.time")} yLabel={t(`plots.${bufs.a.y}`)} dashed={bufs.a.dashed} />
          )}
          <Plot buffer={bufs.b.buf} title={t(`plots.${bufs.b.title}`)} csvLabel={bufs.b.csv} labels={seriesLabels(bufs.b)} xLabel={t("plots.time")} yLabel={t(`plots.${bufs.b.y}`)} height={150} />
        </>
      }
      math={math}
    />
  );
}
