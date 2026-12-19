"use client";
import { useEffect, useMemo } from "react";
import { cross, norm, vscale } from "@robot-dojo/rd-core/src/kin";
import { Callout, LabShell, LAB_COLORS, PolyLine, Readouts, Slider, Tex } from "@/shared/lab";
import { DEG, RAD, fmt } from "@/shared/lab/latex";
import { useFmt } from "@/shared/lab/format";
import { useT } from "@/shared/i18n";
import { fitScale, jacobianColumn, orbit, pointVelocity, vecA, vecB, vecP } from "./model";
import { Dot, VecArrow, VectorControls, VectorScene, type VectorModeProps } from "./scene";

const EPS = 1e-9;

/** v = ω × r: a point on a spinning body moves on a circle about the ω axis. */
export function VelocityMode({ shell, lab, out, variant }: VectorModeProps) {
  const t = useT("vector-lab");
  const f = useFmt();
  const { state: s, set } = lab;
  const omega = useMemo(() => vecA(s), [s]);
  const r0 = useMemo(() => vecB(s), [s]);
  const { r, v, radius } = useMemo(() => pointVelocity(omega, r0, s.phi), [omega, r0, s.phi]);
  const path = useMemo(() => orbit(omega, r0), [omega, r0]);
  const speed = norm(v);
  const w = norm(omega);
  useEffect(() => {
    out.emitAll({ v_x: v[0], v_y: v[1], v_z: v[2], speed, radius });
  }, [out, v, speed, radius]);
  const axis = w > EPS ? vscale(omega, 4 / w) : null;
  const vScale = fitScale(v, 2);
  return (
    <LabShell
      {...shell}
      description={t("descriptions.velocity")}
      controls={
        <>
          <VectorControls title={t("groups.omega")} keys={["ax", "ay", "az"]} unit="rad/s" lab={lab} />
          <VectorControls title={t("groups.position")} keys={["bx", "by", "bz"]} unit="m" lab={lab} />
          <Slider label={t("phi")} value={s.phi * DEG} min={-180} max={180} step={1} unit="deg" onChange={(x) => set("phi", x * RAD)} />
        </>
      }
      viewport={
        <VectorScene variant={variant} ariaLabel={t("sceneAria.velocity", { speed: f(speed, 2) })}>
          {axis && <PolyLine points={[vscale(axis, -1), axis]} color={LAB_COLORS.neutral} dashed />}
          {path.length > 0 && <PolyLine points={path} color={LAB_COLORS.neutral} opacity={0.7} />}
          <VecArrow v={omega} color={LAB_COLORS.primary} label="ω" />
          <VecArrow v={r} color={LAB_COLORS.secondary} label="r" />
          <Dot p={r} color={LAB_COLORS.secondary} />
          <VecArrow v={v} from={r} color={LAB_COLORS.accent} label={vScale < 1 ? `v (×${f(vScale, 2)})` : "v"} scale={vScale} />
        </VectorScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.speed"), value: speed, unit: "m/s", precision: 3 },
              { label: t("readouts.radius"), value: radius, unit: "m", precision: 3 },
              { label: "v (x)", value: v[0], unit: "m/s", precision: 3 },
              { label: "v (y)", value: v[1], unit: "m/s", precision: 3 },
              { label: "v (z)", value: v[2], unit: "m/s", precision: 3 },
            ]}
          />
          {w < EPS && <Callout>{t("hints.zeroOmega")}</Callout>}
          {w >= EPS && radius < 1e-6 && <Callout>{t("hints.onAxis")}</Callout>}
        </div>
      }
      math={
        <div className="space-y-2">
          <Tex display>{`v = \\omega \\times r = [\\omega]_\\times\\, r = \\begin{bmatrix} ${fmt(v[0], 3)} \\\\ ${fmt(v[1], 3)} \\\\ ${fmt(v[2], 3)} \\end{bmatrix}\\ \\mathrm{m/s}`}</Tex>
          <Tex display>{`\\lVert v\\rVert = \\lVert\\omega\\rVert\\, d = ${fmt(w, 3)} \\cdot ${fmt(radius, 3)} = ${fmt(speed, 3)}\\ \\mathrm{m/s},\\qquad v \\perp \\omega,\\ v \\perp r`}</Tex>
        </div>
      }
    />
  );
}

