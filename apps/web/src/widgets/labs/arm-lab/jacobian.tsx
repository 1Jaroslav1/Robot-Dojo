"use client";
import { useEffect, useMemo } from "react";
import { matVec } from "@robot-dojo/rd-core/src/kin";
import { useT } from "@/shared/i18n";
import { Arrow, ControlGroup, LabShell, MatrixView, Readouts, Slider, Tex, Toggle, useFmt, LAB_COLORS } from "@/shared/lab";
import { fmt } from "@/shared/lab/latex";
import { SERIES_COLORS } from "@/shared/lab/theme";
import { ArmModel } from "./arm-model";
import { ArmScene, JointSliders, RobotControls, robotLabel, type ArmModeProps } from "./shared";
import { armMetrics, displayJacobian, eePose, isPlanar, reachOf } from "./model";

const V_COLOR = LAB_COLORS.ink;

export function JacobianMode({ shell, lab, out, params, variant, chain, robot, robots }: ArmModeProps) {
  const { state: s, patch } = lab;
  const planar = isPlanar(robot);
  const t = useT("arm-lab");
  const nf = useFmt();
  const { p } = useMemo(() => eePose(chain, s.q), [chain, s.q]);
  const m = useMemo(() => armMetrics(robot, chain, s.q), [robot, chain, s.q]);
  const twist = matVec(m.J, s.qd);
  const v = twist.slice(0, 3);
  const w = twist.slice(3);
  const speed = Math.hypot(...v);
  const showCols = params.showJacobianColumns === false ? false : s.showColumns;
  const showVel = params.showVelocityArrows === false ? false : s.showVelocity;
  const scale = planar ? 0.5 : 0.5;
  const reach = reachOf(robot, s.l2, s.l3);

  useEffect(() => {
    const o: Record<string, number> = { ee_x: p[0], ee_y: p[1], ee_z: p[2], ee_vx: v[0], ee_vy: v[1], ee_vz: v[2], ee_speed: speed, ee_wz: w[2], manipulability: m.w, sigma_min: m.sigmaMin };
    if (Number.isFinite(m.detJ)) o.det_j = m.detJ;
    out.emitAll(o);
  });

  const controls = (
    <>
      <RobotControls lab={lab} robot={robot} robots={robots} />
      <JointSliders chain={chain} q={s.q} onChange={(q) => patch({ q })} />
      <ControlGroup title={t("jacobian.jointRates")}>
        {s.qd.map((x, i) => (
          <Slider key={i} label={`q̇${i + 1}`} ariaLabel={t("jacobian.jointRateAria", { i: i + 1 })} value={x} min={-2} max={2} step={0.05} unit="rad/s" onChange={(val) => patch({ qd: s.qd.map((y, k) => (k === i ? val : y)) })} />
        ))}
      </ControlGroup>
      <Toggle label={t("jacobian.velocityArrow")} checked={showVel} onChange={(val) => patch({ showVelocity: val })} />
      <Toggle label={t("jacobian.columns")} checked={showCols} onChange={(val) => patch({ showColumns: val })} />
    </>
  );

  const viewport = (
    <>
      <ArmScene robot={robot} s={s} variant={variant} ariaLabel={t("jacobian.aria", { robot: robotLabel(robot, t), speed: nf(speed, 2) })}>
        <ArmModel chain={chain} q={s.q} radius={planar ? 0.035 : 0.025} frameSize={planar ? 0.25 : 0.1} />
        {showCols && chain.joints.map((_, i) => <Arrow key={i} origin={p} vector={[m.J[0][i], m.J[1][i], m.J[2][i]]} scale={scale} color={SERIES_COLORS[i % SERIES_COLORS.length]} />)}
        {showVel && <Arrow origin={p} vector={v} scale={scale} color={V_COLOR} />}
      </ArmScene>
      <p className="text-xs text-muted-foreground">
        {t("jacobian.scale", { scale: nf(scale, 1), reach: nf(reach, 2) })} {showVel && <span>{t("jacobian.black")} </span>}
        {showCols && (
          <span>
            {t("jacobian.columnsLegend")}{" "}
            {chain.joints.map((_, i) => (
              <span key={i} style={{ color: SERIES_COLORS[i % SERIES_COLORS.length] }}>
                J{i + 1}{" "}
              </span>
            ))}
          </span>
        )}
      </p>
    </>
  );

  const readouts = (
    <Readouts
      items={[
        { label: "v_x", value: v[0], unit: "m/s" },
        { label: "v_y", value: v[1], unit: "m/s" },
        ...(planar ? [{ label: "ω_z", value: w[2], unit: "rad/s" }] : [{ label: "v_z", value: v[2], unit: "m/s" }]),
        { label: "|v|", value: speed, unit: "m/s" },
        { label: Number.isFinite(m.detJ) ? "det J" : "w = √det(J_P J_Pᵀ)", value: Number.isFinite(m.detJ) ? m.detJ : m.w, precision: 4, tone: Math.abs(Number.isFinite(m.detJ) ? m.detJ : m.w) < 1e-3 ? "danger" : "default" },
        { label: "σ_min (J_P)", value: m.sigmaMin, precision: 4 },
      ]}
    />
  );

  const Jd = displayJacobian(robot, m.J);
  const rows = planar ? "v_x, v_y, \\omega_z" : "v; \\omega";
  const math = (
    <div className="space-y-2">
      <Tex display>{`\\begin{bmatrix} ${rows} \\end{bmatrix} = J(q)\\,\\dot q,\\qquad J_{P,i} = n_i \\times (p_E - p_i),\; J_{R,i} = n_i \;(\\text{${t("tex.revolute")}})`}</Tex>
      <div className="flex flex-wrap items-center gap-x-4">
        <MatrixView M={Jd} label={planar ? "J_{(v_x,v_y,\\omega_z)}" : "J = \\begin{bmatrix}J_P\\\\J_R\\end{bmatrix}"} />
        <MatrixView M={s.qd} label="\dot q" precision={2} />
        <MatrixView M={planar ? [v[0], v[1], w[2]] : twist} label="J\dot q" />
      </div>
      {Number.isFinite(m.detJ) && <Tex display>{`\\det J = ${fmt(m.detJ, 4)}${robot === "2R" ? `\; = l_1 l_2 \\sin q_2` : ""}`}</Tex>}
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} math={math} description={t("jacobian.description")} />;
}
