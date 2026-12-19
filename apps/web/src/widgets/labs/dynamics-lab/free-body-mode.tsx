"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ArrowHelper, Group } from "three";
import { useT } from "@/shared/i18n";
import { invalidate } from "@react-three/fiber";
import {
  Arrow,
  ControlGroup,
  FrameAxes,
  LabShell,
  MatrixView,
  Plot,
  Readouts,
  Scene3D,
  Select,
  SeriesBuffer,
  Slider,
  Tex,
  fmt,
  setArrow,
  useFixedStepLoop, LAB_COLORS } from "@/shared/lab";
import { mulberry32 } from "@/shared/lib/rng";
import { DEFAULT_T_HANDLE } from "@robot-dojo/rd-core";
import { Every, Live, RunButtons } from "./common/live";
import { FreeBodySim, type SpinAxis } from "./free-body-sim";
import type { ModeProps } from "./state";

/** Drawn enlarged so the 8 cm handle is visible next to the 1 m grid. */
const S = 5;
const CENTER: [number, number, number] = [0, 0, 0.45];
const AXIS_KEYS = ["x", "y", "z"] as const;

function THandleMesh({ com }: { com: number[] }) {
  const h = DEFAULT_T_HANDLE;
  return (
    <group position={[-com[0] * S, -com[1] * S, -com[2] * S]}>
      <mesh>
        <cylinderGeometry args={[0.006 * S, 0.006 * S, h.handleLength * S, 20]} />
        <meshStandardMaterial color={LAB_COLORS.secondary} />
      </mesh>
      <mesh position={[(h.stemLength / 2) * S, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.005 * S, 0.005 * S, h.stemLength * S, 20]} />
        <meshStandardMaterial color={LAB_COLORS.primary} />
      </mesh>
    </group>
  );
}