/** τ = r × F: a force at the end of a lever arm. */
export function TorqueMode({ shell, lab, out, variant }: VectorModeProps) {
  const t = useT("vector-lab");
  const f = useFmt();
  const { state: s } = lab;
  const r = useMemo(() => vecA(s), [s]);
  const F = useMemo(() => vecB(s), [s]);
  const tau = useMemo(() => cross(r, F), [r, F]);
  const tn = norm(tau);
  useEffect(() => {
    out.emitAll({ tau_x: tau[0], tau_y: tau[1], tau_z: tau[2], torque: tn });
  }, [out, tau, tn]);
  const fScale = fitScale(F, 1.5);
  const tScale = fitScale(tau, 2.5);
  const alongLever = norm(r) > EPS && norm(F) > EPS && tn < 1e-6;
  return (
    <LabShell
      {...shell}
      description={t("descriptions.torque")}
      controls={
        <>
          <VectorControls title={t("groups.lever")} keys={["ax", "ay", "az"]} unit="m" lab={lab} />
          <VectorControls title={t("groups.force")} keys={["bx", "by", "bz"]} unit="N" lab={lab} />
        </>
      }
      viewport={
        <VectorScene variant={variant} ariaLabel={t("sceneAria.torque", { torque: f(tn, 2) })}>
          <PolyLine points={[[0, 0, 0], r]} color={LAB_COLORS.link} />
          <VecArrow v={r} color={LAB_COLORS.link} label="r" />
          <Dot p={[0, 0, 0]} color={LAB_COLORS.structure} radius={0.08} />
          <VecArrow v={F} from={r} color={LAB_COLORS.thrust} label={fScale < 1 ? `F (×${f(fScale, 2)})` : "F"} scale={fScale} />
          <VecArrow v={tau} color={LAB_COLORS.accent} label={tScale < 1 ? `τ (×${f(tScale, 2)})` : "τ"} scale={tScale} />
        </VectorScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.torque"), value: tn, unit: "N·m", precision: 3 },
              { label: "τ (x)", value: tau[0], unit: "N·m", precision: 3 },
              { label: "τ (y)", value: tau[1], unit: "N·m", precision: 3 },
              { label: "τ (z)", value: tau[2], unit: "N·m", precision: 3 },
              { label: t("readouts.lever"), value: norm(r), unit: "m", precision: 3 },
              { label: t("readouts.forceNorm"), value: norm(F), unit: "N", precision: 3 },
            ]}
          />
          {alongLever && <Callout>{t("hints.alongLever")}</Callout>}
        </div>
      }
      math={<Tex display>{`\\tau = r \\times F = \\begin{bmatrix} ${fmt(tau[0], 3)} \\\\ ${fmt(tau[1], 3)} \\\\ ${fmt(tau[2], 3)} \\end{bmatrix}\\ \\mathrm{N\\,m},\\qquad \\lVert\\tau\\rVert = \\lVert r\\rVert\\,\\lVert F\\rVert\\sin\\theta`}</Tex>}
    />
  );
}

/** Column n × (r_E − p) of the position Jacobian for one revolute joint. */
export function JacobianMode({ shell, lab, out, variant }: VectorModeProps) {
  const t = useT("vector-lab");
  const { state: s } = lab;
  const axis = useMemo(() => vecA(s), [s]);
  const p = useMemo(() => vecP(s), [s]);
  const rE = useMemo(() => vecB(s), [s]);
  const { n, lever, column } = useMemo(() => jacobianColumn(axis, p, rE), [axis, p, rE]);
  const cn = norm(column);
  useEffect(() => {
    out.emitAll({ j_x: column[0], j_y: column[1], j_z: column[2], column_norm: cn });
  }, [out, column, cn]);
  const zeroAxis = norm(axis) < EPS;
  const onAxis = !zeroAxis && cn < 1e-6;
  const line = [p.map((x, i) => x - 3 * n[i]), p.map((x, i) => x + 3 * n[i])];
  return (
    <LabShell
      {...shell}
      description={t("descriptions.jacobian")}
      controls={
        <>
          <VectorControls title={t("groups.axis")} keys={["ax", "ay", "az"]} lab={lab} />
          <VectorControls title={t("groups.axisPoint")} keys={["px", "py", "pz"]} unit="m" lab={lab} />
          <VectorControls title={t("groups.endEffector")} keys={["bx", "by", "bz"]} unit="m" lab={lab} />
        </>
      }
      viewport={
        <VectorScene variant={variant} ariaLabel={t("sceneAria.jacobian")}>
          {!zeroAxis && <PolyLine points={line} color={LAB_COLORS.structure} dashed />}
          <Dot p={p} color={LAB_COLORS.structure} radius={0.08} />
          <VecArrow v={n} from={p} color={LAB_COLORS.primary} label="n" />
          <PolyLine points={[p, rE]} color={LAB_COLORS.link} />
          <Dot p={rE} color={LAB_COLORS.target} radius={0.08} />
          <VecArrow v={column} from={rE} color={LAB_COLORS.accent} label="n × (r_E − p)" scale={fitScale(column, 2)} />
        </VectorScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.column"), value: cn, unit: "m/rad", precision: 3 },
              { label: t("readouts.leverJ"), value: norm(lever), unit: "m", precision: 3 },
            ]}
          />
          {zeroAxis && <Callout tone="warning">{t("hints.zeroAxis")}</Callout>}
          {onAxis && <Callout>{t("hints.onJointAxis")}</Callout>}
        </div>
      }
      math={
        <div className="space-y-2">
          <Tex display>{`J_{P,i} = n_i \\times (r_E - p_i) = \\begin{bmatrix} ${fmt(column[0], 3)} \\\\ ${fmt(column[1], 3)} \\\\ ${fmt(column[2], 3)} \\end{bmatrix}\\ \\mathrm{m/rad}`}</Tex>
          <Tex display>{`\\dot r_E = J_P\\,\\dot q = \\sum_i J_{P,i}\\,\\dot q_i`}</Tex>
        </div>
      }
    />
  );
}
