"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Matrix4, Vector3, type Mesh } from "three";
import { invalidate } from "@react-three/fiber";
import { forceEllipsoid, matmul, transpose, velocityEllipsoid } from "@robot-dojo/rd-core/src/kin";
import { useT } from "@/shared/i18n";
import { Heatmap, LabShell, MatrixView, PolyLine, Readouts, Tex, Toggle, useFmt, LAB_COLORS } from "@/shared/lab";
import { DEG, fmt } from "@/shared/lab/latex";
import { ArmModel } from "./arm-model";
import { ArmScene, JointSliders, RobotControls, robotLabel, type ArmModeProps } from "./shared";
import { armMetrics, eePose, ellipsePoints, isPlanar, manipulabilityMap } from "./model";

const VEL = LAB_COLORS.primary;
const FORCE = LAB_COLORS.secondary;
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

function Ellipsoid3({ center, dirs, radii, color, maxR }: { center: number[]; dirs: number[][]; radii: number[]; color: string; maxR: number }) {
  const ref = useRef<Mesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const r = radii.map((x) => Math.max(1e-4, Math.min(maxR, x)));
    const a = new Vector3(...(dirs[0] as [number, number, number])).multiplyScalar(r[0]);
    const b = new Vector3(...(dirs[1] as [number, number, number])).multiplyScalar(r[1] ?? 1e-4);
    const c = new Vector3().crossVectors(new Vector3(...(dirs[0] as [number, number, number])), new Vector3(...(dirs[1] as [number, number, number]))).multiplyScalar(r[2] ?? 1e-4);
    m.matrix.copy(new Matrix4().makeBasis(a, b, c).setPosition(center[0], center[1], center[2]));
    m.matrixWorldNeedsUpdate = true;
    invalidate();
  });
  return (
    <mesh ref={ref} matrixAutoUpdate={false}>
      <sphereGeometry args={[1, 32, 20]} />
      <meshStandardMaterial color={color} transparent opacity={0.3} depthWrite={false} />
    </mesh>
  );
}

