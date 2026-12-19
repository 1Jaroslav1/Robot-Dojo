"use client";
import { useEffect, useMemo } from "react";
import { Callout, Label3D, LabShell, LAB_COLORS, MatrixView, PolyLine, Readouts, Tex } from "@/shared/lab";
import { DEG, fmt } from "@/shared/lab/latex";
import { useFmt } from "@/shared/lab/format";
import { useT } from "@/shared/i18n";
import { fitScale, products, vecA, vecB } from "./model";
import { Dot, Parallelogram, VecArrow, VectorControls, VectorScene, type VectorModeProps } from "./scene";

const EPS = 1e-9;

function useProducts(lab: VectorModeProps["lab"]) {
  const { state: s } = lab;
  const a = useMemo(() => vecA(s), [s]);
  const b = useMemo(() => vecB(s), [s]);
  return { a, b, p: useMemo(() => products(a, b), [a, b]) };
}

function AbControls({ lab }: { lab: VectorModeProps["lab"] }) {
  const t = useT("vector-lab");
  return (
    <>
      <VectorControls title={t("groups.a")} keys={["ax", "ay", "az"]} lab={lab} />
      <VectorControls title={t("groups.b")} keys={["bx", "by", "bz"]} lab={lab} />
    </>
  );
}

/** Dot product as the projection ("shadow") of a on the line of b. */
export function DotMode({ shell, lab, out, variant }: VectorModeProps) {
  const t = useT("vector-lab");
  const f = useFmt();
  const { a, b, p } = useProducts(lab);
  useEffect(() => {
    out.emitAll({ dot: p.dot, angle_deg: p.angle * DEG, proj_len: p.projLength, norm_a: p.normA, norm_b: p.normB });
  }, [out, p]);
  const perpendicular = p.normA > EPS && p.normB > EPS && Math.abs(p.dot) < 1e-6;
  return (
    <LabShell
      {...shell}
      description={t("descriptions.dot")}
      controls={<AbControls lab={lab} />}
      viewport={
        <VectorScene variant={variant} ariaLabel={t("sceneAria.dot", { dot: f(p.dot, 2), angle: f(p.angle * DEG, 1) })}>
          {p.normB > EPS && <PolyLine points={[b.map((x) => -x * 1.6), b.map((x) => x * 1.6)]} color={LAB_COLORS.neutral} opacity={0.5} />}
          <VecArrow v={a} color={LAB_COLORS.primary} label="a" />
          <VecArrow v={b} color={LAB_COLORS.secondary} label="b" />
          {p.normB > EPS && (
            <>
              {/* the shadow of a on the line of b: a thick green segment under b, so b's own arrow stays visible */}
              <PolyLine points={[[0, 0, 0], p.proj]} color={LAB_COLORS.positive} />
              <PolyLine points={[a, p.proj]} color={LAB_COLORS.neutral} dashed />
              <Dot p={p.proj} color={LAB_COLORS.positive} radius={0.07} />
              <Label3D position={[p.proj[0] / 2, p.proj[1] / 2, p.proj[2] / 2 - 0.25]} text="‖a‖ cos θ" color={LAB_COLORS.positive} />
            </>
          )}
        </VectorScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.dot"), value: p.dot, precision: 3, tone: p.dot < -EPS ? "warning" : "default" },
              { label: t("readouts.angle"), value: p.angle * DEG, unit: "deg", precision: 1 },
              { label: t("readouts.shadow"), value: p.projLength, precision: 3 },
              { label: t("readouts.normA"), value: p.normA, precision: 3 },
              { label: t("readouts.normB"), value: p.normB, precision: 3 },
            ]}
          />
          {perpendicular && <Callout>{t("hints.perpendicular")}</Callout>}
          {p.dot < -EPS && <Callout>{t("hints.opposite")}</Callout>}
        </div>
      }
      math={
        <div className="space-y-2">
          <Tex display>{`a \\cdot b = a_1 b_1 + a_2 b_2 + a_3 b_3 = \\lVert a\\rVert\\,\\lVert b\\rVert\\cos\\theta = ${fmt(p.dot, 3)}`}</Tex>
          <Tex display>{`\\operatorname{proj}_b a = \\frac{a\\cdot b}{b\\cdot b}\\, b,\\qquad \\theta = \\operatorname{atan2}(\\lVert a\\times b\\rVert,\\ a\\cdot b) = ${fmt(p.angle * DEG, 1)}^\\circ`}</Tex>
        </div>
      }
    />
  );
}