export function FreeBodyMode({ api, common, out }: ModeProps) {
  const { state: s, set } = api;
  const t = useT("dynamics-lab");
  const axis = s.spinAxis as SpinAxis;
  const method = s.fbIntegrator === "euler" ? "euler" : "rk4";
  const sim = useMemo(() => new FreeBodySim({ spin: s.spin, perturbation: s.perturbation, axis, method, rand: mulberry32(s.seed) }), [s.spin, s.perturbation, axis, method, s.seed]);
  const [omegaBuf] = useState(() => new SeriesBuffer(["time (s)", "ω_x", "ω_y", "ω_z"], 4000));
  const [consBuf] = useState(() => new SeriesBuffer(["time (s)", "|L| error", "energy error"], 4000));
  const [every] = useState(() => new Every(0.01));
  const body = useRef<Group>(null);
  const wArrow = useRef<ArrowHelper>(null);
  const lArrow = useRef<ArrowHelper>(null);

  const render3d = useCallback(() => {
    const g = body.current;
    if (g) {
      g.quaternion.set(sim.x[1], sim.x[2], sim.x[3], sim.x[0]);
      g.updateMatrix();
    }
    const R = sim.R();
    const w = sim.omega();
    const ww = [0, 1, 2].map((i) => R[i][0] * w[0] + R[i][1] * w[1] + R[i][2] * w[2]);
    if (wArrow.current) setArrow(wArrow.current, CENTER, ww, 0.4 / Math.max(1, s.spin));
    if (lArrow.current) setArrow(lArrow.current, CENTER, sim.L(), 0.55 / Math.max(1e-9, sim.L0));
    invalidate();
  }, [sim, s.spin]);

  const publish = useCallback(() => {
    const w = sim.omega();
    out.emitAll({
      omega_x: w[0],
      omega_y: w[1],
      omega_z: w[2],
      L_norm: sim.Lnorm(),
      L_drift_pct: ((sim.Lnorm() - sim.L0) / sim.L0) * 100,
      energy: sim.energy(),
      energy_drift_pct: ((sim.energy() - sim.E0) / sim.E0) * 100,
      flips: sim.flips,
      time: sim.t,
    });
  }, [sim, out]);

  const loop = useFixedStepLoop(
    (dt) => {
      sim.step(dt);
      if (every.tick(sim.t)) {
        const w = sim.omega();
        omegaBuf.push(sim.t, w[0], w[1], w[2]);
        consBuf.push(sim.t, ((sim.Lnorm() - sim.L0) / sim.L0) * 100, ((sim.energy() - sim.E0) / sim.E0) * 100);
      }
    },
    {
      dt: 0.001,
      timeScale: s.timeScale,
      onFrame: () => {
        render3d();
        publish();
      },
    },
  );
  const { resetTime } = loop;

  useEffect(() => {
    omegaBuf.clear();
    consBuf.clear();
    every.reset();
    resetTime();
    render3d();
    publish();
  }, [sim, omegaBuf, consBuf, every, resetTime, render3d, publish]);

  const controls = (
    <>
      <ControlGroup title={t("freeBody.spin")}>
        <Select
          label={t("freeBody.spinAbout")}
          value={axis}
          options={[
            { value: "intermediate", label: t("freeBody.intermediate") },
            { value: "minor", label: t("freeBody.minor") },
            { value: "major", label: t("freeBody.major") },
          ]}
          onChange={(v) => set("spinAxis", v)}
        />
        <Slider label={t("freeBody.spinRate")} value={s.spin} min={1} max={30} step={0.5} unit="rad/s" onChange={(v) => set("spin", v)} />
        <Slider label={t("freeBody.perturbation")} value={s.perturbation} min={0} max={0.5} step={0.005} unit="rad/s" onChange={(v) => set("perturbation", v)} hint={t("freeBody.perturbationHint")} />
      </ControlGroup>
      <ControlGroup title={t("common.simulation")}>
        <Select label={t("common.integrator")} value={method} options={[{ value: "rk4", label: t("freeBody.rk4") }, { value: "euler", label: t("freeBody.euler") }]} onChange={(v) => set("fbIntegrator", v)} />
        <Slider label={t("common.slowMotion")} value={s.timeScale} min={0.05} max={1} step={0.05} unit="×" onChange={(v) => set("timeScale", v)} />
      </ControlGroup>
    </>
  );

  return (
    <LabShell
      {...common}
      description={t("freeBody.description")}
      actions={<RunButtons loop={loop} />}
      controls={controls}
      viewport={
        <Scene3D view="3d" height={340} cameraPosition={[1.1, -1.4, 1.0]} target={CENTER} gridSection={0.5} gridCell={0.1} ariaLabel={t("freeBody.aria")}>
          <group ref={body} position={CENTER}>
            <THandleMesh com={sim.com} />
            <FrameAxes size={0.25} lineWidth={1.5} opacity={0.8} />
          </group>
          <Arrow ref={wArrow} origin={CENTER} vector={[0, 0.3, 0]} color={LAB_COLORS.accent} />
          <Arrow ref={lArrow} origin={CENTER} vector={[0, 0.5, 0]} color={LAB_COLORS.neutral} />
        </Scene3D>
      }
      readouts={
        <Live hz={8}>
          {() => {
            const w = sim.omega();
            return (
              <Readouts
                items={[
                  { label: t("common.time"), value: sim.t, unit: "s", precision: 2 },
                  { label: t("freeBody.omegaBody", { axis: "ω_x" }), value: w[0], unit: "rad/s", precision: 2 },
                  { label: t("freeBody.omegaBody", { axis: "ω_y" }), value: w[1], unit: "rad/s", precision: 2 },
                  { label: t("freeBody.omegaBody", { axis: "ω_z" }), value: w[2], unit: "rad/s", precision: 2 },
                  { label: "|L|", value: sim.Lnorm() * 1e3, unit: "mN·m·s", precision: 4 },
                  { label: t("freeBody.lDrift"), value: ((sim.Lnorm() - sim.L0) / sim.L0) * 100, unit: "%", precision: 4 },
                  { label: t("common.energyDrift"), value: ((sim.energy() - sim.E0) / sim.E0) * 100, unit: "%", precision: 4 },
                  { label: t("freeBody.flips"), value: sim.flips, precision: 0 },
                  { label: t("freeBody.spinAxis"), value: t(`freeBody.axisNames.${AXIS_KEYS[sim.spinIndex]}`) },
                ]}
              />
            );
          }}
        </Live>
      }
      plots={
        <>
          <Plot buffer={omegaBuf} title={t("freeBody.plotOmega")} csvLabel="Body angular velocity" labels={[t("common.timeAxis"), "ω_x", "ω_y", "ω_z"]} xLabel={t("common.timeAxis")} yLabel="ω (rad/s)" />
          <Plot buffer={consBuf} title={t("freeBody.plotCons")} csvLabel="Conservation error" labels={[t("common.timeAxis"), t("freeBody.lError"), t("freeBody.energyError")]} xLabel={t("common.timeAxis")} yLabel={t("freeBody.plotConsY")} height={150} />
        </>
      }
      math={
        <Live hz={4}>
          {() => {
            const w = sim.omega();
            return (
              <div className="space-y-3">
                <Tex display>{"I\\,\\dot\\omega_B + \\omega_B \\times I\\,\\omega_B = 0,\\qquad \\dot q = \\tfrac12\\, q \\otimes (0, \\omega_B),\\qquad L_I = C_{IB}\\, I\\, \\omega_B = \\text{const}"}</Tex>
                <div className="flex flex-wrap gap-6">
                  <MatrixView M={sim.I.map((r) => r.map((v) => v * 1e6))} label="I" suffix="\;10^{-6}\,\mathrm{kg\,m^2}" precision={2} caption={t("freeBody.inertiaCaption")} />
                  <MatrixView M={w} label="\omega_B" suffix="\;\mathrm{rad/s}" precision={3} />
                  <MatrixView M={sim.R()} label="C_{IB}" precision={3} />
                </div>
                <Tex>{`\\|L\\| = ${fmt(sim.Lnorm() * 1e3, 5)}\\,\\mathrm{mN\\,m\\,s},\\quad E = ${fmt(sim.energy() * 1e3, 5)}\\,\\mathrm{mJ}`}</Tex>
              </div>
            );
          }}
        </Live>
      }
    />
  );
}