export function ManipulabilityMode({ shell, lab, out, params, variant, chain, robot, robots }: ArmModeProps) {
  const { state: s, patch } = lab;
  const planar = isPlanar(robot);
  const t = useT("arm-lab");
  const nf = useFmt();
  const { p } = useMemo(() => eePose(chain, s.q), [chain, s.q]);
  const m = useMemo(() => armMetrics(robot, chain, s.q), [robot, chain, s.q]);
  const vel = useMemo(() => velocityEllipsoid(m.Jt), [m.Jt]);
  const force = useMemo(() => forceEllipsoid(m.Jt), [m.Jt]);
  const scale = planar ? 0.5 : 0.4;
  const maxR = planar ? 2.5 : 0.8;
  const showEllipse = params.showEllipsoid !== false;
  const heatmapAllowed = planar && params.jointSpaceHeatmap !== false;
  const map = useMemo(() => (heatmapAllowed && s.showHeatmap ? manipulabilityMap(robot, chain, s.l2) : null), [heatmapAllowed, s.showHeatmap, robot, chain, s.l2]);

  useEffect(() => {
    const o: Record<string, number> = { manipulability: m.w, sigma_min: m.sigmaMin, sigma_max: m.sigma[0], condition: Number.isFinite(m.cond) ? m.cond : 1e12, ee_x: p[0], ee_y: p[1], ee_z: p[2] };
    if (Number.isFinite(m.detJ)) o.det_j = m.detJ;
    out.emitAll(o);
  });

  const controls = (
    <>
      <RobotControls lab={lab} robot={robot} robots={robots} />
      <JointSliders chain={chain} q={s.q} onChange={(q) => patch({ q })} />
      <Toggle label={t("manip.forceEllipse")} checked={s.showForce} onChange={(v) => patch({ showForce: v })} />
      {heatmapAllowed && <Toggle label={t("manip.heatmap")} checked={s.showHeatmap} onChange={(v) => patch({ showHeatmap: v })} />}
    </>
  );

  const viewport = (
    <>
      <ArmScene robot={robot} s={s} variant={variant} ariaLabel={t(s.showForce ? "manip.ariaBoth" : "manip.ariaVel", { robot: robotLabel(robot, t), w: nf(m.w, 3) })}>
        <ArmModel chain={chain} q={s.q} radius={planar ? 0.035 : 0.025} frameSize={planar ? 0.2 : 0.08} />
        {showEllipse && planar && <PolyLine points={ellipsePoints(p, vel.directions, vel.radii.map((r) => r * scale), 72, maxR)} color={VEL} />}
        {showEllipse && planar && s.showForce && <PolyLine points={ellipsePoints(p, force.directions, force.radii.map((r) => r * scale), 72, maxR)} color={FORCE} dashed />}
        {showEllipse && !planar && <Ellipsoid3 center={p} dirs={vel.directions} radii={vel.radii.map((r) => r * scale)} color={VEL} maxR={maxR} />}
        {showEllipse && !planar && s.showForce && <Ellipsoid3 center={p} dirs={force.directions} radii={force.radii.map((r) => r * scale * 0.1)} color={FORCE} maxR={maxR} />}
      </ArmScene>
      <p className="text-xs text-muted-foreground">
        <span style={{ color: VEL }}>{t(planar ? "manip.velEllipse" : "manip.velEllipsoid")}</span> {"{J_P q̇ : ‖q̇‖ ≤ 1}"} {t("manip.drawnAt", { scale: nf(scale, 1) })}
        {s.showForce && (
          <>
            ; <span style={{ color: FORCE }}>{t(planar ? "manip.forceEllipseLegend" : "manip.forceEllipsoidLegend")}</span> {t(planar ? "manip.forceRadii" : "manip.forceRadiiScaled", { max: nf(maxR, 1) })}
          </>
        )}
        . {t("manip.collapses")}
      </p>
    </>
  );

  const readouts = (
    <Readouts
      items={[
        { label: t("common.manipulability"), value: m.w, precision: 4, tone: m.w < 0.02 ? "danger" : "default" },
        { label: "σ_max", value: m.sigma[0], precision: 4 },
        { label: "σ_min", value: m.sigmaMin, precision: 4, tone: m.sigmaMin < 0.02 ? "danger" : "default" },
        { label: t("manip.condition"), value: Number.isFinite(m.cond) ? m.cond : Infinity, precision: 2 },
        ...(Number.isFinite(m.detJ) ? [{ label: "det J", value: m.detJ, precision: 4 }] : []),
      ]}
    />
  );

  const plots = map ? (
    <Heatmap
      values={map.values}
      nx={72}
      ny={72}
      xRange={[-180, 180]}
      yRange={[-180, 180]}
      xLabel={map.xLabel}
      yLabel={map.yLabel}
      valueLabel={planar ? "w (m²)" : "w"}
      marker={[wrap(s.q[map.ix] * DEG), wrap(s.q[map.iy] * DEG)]}
      keyStep={5}
      onPick={(x, y) => patch({ q: s.q.map((v, i) => (i === map.ix ? x / DEG : i === map.iy ? y / DEG : v)) })}
    />
  ) : null;

  const JJt = matmul(m.Jt, transpose(m.Jt));
  const math = (
    <div className="space-y-2">
      <Tex display>{`w = \\sqrt{\\det(J_P J_P^{\\top})} = \\textstyle\\prod_i \\sigma_i = ${fmt(m.w, 4)}${robot === "2R" ? `\;=\; |l_1 l_2 \\sin q_2|` : ""}`}</Tex>
      <div className="flex flex-wrap gap-x-4">
        <MatrixView M={m.Jt} label="J_P" />
        <MatrixView M={JJt} label="J_P J_P^{\top}" />
      </div>
      <Tex display>{`\\sigma = (${m.sigma.map((x) => fmt(x, 4)).join(",\;")}),\\quad \\text{${t("tex.velRadii")} } \\sigma_i,\; \\text{${t("tex.forceRadii")} } 1/\\sigma_i,\; \\text{${t("tex.sameAxes")} } u_i`}</Tex>
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} plots={plots} math={math} description={t(map ? "manip.descriptionMap" : "manip.description")} />;
}
