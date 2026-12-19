"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chainKinematics, doublePendulumModel, potentialEnergy, singlePendulumModel } from "@robot-dojo/rd-core";
import { useT } from "@/shared/i18n";
import { Callout, ControlGroup, DEG, LabShell, Plot, RAD, SERIES_COLORS, Select, SeriesBuffer, Slider, Tex, Toggle, useFixedStepLoop, useFmt } from "@/shared/lab";
import { ChainSim, METHOD_SHORT, METHODS, type Method } from "./chain-sim";
import { Every, Live, RunButtons } from "./common/live";
import { PlanarCanvas, type PlanarCanvasHandle } from "./common/planar-canvas";
import { comparedMethods, type ModeProps } from "./state";

interface Cfg {
  system: string;
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  q1: number;
  q2: number;
  dt: number;
  methods: Method[];
}

const keyOf = (m: Method) => m.replace(/-/g, "_");

function build(c: Cfg) {
  const pend = c.system === "pendulum";
  const model = pend ? singlePendulumModel({ m: c.m1, l: c.l1 }) : doublePendulumModel({ m1: c.m1, m2: c.m2, l1: c.l1, l2: c.l2 });
  const q0 = pend ? [c.q1 * RAD] : [c.q1 * RAD, c.q2 * RAD];
  const Urest = potentialEnergy(model, pend ? [0] : [0, 0]);
  const reach = pend ? c.l1 : c.l1 + c.l2;
  return { reach, sims: c.methods.map((m) => new ChainSim(model, q0, m, { Urest })), methods: c.methods };
}

