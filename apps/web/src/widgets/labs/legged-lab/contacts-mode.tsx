"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { leggedDof, leggedKinematics } from "@robot-dojo/rd-core";
import { useT } from "@/shared/i18n";
import { ControlGroup, DEG, LabShell, MatrixView, Plot, RAD, Readouts, Select, SeriesBuffer, Slider, Tex, Toggle, useFixedStepLoop } from "@/shared/lab";
import { Every, Live, RunButtons } from "../dynamics-lab/common/live";
import { PlanarCanvas, type PlanarCanvasHandle } from "../dynamics-lab/common/planar-canvas";
import { drawGround, drawRobot } from "./draw";
import { ContactsSim, LEG_NAMES, makeModel } from "./legged-sim";
import type { ModeProps } from "./state";

export function ContactsMode({ api, common, out }: ModeProps) {
  const { state: s, set } = api;
  const model = useMemo(() => makeModel(s.robot), [s.robot]);
  const quad = model.legs.length === 4;
  const flags = quad ? [s.fl, s.fr, s.hl, s.hr] : [s.fl, s.fr];
  const legsKey = flags.map((f, i) => (f ? String(i) : "")).filter(Boolean).join(",");
  const legs = useMemo(() => (legsKey ? legsKey.split(",").map(Number) : []), [legsKey]);
  const sim = useMemo(() => new ContactsSim(model, model.legs.map((_, i) => i)), [model]);
  const [buf] = useState(() => new SeriesBuffer(["time (s)", "foot drift"], 4000));
  const [baseBuf] = useState(() => new SeriesBuffer(["time (s)", "base x", "base z"], 4000));
  const [every] = useState(() => new Every(0.01));
  const canvas = useRef<PlanarCanvasHandle>(null);
  const t = useT("legged-lab");

  useEffect(() => {
    buf.clear();
    baseBuf.clear();
    every.reset();
  }, [sim, buf, baseBuf, every]);
  useEffect(() => sim.setLegs(legs), [sim, legs]);
  useEffect(() => sim.setTarget(s.cdx, s.cdz, s.cpitch * RAD, s.sway), [sim, s.cdx, s.cdz, s.cpitch, s.sway]);

  const draw = useCallback(() => {
    canvas.current?.draw((p) => {
      const th = p.theme;
      drawGround(p, 0);
      sim.feet0.forEach((f, i) => {
        if (!sim.legs.includes(i)) return;
        p.dot(f[0], f[1], 9, undefined, th.success);
      });
      drawRobot(p, sim.model, sim.q, { com: false });
      const k = leggedKinematics(sim.model, sim.q);
      k.feet.forEach((f, i) => {
        if (!sim.legs.includes(i)) p.text(f[0], f[1] - 0.04, t("contacts.free", { leg: LEG_NAMES[i] ? t(`legs.${LEG_NAMES[i]}`) : i }), th.mutedForeground, "center");
      });
      const v = sim.baseVelocity();
      p.arrow(sim.q[0], sim.q[1], v[0] * 0.5, v[1] * 0.5, th.primary, 2);
    });
  }, [sim, t]);

  const publish = useCallback(() => {
    const J = sim.contactJacobian();
    out.emitAll({
      nullspace_dim: sim.nullity(),
      contact_rank: leggedDof(sim.model) - sim.nullity(),
      contact_constraints: J.length,
      foot_drift_mm: sim.footDrift() * 1000,
      base_x: sim.q[0],
      base_z: sim.q[1],
      base_pitch_deg: sim.q[2] * DEG,
    });
  }, [sim, out]);

  const loop = useFixedStepLoop(
    (dt) => {
      sim.step(dt);
      if (every.tick(sim.t)) {
        buf.push(sim.t, sim.footDrift() * 1000);
        baseBuf.push(sim.t, sim.q[0], sim.q[1]);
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
  }, [draw, publish, legs]);

  const legToggle = (i: number, key: "fl" | "fr" | "hl" | "hr", label: string) => <Toggle key={key} label={label} checked={flags[i]} onChange={(v) => set(key, v)} />;

  return (
    <LabShell
      {...common}
      description={t("contacts.description")}
      actions={<RunButtons loop={loop} />}
      controls={
        <>
          <ControlGroup title={t("common.robot")}>
            <Select label={t("common.robot")} value={s.robot} options={[{ value: "planar-quadruped", label: t("robots.planar-quadruped") }, { value: "planar-biped", label: t("robots.planar-biped") }]} onChange={(v) => set("robot", v)} />
          </ControlGroup>
          <ControlGroup title={t("contacts.baseTarget")}>
            <Slider label={t("contacts.baseX")} value={s.cdx} min={-0.15} max={0.15} step={0.005} unit="m" onChange={(v) => set("cdx", v)} />
            <Slider label={t("contacts.baseHeight")} value={s.cdz} min={-0.12} max={0.08} step={0.005} unit="m" onChange={(v) => set("cdz", v)} />
            <Slider label={t("contacts.basePitch")} value={s.cpitch} min={-25} max={25} step={1} unit="deg" onChange={(v) => set("cpitch", v)} />
            <Toggle label={t("contacts.sway")} checked={s.sway} onChange={(v) => set("sway", v)} />
          </ControlGroup>
          <ControlGroup title={t("contacts.feetInContact")}>
            {quad ? [legToggle(0, "fl", t("legs.FL")), legToggle(1, "fr", t("legs.FR")), legToggle(2, "hl", t("legs.HL")), legToggle(3, "hr", t("legs.HR"))] : [legToggle(0, "fl", t("legs.left")), legToggle(1, "fr", t("legs.right"))]}
          </ControlGroup>
        </>
      }
      viewport={<PlanarCanvas ref={canvas} bounds={{ x0: -0.65, x1: 0.65, y0: -0.1, y1: quad ? 0.6 : 0.95 }} ariaLabel={t("contacts.canvasAria")} />}
      readouts={
        <Live hz={8}>
          {() => {
            const J = sim.contactJacobian();
            return (
              <Readouts
                items={[
                  { label: t("contacts.dof"), value: String(leggedDof(sim.model)) },
                  { label: t("contacts.constraints"), value: String(J.length) },
                  { label: t("contacts.nullity"), value: String(sim.nullity()) },
                  { label: t("contacts.footDrift"), value: sim.footDrift() * 1000, unit: "mm", precision: 2 },
                  { label: t("common.baseX"), value: sim.q[0], unit: "m" },
                  { label: t("common.basePitch"), value: sim.q[2] * DEG, unit: "deg", precision: 1 },
                ]}
              />
            );
          }}
        </Live>
      }
      plots={
        <>
          <Plot buffer={baseBuf} title={t("contacts.basePositionPlot")} csvLabel="Base position" labels={[t("common.timeAxis"), t("contacts.series.baseX"), t("contacts.series.baseZ")]} xLabel={t("common.timeAxis")} yLabel={t("contacts.positionAxis")} height={150} />
          <Plot buffer={buf} title={t("contacts.driftPlot")} csvLabel="Contact-foot drift (integration error)" labels={[t("common.timeAxis"), t("contacts.series.footDrift")]} xLabel={t("common.timeAxis")} yLabel={t("contacts.driftAxis")} height={140} />
        </>
      }
      math={
        <Live hz={3}>
          {() => {
            const J = sim.contactJacobian();
            return (
              <div className="space-y-3">
                <Tex display>{"q = (x_b, z_b, \\theta, q_j),\\quad J_c\\, u = J_{c,b}\\, u_b + J_{c,j}\\, u_j = 0 \\;\\Rightarrow\\; u_j = -J_{c,j}^{+} J_{c,b}\\, u_b"}</Tex>
                <Tex display>{`\\dim \\mathcal N(J_c) = n - \\operatorname{rank} J_c = ${leggedDof(sim.model)} - ${leggedDof(sim.model) - sim.nullity()} = ${sim.nullity()}`}</Tex>
                {J.length > 0 && <MatrixView M={J} label="J_c" precision={2} caption={t("contacts.jcCaption")} />}
              </div>
            );
          }}
        </Live>
      }
    />
  );
}
