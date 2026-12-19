"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  cartPoleModel,
  chainKinematics,
  crba,
  doublePendulumModel,
  gravityTorques,
  nonlinearEffects,
  planar2RModel,
  planar3RModel,
  potentialEnergy,
  singlePendulumModel,
  withPayload,
  type ChainModel,
} from "@robot-dojo/rd-core";
import { useT } from "@/shared/i18n";
import {
  Callout,
  ControlGroup,
  DEG,
  LabButton,
  LabShell,
  MatrixView,
  Plot,
  RAD,
  Readouts,
  Select,
  SeriesBuffer,
  Slider,
  Tex,
  Toggle,
  fmt,
  useFixedStepLoop,
  type ReadoutItem,
} from "@/shared/lab";
import { mulberry32 } from "@/shared/lib/rng";
import { ChainSim, METHODS, PeriodMeter, type Method } from "./chain-sim";
import { Every, Live, PointTrail, RunButtons } from "./common/live";
import { PlanarCanvas, type Bounds, type PlanarCanvasHandle } from "./common/planar-canvas";
import type { ModeProps } from "./state";

type Kind = "pendulum" | "double-pendulum" | "cart-pole" | "arm";

interface SysCfg {
  kind: Kind;
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  p0: number;
  q1: number;
  q2: number;
  mc: number;
  mp: number;
  lp: number;
  pole0: number;
  robot: string;
  am: number[];
  a: number[];
}

interface Sys {
  kind: Kind;
  model: ChainModel;
  q0: number[];
  /** rest (lowest-energy) configuration */
  rest: number[];
  reach: number;
  labels: string[];
}

const ARM_LENGTHS = [0.5, 0.4, 0.3];

function buildSystem(c: SysCfg): Sys {
  switch (c.kind) {
    case "pendulum":
      return { kind: c.kind, model: singlePendulumModel({ m: c.m1, l: c.l1 }), q0: [c.p0 * RAD], rest: [0], reach: c.l1, labels: ["θ"] };
    case "cart-pole":
      return {
        kind: c.kind,
        model: cartPoleModel({ mc: c.mc, mp: c.mp, l: c.lp }),
        q0: [0, c.pole0 * RAD],
        rest: [0, Math.PI],
        reach: c.lp,
        labels: ["x", "θ"],
      };
    case "arm": {
      const two = c.robot === "2R";
      const model = two ? planar2RModel({ m1: c.am[0], m2: c.am[1], l1: ARM_LENGTHS[0], l2: ARM_LENGTHS[1] }) : planar3RModel({ masses: c.am, lengths: ARM_LENGTHS });
      const n = two ? 2 : 3;
      const reach = ARM_LENGTHS.slice(0, n).reduce((a, b) => a + b, 0);
      return { kind: c.kind, model, q0: c.a.slice(0, n).map((v) => v * RAD), rest: [-Math.PI / 2, 0, 0].slice(0, n), reach, labels: ["q1", "q2", "q3"].slice(0, n) };
    }
    default:
      return {
        kind: "double-pendulum",
        model: doublePendulumModel({ m1: c.m1, m2: c.m2, l1: c.l1, l2: c.l2 }),
        q0: [c.q1 * RAD, c.q2 * RAD],
        rest: [0, 0],
        reach: c.l1 + c.l2,
        labels: ["q1", "q2"],
      };
  }
}

