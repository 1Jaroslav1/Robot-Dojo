"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TROT_GAIT } from "@robot-dojo/rd-core";
import { useT } from "@/shared/i18n";
import { Callout, ControlGroup, LabButton, LabShell, MatrixView, Plot, RAD, Readouts, SeriesBuffer, Slider, Tex, useFixedStepLoop } from "@/shared/lab";
import { mulberry32 } from "@/shared/lib/rng";
import { Every, Live, RunButtons } from "../dynamics-lab/common/live";
import { PlanarCanvas, type PlanarCanvasHandle } from "../dynamics-lab/common/planar-canvas";
import { drawGround, drawRobot } from "./draw";
import { LEG_NAMES, TrotRunner, makeModel } from "./legged-sim";
import type { ModeProps } from "./state";

const FORCE_SCALE = 0.002;

export function TrotMode({ api, common, out }: ModeProps) {
  const { state: s, set } = api;
  const model = useMemo(() => makeModel("planar-quadruped"), []);
  const slope = s.trotSlope * RAD;
  const runner = useMemo(() => new TrotRunner(model, { vDes: 0.3, slope, mu: s.trotMu }), [model, slope, s.trotMu]);
  const [vBuf] = useState(() => new SeriesBuffer(["time (s)", "forward velocity (1 s average)", "command"], 4000));
  const [hBuf] = useState(() => new SeriesBuffer(["time (s)", "base height above ground"], 4000));
  const [every] = useState(() => new Every(0.02));
  const canvas = useRef<PlanarCanvasHandle>(null);
  const gait = useRef<PlanarCanvasHandle>(null);
  const pushes = useRef(0);
  const t = useT("legged-lab");
  const legName = useCallback((i: number) => t(`legs.${LEG_NAMES[i]}`), [t]);

  useEffect(() => runner.setSpeed(s.speed), [runner, s.speed]);

  const draw = useCallback(() => {
    const q = runner.sim.q;
    const gz = q[0] * Math.tan(slope);
    canvas.current?.draw(
      (p) => {
        const th = p.theme;
        drawGround(p, slope);
        drawRobot(p, model, q);
        const feet = runner.sim.feet();
        runner.sim.footForces.forEach((f, i) => {
          if (i % 2 === 1 || (f[0] === 0 && f[1] === 0)) return;
          p.arrow(feet[i][0], feet[i][1], f[0] * FORCE_SCALE, f[1] * FORCE_SCALE, th.warning, 2);
        });
        if (!runner.stable()) p.text(q[0], gz + 0.65, t("trot.fell"), th.danger, "center");
      },
      { x0: q[0] - 0.9, x1: q[0] + 0.9, y0: gz - 0.2, y1: gz + 0.75 },
    );
    const now = runner.sim.t;
    gait.current?.draw(
      (p) => {
        const th = p.theme;
        const rows = [0, 2, 1, 3];
        rows.forEach((leg, r) => {
          const y = 3.2 - r;
          p.text(now - 3 + 0.03, y + 0.35, legName(leg), th.mutedForeground);
          for (const h of runner.history) if (h.stance[leg] && h.t > now - 3) p.rect(h.t, y, 0.0105, 0.7, leg % 2 === 0 ? th.primary : th.success, 0.85);
        });
      },
      { x0: now - 3, x1: now, y0: -0.1, y1: 4.1 },
    );
  }, [runner, model, slope, t, legName]);

  const publish = useCallback(() => {
    const q = runner.sim.q;
    out.emitAll({
      forward_velocity: runner.vAvg,
      forward_velocity_inst: runner.sim.u[0],
      speed_cmd: runner.vDes,
      stable: runner.stable() ? 1 : 0,
      base_height: q[1] - q[0] * Math.tan(slope),
      distance: q[0],
      slope_deg: s.trotSlope,
      time: runner.sim.t,
    });
  }, [runner, out, slope, s.trotSlope]);

  const loop = useFixedStepLoop(
    (dt) => {
      if (!runner.stable()) return;
      runner.step(dt);
      const t = runner.sim.t;
      if (every.tick(t)) {
        vBuf.push(t, runner.vAvg, runner.vDes);
        hBuf.push(t, runner.sim.q[1] - runner.sim.q[0] * Math.tan(slope));
      }
    },
    {
      dt: 0.001,
      maxSubsteps: 60,
      onFrame: () => {
        draw();
        publish();
      },
    },
  );
  const { resetTime } = loop;

  useEffect(() => {
    vBuf.clear();
    hBuf.clear();
    every.reset();
    resetTime();
    draw();
    publish();
  }, [runner, vBuf, hBuf, every, resetTime, draw, publish]);

  const push = (dir: number) => {
    const r = mulberry32(s.seed + pushes.current++);
    runner.push(dir * (0.3 + 0.4 * r()));
  };
  const showPush = s.push || common.variant === "playground";

  return (
    <LabShell
      {...common}
      description={t("trot.description", { fl: legName(0), fr: legName(1), hl: legName(2), hr: legName(3) })}
      actions={
        <>
          <RunButtons loop={loop} />
          {showPush && (
            <>
              <LabButton onClick={() => push(-1)} title={t("trot.pushBackTitle")}>
                {t("trot.pushBack")}
              </LabButton>
              <LabButton onClick={() => push(1)} title={t("trot.pushFwdTitle")}>
                {t("trot.pushFwd")}
              </LabButton>
            </>
          )}
        </>
      }
      controls={
        <>
          <ControlGroup title={t("trot.gait")}>
            <Slider label={t("trot.speedCmd")} value={s.speed} min={-0.4} max={0.6} step={0.05} unit="m/s" onChange={(v) => set("speed", v)} />
          </ControlGroup>
          <ControlGroup title={t("common.ground")}>
            <Slider label={t("trot.slope")} value={s.trotSlope} min={-10} max={10} step={1} unit="deg" onChange={(v) => set("trotSlope", v)} hint={t("trot.slopeHint")} />
            <Slider label={t("trot.friction")} value={s.trotMu} min={0.2} max={1.5} step={0.05} unit="–" onChange={(v) => set("trotMu", v)} />
          </ControlGroup>
        </>
      }
      viewport={
        <div className="space-y-2">
          <PlanarCanvas ref={canvas} bounds={{ x0: -0.9, x1: 0.9, y0: -0.2, y1: 0.75 }} ariaLabel={t("trot.canvasAria")} />
          <PlanarCanvas ref={gait} bounds={{ x0: -3, x1: 0, y0: -0.1, y1: 4.1 }} height={96} ariaLabel={t("trot.gaitAria", { legs: [0, 2, 1, 3].map(legName).join(", ") })} />
        </div>
      }
      readouts={
        <Live hz={8}>
          {() => (
            <div className="space-y-2">
              {!runner.stable() && <Callout tone="danger">{t("trot.fellCallout")}</Callout>}
              <Readouts
                items={[
                  { label: t("common.time"), value: runner.sim.t, unit: "s", precision: 1 },
                  { label: t("trot.velocity"), value: runner.vAvg, unit: "m/s", precision: 2 },
                  { label: t("trot.command"), value: runner.vDes, unit: "m/s", precision: 2 },
                  { label: t("trot.distance"), value: runner.sim.q[0], unit: "m", precision: 2 },
                  { label: t("common.baseHeight"), value: runner.sim.q[1] - runner.sim.q[0] * Math.tan(slope), unit: "m" },
                  { label: t("trot.stanceLegs"), value: runner.ctrl.schedule.map((x, i) => (x.stance ? legName(i) : "")).filter(Boolean).join(" ") || "—" },
                ]}
              />
            </div>
          )}
        </Live>
      }
      plots={
        <>
          <Plot buffer={vBuf} title={t("trot.velocityPlot")} csvLabel="Forward velocity" labels={[t("common.timeAxis"), t("trot.series.velocity"), t("trot.series.command")]} xLabel={t("common.timeAxis")} yLabel={t("trot.velocityAxis")} dashed={[1]} />
          <Plot buffer={hBuf} title={t("common.baseHeightPlot")} csvLabel="Base height" labels={[t("common.timeAxis"), t("trot.series.height")]} xLabel={t("common.timeAxis")} yLabel={t("common.heightAxis")} height={140} />
        </>
      }
      math={
        <Live hz={3}>
          {() => (
            <div className="space-y-3">
              <Tex display>{`\\text{${t("trot.texTrot")} } ${TROT_GAIT.period}\\,\\mathrm{s},\\; \\text{${t("trot.texDuty")} } ${TROT_GAIT.duty},\\quad x_{foot} = x_{hip} + \\tfrac{v\\,T_{st}}{2} + k_v (v - v_d)`}</Tex>
              <Tex display>{`\\text{${t("trot.texStance")} } \\min_\\lambda \\|A\\lambda - w_d\\|^2 + \\epsilon\\|\\lambda\\|^2,\\; |\\lambda_t| \\le \\mu \\lambda_n;\\quad \\tau_{leg} = g_{leg}(q) - J_{leg}^\\top \\lambda_{leg}`}</Tex>
              <MatrixView M={runner.sim.footForces} label="\lambda_i^\top" suffix="\;\mathrm{N}" precision={1} caption={t("trot.forcesCaption", { legs: [0, 1, 2, 3].map(legName).join(", ") })} />
              <MatrixView M={runner.tau} label="\tau" suffix="\;\mathrm{N\,m}" precision={2} caption={t("trot.tauCaption")} />
            </div>
          )}
        </Live>
      }
    />
  );
}
