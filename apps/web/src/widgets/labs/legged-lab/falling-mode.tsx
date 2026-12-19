"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { leggedContactJacobian, leggedDynamics } from "@robot-dojo/rd-core";
import { useT } from "@/shared/i18n";
import { Callout, ControlGroup, DEG, LabButton, LabShell, MatrixView, Plot, RAD, Readouts, Select, SeriesBuffer, Slider, Tex, Toggle, useFixedStepLoop } from "@/shared/lab";
import { mulberry32 } from "@/shared/lib/rng";
import { Every, Live, RunButtons } from "../dynamics-lab/common/live";
import { PlanarCanvas, type PlanarCanvasHandle } from "../dynamics-lab/common/planar-canvas";
import { drawGround, drawRobot } from "./draw";
import { FallingSim, makeModel, standHeight } from "./legged-sim";
import type { ModeProps } from "./state";

const FORCE_SCALE = 0.002;

export function FallingMode({ api, common, out }: ModeProps) {
  const { state: s, set, patch } = api;
  const model = useMemo(() => makeModel(s.robot), [s.robot]);
  const sim = useMemo(() => new FallingSim(model, { dropHeight: s.dropHeight, pitch: s.dropPitch * RAD }), [model, s.dropHeight, s.dropPitch]);
  const [hBuf] = useState(() => new SeriesBuffer(["time (s)", "base height"], 4000));
  const [fBuf] = useState(() => new SeriesBuffer(["time (s)", "ground force (20 ms filter)", "weight m g"], 4000));
  const [every] = useState(() => new Every(0.005));
  const canvas = useRef<PlanarCanvasHandle>(null);
  const quad = model.legs.length === 4;
  const t = useT("legged-lab");

  useEffect(() => sim.setGains(s.kpJ, s.kdJ, s.limp), [sim, s.kpJ, s.kdJ, s.limp]);

  const draw = useCallback(() => {
    canvas.current?.draw((p) => {
      const th = p.theme;
      drawGround(p, 0);
      drawRobot(p, model, sim.sim.q);
      const feet = sim.sim.feet();
      sim.sim.footForces.forEach((f, i) => {
        if (f[0] === 0 && f[1] === 0) return;
        p.arrow(feet[i][0], feet[i][1], f[0] * FORCE_SCALE, f[1] * FORCE_SCALE, th.warning, 2);
      });
      if (sim.fallen) p.text((p.view.x0 + p.view.x1) / 2, p.view.y1 - 0.06, t("falling.fellCanvas"), th.danger, "center");
    });
  }, [sim, model, t]);

  const publish = useCallback(() => {
    out.emitAll({
      base_height: sim.sim.q[1],
      base_pitch_deg: sim.sim.q[2] * DEG,
      ground_force: sim.forceFiltered,
      impact_force_max: sim.peakForce,
      weight: sim.weight,
      contacts: sim.contacts(),
      stable: sim.upright() && !sim.fallen ? 1 : 0,
      fallen: sim.fallen ? 1 : 0,
      time: sim.sim.t,
    });
  }, [sim, out]);

  const loop = useFixedStepLoop(
    (dt) => {
      sim.step(dt);
      if (every.tick(sim.sim.t)) {
        hBuf.push(sim.sim.t, sim.sim.q[1]);
        fBuf.push(sim.sim.t, sim.forceFiltered, sim.weight);
      }
    },
    {
      dt: 0.001,
      timeScale: 0.5,
      onFrame: () => {
        draw();
        publish();
      },
    },
  );
  const { resetTime } = loop;

  useEffect(() => {
    hBuf.clear();
    fBuf.clear();
    every.reset();
    resetTime();
    draw();
    publish();
  }, [sim, hBuf, fBuf, every, resetTime, draw, publish]);

  const randomDrop = () => {
    const r = mulberry32(s.seed);
    patch({ dropHeight: Math.round((0.05 + 0.4 * r()) * 100) / 100, dropPitch: Math.round((r() * 2 - 1) * 20) });
  };

  return (
    <LabShell
      {...common}
      description={`${t("falling.description")}${quad ? "" : t("falling.bipedNote")}${t("falling.halfSpeed")}`}
      actions={
        <>
          <RunButtons loop={loop} />
          <LabButton onClick={randomDrop} title={t("falling.randomDropTitle")}>
            {t("falling.randomDrop")}
          </LabButton>
        </>
      }
      controls={
        <>
          <ControlGroup title={t("falling.drop")}>
            <Select label={t("common.robot")} value={s.robot} options={[{ value: "planar-quadruped", label: t("robots.quadrupedDof") }, { value: "planar-biped", label: t("robots.bipedDof") }]} onChange={(v) => set("robot", v)} />
            <Slider label={t("falling.dropHeight")} value={s.dropHeight} min={0} max={0.8} step={0.01} unit="m" onChange={(v) => set("dropHeight", v)} />
            <Slider label={t("falling.initialPitch")} value={s.dropPitch} min={-45} max={45} step={1} unit="deg" onChange={(v) => set("dropPitch", v)} />
          </ControlGroup>
          <ControlGroup title={t("falling.jointPd")}>
            <Slider label="Kp" value={s.kpJ} min={0} max={300} step={1} unit="N·m/rad" onChange={(v) => set("kpJ", v)} />
            <Slider label="Kd" value={s.kdJ} min={0} max={10} step={0.1} unit="N·m·s/rad" onChange={(v) => set("kdJ", v)} />
            <Toggle label={t("falling.limp")} checked={s.limp} onChange={(v) => set("limp", v)} />
          </ControlGroup>
        </>
      }
      viewport={<PlanarCanvas ref={canvas} bounds={{ x0: -0.8, x1: 0.8, y0: -0.1, y1: standHeight(model) + 0.9 }} ariaLabel={t("falling.canvasAria")} />}
      readouts={
        <Live hz={8}>
          {() => (
            <div className="space-y-2">
              {sim.fallen && <Callout tone="danger">{t("falling.fellCallout")}</Callout>}
              <Readouts
                items={[
                  { label: t("common.time"), value: sim.sim.t, unit: "s", precision: 2 },
                  { label: t("common.baseHeight"), value: sim.sim.q[1], unit: "m" },
                  { label: t("common.basePitch"), value: sim.sim.q[2] * DEG, unit: "deg", precision: 1 },
                  { label: t("falling.feetInContact"), value: String(sim.contacts()) },
                  { label: t("falling.groundForce"), value: sim.forceFiltered, unit: "N", precision: 1 },
                  { label: t("falling.peakForce"), value: sim.peakForce, unit: "N", precision: 0 },
                  { label: t("falling.weight"), value: sim.weight, unit: "N", precision: 1 },
                ]}
              />
            </div>
          )}
        </Live>
      }
      plots={
        <>
          <Plot buffer={hBuf} title={t("common.baseHeightPlot")} csvLabel="Base height" labels={[t("common.timeAxis"), t("falling.series.baseHeight")]} xLabel={t("common.timeAxis")} yLabel={t("common.heightAxis")} height={150} />
          <Plot buffer={fBuf} title={t("falling.forcePlot")} csvLabel="Vertical ground force" labels={[t("common.timeAxis"), t("falling.series.groundForce"), t("falling.series.weight")]} xLabel={t("common.timeAxis")} yLabel={t("falling.forceAxis")} dashed={[1]} height={170} />
        </>
      }
      math={
        <Live hz={2}>
          {() => {
            const q = sim.sim.q;
            const { M } = leggedDynamics(model, q, sim.sim.u);
            const contact = model.legs.map((_, i) => i).filter((i) => sim.sim.inContact(i));
            return (
              <div className="space-y-3">
                <Tex display>{"M(q)\\,\\dot u + b(q,u) + g(q) = S^\\top \\tau + J_c^\\top \\lambda,\\qquad S = [\\,0_{n_j\\times 3}\\;\\; I_{n_j}\\,]"}</Tex>
                <MatrixView M={quad ? M.slice(0, 5).map((r) => r.slice(0, 5)) : M} label={quad ? "M_{[1:5,1:5]}" : "M(q)"} precision={2} caption={quad ? t("falling.mQuadCaption", { leg: t("legs.FL") }) : t("falling.mBipedCaption")} />
                {contact.length > 0 && <MatrixView M={leggedContactJacobian(model, q, contact)} label="J_c" precision={2} caption={t("falling.contactCaption", { count: contact.length })} />}
                <MatrixView M={sim.sim.footForces} label="\lambda_i^\top" suffix="\;\mathrm{N}" precision={1} caption={t("common.groundForcePerFoot")} />
              </div>
            );
          }}
        </Live>
      }
    />
  );
}