function det(M: number[][]): number {
  if (M.length === 1) return M[0][0];
  if (M.length === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
  return (
    M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
  );
}

function boundsFor(sys: Sys, cartX: number): Bounds {
  const r = sys.reach;
  if (sys.kind === "cart-pole") {
    const cx = Math.round(cartX);
    return { x0: cx - 2, x1: cx + 2, y0: -r - 0.4, y1: r + 0.4 };
  }
  const m = r * 1.18;
  return { x0: -m, x1: m, y0: -m, y1: m };
}

export function ChainMode({ api, common, out }: ModeProps) {
  const { state: s, set, patch } = api;
  const t = useT("dynamics-lab");
  const kind = (["pendulum", "double-pendulum", "cart-pole", "arm"].includes(s.mode) ? s.mode : "double-pendulum") as Kind;
  const sysKey = JSON.stringify({
    kind,
    m1: s.m1,
    m2: s.m2,
    l1: s.l1,
    l2: s.l2,
    p0: s.p0,
    q1: s.q1,
    q2: s.q2,
    mc: s.mc,
    mp: s.mp,
    lp: s.lp,
    pole0: s.pole0,
    robot: s.robot,
    am: [s.am1, s.am2, s.am3],
    a: [s.a1, s.a2, s.a3],
  } satisfies SysCfg);
  const sys = useMemo(() => buildSystem(JSON.parse(sysKey) as SysCfg), [sysKey]);
  const method = s.integrator as Method;
  const sim = useMemo(() => new ChainSim(sys.model, sys.q0, method, { Urest: potentialEnergy(sys.model, sys.rest) }), [sys, method]);
  const [attached, setAttached] = useState(s.payload);
  const payloadKg = kind === "arm" && attached ? s.payloadMass : 0;

  const namesKey = JSON.stringify(["time (s)", ...(kind === "cart-pole" ? ["pole θ"] : sys.labels)]);
  const angleBuf = useMemo(() => new SeriesBuffer(JSON.parse(namesKey) as string[], 4000), [namesKey]);
  const [energyBuf] = useState(() => new SeriesBuffer(["time (s)", "kinetic T", "potential U", "total E"], 4000));
  const [driftBuf] = useState(() => new SeriesBuffer(["time (s)", "energy drift"], 4000));
  const [every] = useState(() => new Every(0.01));
  const [trail] = useState(() => new PointTrail(700));
  const [period] = useState(() => new PeriodMeter());
  const rtf = useRef({ wall: 0, sim: 0, value: 1 });
  const canvas = useRef<PlanarCanvasHandle>(null);

  // live (non-structural) parameters
  useEffect(() => {
    const model = payloadKg > 0 ? withPayload(sys.model, payloadKg) : sys.model;
    sim.setModel(model, potentialEnergy(model, sys.rest));
  }, [sim, sys, payloadKg]);
  useEffect(() => sim.setDamping(s.damping), [sim, s.damping]);
  useEffect(() => sim.setForce(0, kind === "cart-pole" ? s.cartForce : 0), [sim, kind, s.cartForce]);

  const draw = useCallback(() => {
    const k = chainKinematics(sim.model, sim.q);
    const cartX = kind === "cart-pole" ? k.p[1][0] : 0;
    canvas.current?.draw((p) => {
      const th = p.theme;
      const v = p.view;
      if (kind === "cart-pole") {
        p.line([[v.x0, 0], [v.x1, 0]], th.border, 2);
        for (let x = Math.ceil(v.x0); x <= v.x1; x++) p.text(x, 0, `${x} m`, th.mutedForeground, "center", 14);
      } else {
        p.dot(0, 0, 5, th.foreground);
        p.rect(-0.06 * sys.reach, -0.02 * sys.reach, 0.12 * sys.reach, 0.04 * sys.reach, th.mutedForeground, 0.5);
      }
      p.line(trail.points(), th.primary, 1.5, [3, 3]);
      const pts = kind === "cart-pole" ? [k.p[1], k.eePos] : [...k.p, k.eePos];
      if (kind === "cart-pole") p.rect(cartX - 0.2, -0.1, 0.4, 0.2, th.mutedForeground, 0.8, th.foreground);
      p.line(pts, th.foreground, kind === "arm" ? 7 : 3);
      for (const q of pts.slice(0, -1)) p.dot(q[0], q[1], 4, th.background, th.foreground);
      const masses = sim.model.links.map((l) => l.mass);
      if (kind === "arm") {
        k.com.forEach((c) => p.dot(c[0], c[1], 3, th.primary));
        if (payloadKg > 0) {
          const r = 0.03 + 0.03 * Math.cbrt(payloadKg);
          p.rect(k.eePos[0] - r / 2, k.eePos[1] - r / 2, r, r, th.warning, 0.9, th.foreground);
        }
      } else {
        k.com.forEach((c, i) => {
          if (kind === "cart-pole" && i === 0) return;
          p.disc(c[0], c[1], 0.05 * sys.reach * Math.cbrt(Math.max(masses[i], 0.05)), th.primary, th.foreground);
        });
      }
      p.arrow(v.x1 - 0.12 * (v.x1 - v.x0), v.y1 - 0.08 * (v.y1 - v.y0), 0, -0.12 * (v.y1 - v.y0), th.mutedForeground, 1.5);
      p.text(v.x1 - 0.1 * (v.x1 - v.x0), v.y1 - 0.14 * (v.y1 - v.y0), "g", th.mutedForeground);
      if (sim.diverged) p.text((v.x0 + v.x1) / 2, v.y1 - 0.06 * (v.y1 - v.y0), t("chain.divergedCanvas"), th.danger, "center");
    }, boundsFor(sys, cartX));
  }, [sim, sys, kind, trail, payloadKg, t]);

  const publish = useCallback(() => {
    const M = crba(sim.model, sim.q);
    const e = sim.energy();
    const drift = sim.driftPct();
    const o: Record<string, number> = { energy: e.E, kinetic_energy: e.T, potential_energy: e.U, energy_drift_pct: drift, energy_drift: drift, det_m: det(M), time: sim.t };
    M.forEach((row, i) => row.forEach((v, j) => j >= i && (o[`m${i + 1}${j + 1}`] = v)));
    sim.q.forEach((v, i) => (o[kind === "cart-pole" && i === 0 ? "cart_x" : `q${i + 1}_deg`] = kind === "cart-pole" && i === 0 ? v : v * DEG));
    if (kind === "pendulum") {
      o.period = period.period;
      o.period_small_angle = 2 * Math.PI * Math.sqrt(s.l1 / 9.81);
    }
    if (kind === "cart-pole") o.pole_angle_deg = sim.q[1] * DEG;
    if (kind === "arm") {
      o.payload_kg = payloadKg;
      o.real_time_factor = rtf.current.value;
    }
    out.emitAll(o);
  }, [sim, kind, out, period, payloadKg, s.l1]);

  const loop = useFixedStepLoop(
    (dt) => {
      sim.step(dt);
      period.update(sim.t, sim.qd[kind === "cart-pole" ? 1 : 0]);
      if (every.tick(sim.t)) {
        const e = sim.energy();
        energyBuf.push(sim.t, e.T, e.U, e.E);
        driftBuf.push(sim.t, sim.driftPct());
        if (kind === "cart-pole") angleBuf.push(sim.t, sim.q[1] * DEG);
        else angleBuf.push(sim.t, ...sim.q.map((v) => v * DEG));
        const k = chainKinematics(sim.model, sim.q);
        trail.push(k.eePos[0], k.eePos[1]);
      }
    },
    {
      dt: 0.001,
      timeScale: s.timeScale,
      onFrame: () => {
        const now = performance.now();
        const r = rtf.current;
        if (now - r.wall > 1000) {
          if (r.wall > 0) r.value = (sim.t - r.sim) / ((now - r.wall) / 1000);
          r.wall = now;
          r.sim = sim.t;
        }
        draw();
        publish();
      },
    },
  );
  const { resetTime } = loop;

  useEffect(() => {
    energyBuf.clear();
    driftBuf.clear();
    angleBuf.clear();
    every.reset();
    trail.clear();
    period.reset();
    resetTime();
    draw();
    publish();
  }, [sim, energyBuf, driftBuf, angleBuf, every, trail, period, resetTime, draw, publish]);

  const randomStart = () => {
    const r = mulberry32(s.seed);
    const a = () => Math.round((r() * 2 - 1) * 170);
    if (kind === "pendulum") set("p0", a());
    else if (kind === "double-pendulum") patch({ q1: a(), q2: a() });
    else if (kind === "cart-pole") set("pole0", Math.round((r() * 2 - 1) * 30));
    else patch({ a1: a(), a2: a(), a3: a() });
  };

  const methodOptions = METHODS.map((m) => ({ value: m, label: t(`methods.${m}`) }));
  const editable = s.editMassesAndLengths || common.variant === "playground";

  const controls = (
    <>
      <ControlGroup title={t("common.simulation")}>
        <Select label={t("common.integrator")} value={method} options={methodOptions} onChange={(v) => set("integrator", v)} />
        <Slider label={t("common.slowMotion")} value={s.timeScale} min={0.05} max={1} step={0.05} unit="×" onChange={(v) => set("timeScale", v)} />
        <Slider label={t("chain.damping")} value={s.damping} min={0} max={2} step={0.01} unit="N·m·s/rad" onChange={(v) => set("damping", v)} hint={s.damping > 0 ? t("chain.dampingHint") : undefined} />
        <LabButton onClick={randomStart} title={t("chain.randomStartTitle")}>
          {t("chain.randomStart", { seed: s.seed })}
        </LabButton>
      </ControlGroup>
      {kind === "pendulum" && (
        <ControlGroup title={t("chain.pendulum")}>
          {editable && <Slider label={t("chain.massM")} value={s.m1} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("m1", v)} />}
          {editable && <Slider label={t("chain.lengthL")} value={s.l1} min={0.2} max={2} step={0.05} unit="m" onChange={(v) => set("l1", v)} />}
          <Slider label={t("chain.initialAngle")} value={s.p0} min={-179} max={179} step={1} unit="deg" onChange={(v) => set("p0", v)} />
        </ControlGroup>
      )}
      {kind === "double-pendulum" && (
        <ControlGroup title={t("chain.doublePendulum")}>
          {editable && (
            <>
              <Slider label={t("common.massM1")} value={s.m1} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("m1", v)} />
              <Slider label={t("common.massM2")} value={s.m2} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("m2", v)} />
              <Slider label={t("chain.lengthL1")} value={s.l1} min={0.2} max={2} step={0.05} unit="m" onChange={(v) => set("l1", v)} />
              <Slider label={t("chain.lengthL2")} value={s.l2} min={0.2} max={2} step={0.05} unit="m" onChange={(v) => set("l2", v)} />
            </>
          )}
          <Slider label={t("common.initialQ1")} value={s.q1} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("q1", v)} />
          <Slider label={t("common.initialQ2")} value={s.q2} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("q2", v)} />
        </ControlGroup>
      )}
      {kind === "cart-pole" && (
        <ControlGroup title={t("chain.cartPole")}>
          {editable && (
            <>
              <Slider label={t("chain.cartMass")} value={s.mc} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("mc", v)} />
              <Slider label={t("chain.poleMass")} value={s.mp} min={0.05} max={3} step={0.05} unit="kg" onChange={(v) => set("mp", v)} />
              <Slider label={t("chain.poleLength")} value={s.lp} min={0.2} max={1.5} step={0.05} unit="m" onChange={(v) => set("lp", v)} />
            </>
          )}
          <Slider label={t("chain.poleAngle")} value={s.pole0} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("pole0", v)} />
          <Slider label={t("chain.cartForce")} value={s.cartForce} min={-20} max={20} step={0.5} unit="N" onChange={(v) => set("cartForce", v)} />
          <div className="flex gap-2">
            <LabButton onClick={() => sim.kick(0, -1)} title={t("chain.pushLeftTitle")}>
              {t("chain.pushLeft")}
            </LabButton>
            <LabButton onClick={() => sim.kick(0, 1)} title={t("chain.pushRightTitle")}>
              {t("chain.pushRight")}
            </LabButton>
          </div>
        </ControlGroup>
      )}
      {kind === "arm" && (
        <ControlGroup title={t("chain.arm")}>
          <Select label={t("chain.robot")} value={s.robot} options={[{ value: "3dof", label: t("chain.robot3dof") }, { value: "2R", label: t("chain.robot2R") }]} onChange={(v) => set("robot", v)} />
          {editable && (
            <>
              <Slider label={t("chain.link1Mass")} value={s.am1} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("am1", v)} />
              <Slider label={t("chain.link2Mass")} value={s.am2} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("am2", v)} />
              {s.robot !== "2R" && <Slider label={t("chain.link3Mass")} value={s.am3} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("am3", v)} />}
            </>
          )}
          <Slider label={t("common.initialQ1")} value={s.a1} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("a1", v)} />
          <Slider label={t("common.initialQ2")} value={s.a2} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("a2", v)} />
          {s.robot !== "2R" && <Slider label={t("common.initialQ3")} value={s.a3} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("a3", v)} />}
          <Slider label={t("chain.payloadMass")} value={s.payloadMass} min={0} max={3} step={0.1} unit="kg" onChange={(v) => set("payloadMass", v)} />
          <LabButton onClick={() => setAttached((a) => !a)} pressed={attached} title={t("chain.attachTitle")}>
            {attached ? t("chain.dropPayload") : t("chain.attachPayload")}
          </LabButton>
        </ControlGroup>
      )}
      <ControlGroup title={t("chain.display")}>
        <Toggle label={t("chain.showM")} checked={s.showMassMatrix} onChange={(v) => set("showMassMatrix", v)} />
        <Toggle label={t("chain.energyPlot")} checked={s.energyPlot} onChange={(v) => set("energyPlot", v)} />
      </ControlGroup>
    </>
  );

  const readouts = (
    <Live hz={8}>
      {() => {
        const e = sim.energy();
        const drift = sim.driftPct();
        const working = s.damping > 0 || (kind === "cart-pole" && s.cartForce !== 0);
        const items: ReadoutItem[] = [
          { label: t("common.time"), value: sim.t, unit: "s", precision: 2 },
          { label: t("chain.energy"), value: e.E, unit: "J" },
          { label: t("common.energyDrift"), value: drift, unit: "%", precision: 3, tone: working ? "default" : Math.abs(drift) > 1 ? "danger" : Math.abs(drift) > 0.1 ? "warning" : "success" },
          ...sim.q.map((v, i): ReadoutItem => (kind === "cart-pole" && i === 0 ? { label: t("chain.cartX"), value: v, unit: "m" } : { label: kind === "cart-pole" ? t("chain.poleTheta") : sys.labels[i], value: v * DEG, unit: "deg", precision: 1 })),
        ];
        if (kind === "pendulum") {
          items.push({ label: t("chain.periodMeasured"), value: Number.isFinite(period.period) ? period.period : "—", unit: "s" });
          items.push({ label: "2π√(l/g)", value: 2 * Math.PI * Math.sqrt(s.l1 / 9.81), unit: "s" });
        }
        if (kind === "arm") items.push({ label: t("chain.realTime"), value: rtf.current.value, unit: "×", precision: 2 });
        const M = crba(sim.model, sim.q);
        return (
          <div className="space-y-2">
            {sim.diverged && <Callout tone="danger">{t("chain.divergedCallout")}</Callout>}
            <Readouts items={items} />
            {s.showMassMatrix && (
              <div className="flex flex-wrap items-center gap-4">
                <MatrixView M={M} label="M(q)" precision={3} />
                <Tex>{`\\det M = ${fmt(det(M), 4)}`}</Tex>
              </div>
            )}
          </div>
        );
      }}
    </Live>
  );

  const math = (
    <Live hz={4}>
      {() => {
        const M = crba(sim.model, sim.q);
        const g = gravityTorques(sim.model, sim.q);
        const h = nonlinearEffects(sim.model, sim.q, sim.qd);
        const b = h.map((v, i) => v - g[i]);
        const e = sim.energy();
        return (
          <div className="space-y-3">
            <Tex display>{"M(q)\\,\\ddot q + b(q,\\dot q) + g(q) = \\tau"}</Tex>
            <div className="flex flex-wrap gap-6">
              <MatrixView M={M} label="M(q)" caption={t("chain.massMatrixCaption")} />
              <MatrixView M={b} label="b(q,\dot q)" caption={t("chain.coriolisCaption")} />
              <MatrixView M={g} label="g(q)" caption={t("chain.gravityCaption")} />
              <MatrixView M={sim.qd} label="\dot q" />
            </div>
            {kind === "double-pendulum" && (
              <Tex display>{`M_{11} = (m_1+m_2)l_1^2 + m_2 l_2^2 + 2 m_2 l_1 l_2 \\cos q_2 = ${fmt((s.m1 + s.m2) * s.l1 ** 2 + s.m2 * s.l2 ** 2 + 2 * s.m2 * s.l1 * s.l2 * Math.cos(sim.q[1]))}`}</Tex>
            )}
            <Tex display>{`T = \\tfrac12 \\dot q^\\top M \\dot q = ${fmt(e.T)}\\,\\mathrm{J},\\quad U = ${fmt(e.U)}\\,\\mathrm{J}\\ (\\text{${t("chain.aboveRest")}}),\\quad \\det M = ${fmt(det(M), 4)}`}</Tex>
            <p className="text-xs text-muted-foreground">
              {t("chain.mathNote", { method: t(`methods.${method}`) })}
              {method === "semi-implicit" && t("chain.mathNoteSemi")}
            </p>
          </div>
        );
      }}
    </Live>
  );

  return (
    <LabShell
      {...common}
      description={t(`chain.descriptions.${kind}`)}
      actions={<RunButtons loop={loop} />}
      controls={controls}
      viewport={<PlanarCanvas ref={canvas} bounds={boundsFor(sys, 0)} ariaLabel={t(`chain.aria.${kind}`)} />}
      readouts={readouts}
      plots={
        <>
          {s.energyPlot && <Plot buffer={energyBuf} title={t("chain.plots.energy")} csvLabel="Energy" labels={[t("common.timeAxis"), t("chain.plots.kinetic"), t("chain.plots.potential"), t("chain.plots.total")]} xLabel={t("common.timeAxis")} yLabel={t("chain.plots.energyY")} />}
          <Plot buffer={driftBuf} title={t("chain.plots.drift")} csvLabel="Energy drift" labels={[t("common.timeAxis"), t("common.energyDrift")]} xLabel={t("common.timeAxis")} yLabel={t("chain.plots.driftY")} height={140} />
          <Plot buffer={angleBuf} title={t("chain.plots.angles")} csvLabel="Joint angles" labels={angleBuf.names.map((n, i) => (i === 0 ? t("common.timeAxis") : n === "pole θ" ? t("chain.poleTheta") : n))} xLabel={t("common.timeAxis")} yLabel={t("chain.plots.anglesY")} height={160} />
        </>
      }
      math={math}
    />
  );
}