/** Cross product as a perpendicular vector whose length is the parallelogram's area. */
export function CrossMode({ shell, lab, out, variant }: VectorModeProps) {
  const t = useT("vector-lab");
  const f = useFmt();
  const { a, b, p } = useProducts(lab);
  useEffect(() => {
    out.emitAll({ cross_x: p.cross[0], cross_y: p.cross[1], cross_z: p.cross[2], area: p.area, angle_deg: p.angle * DEG });
  }, [out, p]);
  const scale = fitScale(p.cross);
  const parallel = p.normA > EPS && p.normB > EPS && p.area < 1e-6;
  return (
    <LabShell
      {...shell}
      description={t("descriptions.cross")}
      controls={<AbControls lab={lab} />}
      viewport={
        <VectorScene variant={variant} ariaLabel={t("sceneAria.cross", { area: f(p.area, 2) })}>
          <Parallelogram a={a} b={b} color={LAB_COLORS.accent} />
          <VecArrow v={a} color={LAB_COLORS.primary} label="a" />
          <VecArrow v={b} color={LAB_COLORS.secondary} label="b" />
          <VecArrow v={p.cross} color={LAB_COLORS.accent} label={scale < 1 ? `a × b (×${f(scale, 2)})` : "a × b"} scale={scale} />
        </VectorScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.crossX"), value: p.cross[0], precision: 3 },
              { label: t("readouts.crossY"), value: p.cross[1], precision: 3 },
              { label: t("readouts.crossZ"), value: p.cross[2], precision: 3 },
              { label: t("readouts.area"), value: p.area, precision: 3 },
              { label: t("readouts.angle"), value: p.angle * DEG, unit: "deg", precision: 1 },
            ]}
          />
          {parallel && <Callout>{t("hints.parallel")}</Callout>}
        </div>
      }
      math={
        <div className="space-y-2">
          <Tex display>{`a \\times b = \\begin{bmatrix} a_2 b_3 - a_3 b_2 \\\\ a_3 b_1 - a_1 b_3 \\\\ a_1 b_2 - a_2 b_1 \\end{bmatrix} = \\begin{bmatrix} ${fmt(p.cross[0], 3)} \\\\ ${fmt(p.cross[1], 3)} \\\\ ${fmt(p.cross[2], 3)} \\end{bmatrix}`}</Tex>
          <Tex display>{`\\lVert a\\times b\\rVert = \\lVert a\\rVert\\,\\lVert b\\rVert\\sin\\theta = ${fmt(p.area, 3)},\\qquad b \\times a = -\\,a \\times b`}</Tex>
        </div>
      }
    />
  );
}

/** The skew-symmetric matrix [a]× and the check [a]× b = a × b. */
export function SkewMode({ shell, lab, out, variant }: VectorModeProps) {
  const t = useT("vector-lab");
  const { a, b, p } = useProducts(lab);
  useEffect(() => {
    out.emitAll({ cross_x: p.cross[0], cross_y: p.cross[1], cross_z: p.cross[2], area: p.area });
  }, [out, p]);
  const scale = fitScale(p.cross);
  return (
    <LabShell
      {...shell}
      description={t("descriptions.skew")}
      controls={<AbControls lab={lab} />}
      viewport={
        <VectorScene variant={variant} ariaLabel={t("sceneAria.skew")}>
          <VecArrow v={a} color={LAB_COLORS.primary} label="a" />
          <VecArrow v={b} color={LAB_COLORS.secondary} label="b" />
          <VecArrow v={p.cross} color={LAB_COLORS.accent} label="[a]× b" scale={scale} />
        </VectorScene>
      }
      readouts={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 overflow-x-auto">
            <MatrixView M={p.skewA} label="[a]_\times" precision={2} />
            <MatrixView M={b} label="b" precision={2} />
            <MatrixView M={p.cross} label="[a]_\times b" precision={2} />
          </div>
          <p className="text-xs text-muted-foreground">{t("math.skewCheck")}</p>
        </div>
      }
      math={
        <div className="space-y-2">
          <Tex display>{`[a]_\\times = \\begin{bmatrix} 0 & -a_3 & a_2 \\\\ a_3 & 0 & -a_1 \\\\ -a_2 & a_1 & 0 \\end{bmatrix},\\qquad a \\times b = [a]_\\times\\, b`}</Tex>
          <p className="text-sm">{t("math.skewProps")}</p>
        </div>
      }
    />
  );
}
