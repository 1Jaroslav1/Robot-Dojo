"use client";
import { useEffect, useMemo } from "react";
import { eulerZYXToRotmat, matVec, rotmatToQuat } from "@robot-dojo/rd-core/src/kin";
import { ControlGroup, FrameAxes, LabShell, MatrixView, Plot, PolyLine, Readouts, Scene3D, SeriesBuffer, Slider, Tex, LAB_COLORS } from "@/shared/lab";
import { useT } from "@/shared/i18n";
import { RAD, fmt } from "@/shared/lab/latex";
import { BodyBox, sceneHeight, type FrameModeProps } from "./shared";
import { eulerAtT, slerpAt, slerpPaths } from "./model";

const TIP = [0.55, 0.35, 0.3];
const C_SLERP = LAB_COLORS.primary;
const C_EULER = LAB_COLORS.secondary;

export function SlerpMode({ shell, lab, out, variant }: FrameModeProps) {
  const { state: s, patch } = lab;
  const t = useT("frame-lab");
  const paths = useMemo(() => slerpPaths(s.slerpA, s.slerpB, TIP, 80), [s.slerpA, s.slerpB]);
  const Cs = useMemo(() => slerpAt(s.slerpA, s.slerpB, s.t), [s.slerpA, s.slerpB, s.t]);
  const Ce = useMemo(() => eulerAtT(s.slerpA, s.slerpB, s.t), [s.slerpA, s.slerpB, s.t]);
  const CA = useMemo(() => eulerZYXToRotmat(s.slerpA.map((v) => v * RAD)), [s.slerpA]);
  const CB = useMemo(() => eulerZYXToRotmat(s.slerpB.map((v) => v * RAD)), [s.slerpB]);
  const buffer = useMemo(() => new SeriesBuffer(["t (–)", "SLERP", "linear Euler"], 200), []);
  useEffect(() => buffer.set([paths.t, paths.slerpAngle, paths.eulerAngle]), [buffer, paths]);

  useEffect(() => {
    out.emitAll({ t: s.t, slerp_path_deg: paths.slerpLength, euler_path_deg: paths.eulerLength });
  });

  const chiSlider = (key: "slerpA" | "slerpB", i: number, label: string, lo: number, hi: number) => (
    <Slider key={`${key}${i}`} label={label} value={s[key][i]} min={lo} max={hi} step={1} unit="deg" onChange={(v) => patch({ [key]: s[key].map((x, j) => (j === i ? v : x)) })} />
  );

  const controls = (
    <>
      <Slider label={t("slerp.t")} value={s.t} min={0} max={1} step={0.01} unit="–" onChange={(v) => patch({ t: v })} />
      <ControlGroup title={t("slerp.startGroup")}>
        {chiSlider("slerpA", 0, t("slerp.aYaw"), -180, 180)}
        {chiSlider("slerpA", 1, t("slerp.aPitch"), -90, 90)}
        {chiSlider("slerpA", 2, t("slerp.aRoll"), -180, 180)}
      </ControlGroup>
      <ControlGroup title={t("slerp.endGroup")}>
        {chiSlider("slerpB", 0, t("slerp.bYaw"), -180, 180)}
        {chiSlider("slerpB", 1, t("slerp.bPitch"), -90, 90)}
        {chiSlider("slerpB", 2, t("slerp.bRoll"), -180, 180)}
      </ControlGroup>
    </>
  );

  const tipS = matVec(Cs, TIP);
  const tipE = matVec(Ce, TIP);
  const viewport = (
    <>
      <Scene3D height={sceneHeight(variant)} cameraPosition={[1.15, -1.45, 0.95]} gridSection={0.5} zoom={variant === "playground"} ariaLabel={t("slerp.sceneAria")}>
        <FrameAxes C={CA} size={0.5} opacity={0.45} label="A" />
        <FrameAxes C={CB} size={0.5} opacity={0.45} label="B" />
        <FrameAxes C={Cs} size={0.7} lineWidth={3} label="SLERP" labelColor={C_SLERP} />
        <BodyBox C={Cs} color={C_SLERP} opacity={0.25} />
        <BodyBox C={Ce} color={C_EULER} opacity={0.2} />
        <PolyLine points={paths.slerpTip} color={C_SLERP} />
        <PolyLine points={paths.eulerTip} color={C_EULER} dashed />
        <mesh position={tipS as [number, number, number]}>
          <sphereGeometry args={[0.025, 16, 16]} />
          <meshStandardMaterial color={C_SLERP} />
        </mesh>
        <mesh position={tipE as [number, number, number]}>
          <sphereGeometry args={[0.025, 16, 16]} />
          <meshStandardMaterial color={C_EULER} />
        </mesh>
      </Scene3D>
      <p className="text-xs text-muted-foreground">
        {t("slerp.traced")} <span style={{ color: C_SLERP }}>{t("slerp.slerpPath")}</span> {t("slerp.and")} <span style={{ color: C_EULER }}>{t("slerp.eulerPath")}</span>.
      </p>
    </>
  );

  const readouts = (
    <Readouts
      items={[
        { label: t("slerp.rotationAB"), value: paths.slerpLength, unit: "deg", precision: 1 },
        { label: t("slerp.eulerLength"), value: paths.eulerLength, unit: "deg", precision: 1, tone: paths.eulerLength > paths.slerpLength + 1 ? "warning" : "default" },
        { label: t("slerp.flipped"), value: paths.flipped ? t("yes") : t("no") },
      ]}
    />
  );

  const plots = <Plot buffer={buffer} title={t("slerp.plotTitle")} csvLabel="Rotation angle from A along the path" labels={["t (–)", t("slerp.seriesSlerp"), t("slerp.seriesEuler")]} xLabel="t (–)" yLabel={t("slerp.yLabel")} height={180} colors={[C_SLERP, C_EULER]} dashed={[1]} />;

  const qA = rotmatToQuat(CA);
  const qB = rotmatToQuat(CB);
  const math = (
    <div className="grid gap-x-6 gap-y-2 lg:grid-cols-2">
      <div>
        <Tex display>{`\\mathrm{slerp}(q_A,q_B,t) = \\frac{\\sin((1-t)\\Omega)}{\\sin\\Omega}q_A + \\frac{\\sin(t\\Omega)}{\\sin\\Omega}q_B,\\quad \\cos\\Omega = q_A\\cdot q_B`}</Tex>
        <Tex display>{`q_A = (${qA.map((v) => fmt(v, 3)).join(",")}),\; q_B = (${qB.map((v) => fmt(v, 3)).join(",")}),\; q_A\\cdot q_B = ${fmt(qA.reduce((a, v, i) => a + v * qB[i], 0), 3)}`}</Tex>
      </div>
      <MatrixView M={Cs} label="C_{slerp}(t)" />
      <MatrixView M={Ce} label="C(\chi_A + t(\chi_B-\chi_A))" />
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} plots={plots} math={math} description={t("slerp.description")} />;
}
