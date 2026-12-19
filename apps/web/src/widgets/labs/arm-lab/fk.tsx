"use client";
import { useEffect, useMemo } from "react";
import { sampleWorkspace, type DHRow, type MDHRow } from "@robot-dojo/rd-core/src/kin";
import { useT } from "@/shared/i18n";
import { Callout, LabButton, LabShell, MatrixView, PointCloud, PolyLine, Readouts, Tex, Toggle, useCsvSource, useFmt, LAB_COLORS } from "@/shared/lab";
import { DEG, fmt } from "@/shared/lab/latex";
import { ArmModel } from "./arm-model";
import { ArmScene, JointSliders, RobotControls, robotLabel, type ArmModeProps } from "./shared";
import { eePose, isPlanar, reachOf } from "./model";

function circle(r: number, n = 96): number[][] {
  return Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n), 0]);
}

export function FkMode({ shell, lab, out, params, variant, chain, robot, robots }: ArmModeProps) {
  const { state: s, patch } = lab;
  const planar = isPlanar(robot);
  const t = useT("arm-lab");
  const nf = useFmt();
  const { f, p, zyx } = useMemo(() => eePose(chain, s.q), [chain, s.q]);
  const reach = reachOf(robot, s.l2, s.l3);
  const nSamples = planar ? 4000 : 5000;
  const ws = useMemo(() => (s.showWorkspace ? sampleWorkspace(chain, nSamples, s.seed) : null), [s.showWorkspace, chain, s.seed, nSamples]);
  useCsvSource(ws ? "workspace samples" : null, () => (ws ? [{ name: "x (m)", values: ws.points.map((v) => v[0]) }, { name: "y (m)", values: ws.points.map((v) => v[1]) }, { name: "z (m)", values: ws.points.map((v) => v[2]) }] : []));
  const showFrames = s.showFrames || params.showAllFrames === true;

  useEffect(() => {
    const o: Record<string, number> = { ee_x: p[0], ee_y: p[1], ee_z: p[2], ee_yaw_deg: zyx[0], ee_pitch_deg: zyx[1], ee_roll_deg: zyx[2] };
    if (planar) o.ee_phi_deg = zyx[0];
    s.q.forEach((v, i) => (o[`q${i + 1}_deg`] = v * DEG));
    out.emitAll(o);
  });

  const controls = (
    <>
      <RobotControls lab={lab} robot={robot} robots={robots} />
      <JointSliders chain={chain} q={s.q} onChange={(q) => patch({ q })} />
      <Toggle label={t("fk.drawFrames")} checked={showFrames} onChange={(v) => patch({ showFrames: v })} />
      <div className="flex flex-wrap gap-2">
        <LabButton onClick={() => patch({ showWorkspace: !s.showWorkspace })} pressed={s.showWorkspace} title={t("fk.sampleTitle", { n: nSamples })}>
          {s.showWorkspace ? t("fk.hideWorkspace") : t("fk.drawWorkspace")}
        </LabButton>
        <LabButton onClick={() => patch({ q: chain.home?.slice() ?? s.q.map(() => 0) })}>{t("fk.homePose")}</LabButton>
      </div>
    </>
  );

  const viewport = (
    <>
      <ArmScene robot={robot} s={s} variant={variant} ariaLabel={t("fk.aria", { robot: robotLabel(robot, t), q: s.q.map((v) => nf(v * DEG, 0)).join("; "), x: nf(p[0], 2), y: nf(p[1], 2), z: nf(p[2], 2) })}>
        <ArmModel chain={chain} q={s.q} showFrames={showFrames} radius={planar ? 0.035 : 0.025} frameSize={planar ? 0.3 : 0.12} />
        {ws && <PointCloud points={ws.points} color={LAB_COLORS.positive} size={2.5} />}
        {ws && robot === "2R" && (
          <>
            <PolyLine points={circle(s.l2[0] + s.l2[1])} color={LAB_COLORS.secondary} dashed />
            {Math.abs(s.l2[0] - s.l2[1]) > 1e-3 && <PolyLine points={circle(Math.abs(s.l2[0] - s.l2[1]))} color={LAB_COLORS.secondary} dashed />}
          </>
        )}
      </ArmScene>
      {ws && robot === "2R" && <p className="text-xs text-muted-foreground">{t("fk.annulus", { rmin: nf(Math.abs(s.l2[0] - s.l2[1]), 2), rmax: nf(s.l2[0] + s.l2[1], 2) })}</p>}
      {ws && <p className="text-xs text-muted-foreground">{t("fk.samples", { n: nSamples, seed: s.seed, reach: nf(reach, 2) })}</p>}
    </>
  );

  const readouts = (
    <Readouts
      items={[
        { label: t("fk.eeX"), value: p[0], unit: "m" },
        { label: t("fk.eeY"), value: p[1], unit: "m" },
        { label: t("fk.eeZ"), value: p[2], unit: "m" },
        ...(planar
          ? [{ label: t("fk.eeAngle"), value: zyx[0], unit: "deg", precision: 1 }]
          : [
              { label: t("fk.yaw"), value: zyx[0], unit: "deg", precision: 1 },
              { label: t("fk.pitch"), value: zyx[1], unit: "deg", precision: 1 },
              { label: t("fk.roll"), value: zyx[2], unit: "deg", precision: 1 },
            ]),
      ]}
    />
  );

  const src = chain.source as (DHRow | MDHRow)[];
  const math = (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {chain.format === "mdh" ? t("fk.mdh") : t("fk.dh")} T_0E = T_01·T_12·…·T_E.
      </p>
      <table className="text-xs tabular-nums">
        <caption className="sr-only">{t("fk.dhTable")}</caption>
        <thead>
          <tr className="text-muted-foreground">
            <th className="px-2 text-left">{t("fk.joint")}</th>
            <th className="px-2">a (m)</th>
            <th className="px-2">α (deg)</th>
            <th className="px-2">d (m)</th>
            <th className="px-2">{t("fk.thetaOffset")}</th>
            <th className="px-2">q (deg)</th>
          </tr>
        </thead>
        <tbody>
          {src.map((r, i) => (
            <tr key={i}>
              <td className="px-2">{i + 1}</td>
              <td className="px-2 text-right">{nf(r.a, 4)}</td>
              <td className="px-2 text-right">{nf(r.alpha * DEG, 0)}</td>
              <td className="px-2 text-right">{nf(r.d, 4)}</td>
              <td className="px-2 text-right">{nf((r.theta ?? 0) * DEG, 0)}</td>
              <td className="px-2 text-right">{nf(s.q[i] * DEG, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <MatrixView M={f.ee} label="T_{0E}" />
      {robot === "2R" && <Tex display>{`\\begin{aligned} x &= l_1\\cos q_1 + l_2\\cos(q_1+q_2) = ${fmt(p[0])}\\,\\mathrm{m} \\\\ y &= l_1\\sin q_1 + l_2\\sin(q_1+q_2) = ${fmt(p[1])}\\,\\mathrm{m} \\end{aligned}`}</Tex>}
      {robot === "3R" && <Tex display>{`x = \\textstyle\\sum_i l_i\\cos(q_1+\\dots+q_i) = ${fmt(p[0])},\; y = \\sum_i l_i\\sin(\\dots) = ${fmt(p[1])}\\,\\mathrm{m},\; \\varphi = q_1+q_2+q_3 = ${fmt(zyx[0], 1)}^\\circ`}</Tex>}
    </div>
  );

  const tip =
    robot === "2R" && Math.abs(Math.sin(s.q[1])) < 0.02 ? (
      <Callout tone="warning">{t(Math.abs(s.q[1]) < 1 ? "fk.stretched" : "fk.folded", { angle: s.q[1] * DEG > 90 || s.q[1] * DEG < -90 ? "180°" : "0°" })}</Callout>
    ) : null;

  return (
    <LabShell
      {...shell}
      controls={controls}
      viewport={
        <>
          {viewport}
          {tip}
        </>
      }
      readouts={readouts}
      math={math}
      description={t("fk.description")}
    />
  );
}