export function IntegratorsMode({ api, common, out }: ModeProps) {
  const { state: s, set, patch } = api;
  const t = useT("dynamics-lab");
  const f = useFmt();
  const methodsKey = comparedMethods(s.integrators).join(",");
  const methods = methodsKey.split(",") as Method[];
  const cfgKey = `${JSON.stringify({ system: s.system, m1: s.m1, m2: s.m2, l1: s.l1, l2: s.l2, q1: s.q1, q2: s.q2, dt: s.dt })}|${methodsKey}`;
  const run = useMemo(() => {
    const [json, ms] = cfgKey.split("|");
    return build({ ...(JSON.parse(json) as Omit<Cfg, "methods">), methods: ms.split(",") as Method[] });
  }, [cfgKey]);
  const namesKey = JSON.stringify(run.methods.map((m) => METHOD_SHORT[m]));
  const bufs = useMemo(() => {
    const names = JSON.parse(namesKey) as string[];
    return {
      drift: new SeriesBuffer(["time (s)", ...names], 4000),
      q1: new SeriesBuffer(["time (s)", ...names], 4000),
    };
  }, [namesKey]);
  const [every] = useState(() => new Every(0.02));
  const canvas = useRef<PlanarCanvasHandle>(null);
  const dt = s.dt / 1000;

  const draw = useCallback(() => {
    const W = 2.5 * run.reach;
    const n = run.sims.length;
    canvas.current?.draw(
      (p) => {
        const th = p.theme;
        run.sims.forEach((sim, i) => {
          const ox = (i - (n - 1) / 2) * W;
          const color = SERIES_COLORS[i % SERIES_COLORS.length];
          p.text(ox, 1.18 * run.reach, t(`methodsShort.${run.methods[i]}`), color, "center");
          if (i > 0) p.line([[ox - W / 2, -1.2 * run.reach], [ox - W / 2, 1.2 * run.reach]], th.border, 1);
          p.dot(ox, 0, 4, th.foreground);
          if (sim.diverged) {
            p.text(ox, 0, t("common.diverged"), th.danger, "center", 16);
            return;
          }
          const k = chainKinematics(sim.model, sim.q);
          const pts = [...k.p, k.eePos].map((v) => [v[0] + ox, v[1]]);
          p.line(pts, color, 3);
          for (const c of k.com) p.disc(c[0] + ox, c[1], 0.06 * run.reach, color, th.foreground);
        });
      },
      { x0: -(n / 2) * 2.5 * run.reach, x1: (n / 2) * 2.5 * run.reach, y0: -1.25 * run.reach, y1: 1.3 * run.reach },
    );
  }, [run, t]);

  const publish = useCallback(() => {
    const o: Record<string, number> = { dt_ms: dt * 1000, time: run.sims[0]?.t ?? 0 };
    let worst = 0;
    run.sims.forEach((sim, i) => {
      const d = sim.diverged ? Infinity : sim.driftPct();
      if (Number.isFinite(d)) o[`energy_drift_pct_${keyOf(run.methods[i])}`] = d;
      worst = Math.max(worst, Math.abs(d));
      o[`diverged_${keyOf(run.methods[i])}`] = sim.diverged ? 1 : 0;
    });
    if (Number.isFinite(worst)) o.energy_drift_pct_max = worst;
    out.emitAll(o);
  }, [run, out, dt]);

  const loop = useFixedStepLoop(
    (h) => {
      for (const sim of run.sims) sim.step(h);
      const t = run.sims[0].t;
      if (every.tick(t)) {
        bufs.drift.push(t, ...run.sims.map((x) => (x.diverged ? NaN : x.driftPct())));
        bufs.q1.push(t, ...run.sims.map((x) => (x.diverged ? NaN : x.q[0] * DEG)));
      }
    },
    {
      dt,
      maxSubsteps: 400,
      onFrame: () => {
        draw();
        publish();
      },
    },
  );
  const { resetTime } = loop;

  useEffect(() => {
    bufs.drift.clear();
    bufs.q1.clear();
    every.reset();
    resetTime();
    draw();
    publish();
  }, [run, bufs, every, resetTime, draw, publish]);

  const toggleMethod = (m: Method, on: boolean) => {
    const cur = comparedMethods(s.integrators);
    const next = on ? METHODS.filter((x) => x === m || cur.includes(x)) : cur.filter((x) => x !== m);
    patch({ integrators: next.length ? next : [m] });
  };

  const controls = (
    <>
      <ControlGroup title={t("integrators.stepSize")}>
        {(s.dtSlider || common.variant === "playground") && (
          <Slider label={t("integrators.dt")} value={s.dt} min={0.5} max={50} step={0.1} unit="ms" onChange={(v) => set("dt", v)} hint={t("integrators.dtHint")} />
        )}
      </ControlGroup>
      <ControlGroup title={t("integrators.integrators")}>
        {METHODS.map((m) => (
          <Toggle key={m} label={t(`methods.${m}`)} checked={methods.includes(m)} onChange={(v) => toggleMethod(m, v)} hint={t(`integrators.evals.${m}`)} />
        ))}
      </ControlGroup>
      <ControlGroup title={t("integrators.system")}>
        <Select label={t("integrators.system")} value={s.system === "pendulum" ? "pendulum" : "double-pendulum"} options={[{ value: "double-pendulum", label: t("integrators.doublePendulum") }, { value: "pendulum", label: t("integrators.pendulum") }]} onChange={(v) => set("system", v)} />
        <Slider label={t("common.initialQ1")} value={s.q1} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("q1", v)} />
        {s.system !== "pendulum" && <Slider label={t("common.initialQ2")} value={s.q2} min={-180} max={180} step={1} unit="deg" onChange={(v) => set("q2", v)} />}
        <Slider label={t("common.massM1")} value={s.m1} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("m1", v)} />
        {s.system !== "pendulum" && <Slider label={t("common.massM2")} value={s.m2} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("m2", v)} />}
      </ControlGroup>
    </>
  );

  const readouts = (
    <Live hz={6}>
      {() => (
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <caption className="sr-only">{t("integrators.tableCaption")}</caption>
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th scope="col" className="py-1 pr-3 font-medium">{t("integrators.method")}</th>
                <th scope="col" className="py-1 pr-3 font-medium">E (J)</th>
                <th scope="col" className="py-1 pr-3 font-medium">{t("integrators.drift")}</th>
                <th scope="col" className="py-1 font-medium">q1 (deg)</th>
              </tr>
            </thead>
            <tbody>
              {run.sims.map((sim, i) => {
                const d = sim.driftPct();
                return (
                  <tr key={run.methods[i]} className="border-t border-border/60">
                    <th scope="row" className="py-1 pr-3 text-left font-medium" style={{ color: SERIES_COLORS[i % SERIES_COLORS.length] }}>
                      {t(`methods.${run.methods[i]}`)}
                    </th>
                    <td className="py-1 pr-3">{sim.diverged ? "—" : f(sim.energy().E, 4)}</td>
                    <td className={`py-1 pr-3 ${sim.diverged || Math.abs(d) > 1 ? "text-danger" : Math.abs(d) > 0.1 ? "text-warning" : "text-success"}`}>{sim.diverged ? t("common.diverged") : f(d, 4)}</td>
                    <td className="py-1">{sim.diverged ? "—" : f(sim.q[0] * DEG, 1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-1 text-xs text-muted-foreground">{t("integrators.footer", { t: f(run.sims[0]?.t ?? 0, 2), dt: f(s.dt, 1) })}</p>
        </div>
      )}
    </Live>
  );

  const seriesLabels = [t("common.timeAxis"), ...run.methods.map((m) => t(`methodsShort.${m}`))];

  const math = (
    <div className="space-y-2">
      <Tex display>{"x = (q, \\dot q),\\quad \\dot x = f(x) = \\big(\\dot q,\\; M(q)^{-1}(\\tau - b - g)\\big)"}</Tex>
      <Tex display>{`\\text{${t("integrators.tex.euler")}} x_{k+1} = x_k + h f(x_k)`}</Tex>
      <Tex display>{`\\text{${t("integrators.tex.semi")}} \\dot q_{k+1} = \\dot q_k + h\\,\\ddot q(q_k,\\dot q_k),\\; q_{k+1} = q_k + h\\,\\dot q_{k+1}`}</Tex>
      <Tex display>{`\\text{${t("integrators.tex.rk4")}} x_{k+1} = x_k + \\tfrac h6 (k_1 + 2k_2 + 2k_3 + k_4)`}</Tex>
      <Tex display>{`\\text{${t("integrators.tex.symplectic")}} p_{k+1} = p_k + h\\,\\tfrac{\\partial L}{\\partial q}(q_k, M^{-1}p_{k+1}),\\; q_{k+1} = q_k + h\\,M(q_k)^{-1}p_{k+1},\\; p = M(q)\\dot q`}</Tex>
      <Callout tone="info">
        {t("integrators.honestBefore")}
        <em>{t("integrators.honestNot")}</em>
        {t("integrators.honestAfter")}
      </Callout>
    </div>
  );

  return (
    <LabShell
      {...common}
      description={t("integrators.description")}
      actions={<RunButtons loop={loop} />}
      controls={controls}
      viewport={<PlanarCanvas ref={canvas} bounds={{ x0: -5, x1: 5, y0: -2.5, y1: 2.6 }} height={300} ariaLabel={t("integrators.aria")} />}
      readouts={readouts}
      plots={
        <>
          <Plot buffer={bufs.drift} title={t("integrators.plotDrift")} csvLabel="Energy drift per integrator" labels={seriesLabels} xLabel={t("common.timeAxis")} yLabel={t("integrators.plotDriftY")} />
          <Plot buffer={bufs.q1} title={t("integrators.plotQ1")} csvLabel="Joint angle q1 per integrator" labels={seriesLabels} xLabel={t("common.timeAxis")} yLabel="q1 (deg)" height={160} />
        </>
      }
      math={math}
    />
  );
}
