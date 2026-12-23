"use client";
import { useEffect, useMemo } from "react";
import { det, matmul, matVec } from "@robot-dojo/rd-core/src/kin";
import { Arrow, Callout, Label3D, LabShell, LAB_COLORS, MatrixView, Readouts, Slider, Tex } from "@/shared/lab";
import { fmt } from "@/shared/lab/latex";
import { useFmt } from "@/shared/lab/format";
import { useT } from "@/shared/i18n";
import { compose, conditioning, csvColumns, inverse2, isSingular, mapPoints, matA, matB, UNIT_SQUARE, unitCircle, type Point } from "./model";
import { Dot, MatrixControls, Outline, PlaneScene, Quad, type MatrixModeProps } from "./scene";

const EPS = 1e-9;
const CIRCLE = unitCircle();

/** AB and BA: the unit square under "first B, then A" and "first A, then B". */
export function ProductMode({ shell, lab, out, variant }: MatrixModeProps) {
  const t = useT("matrix-lab");
  const f = useFmt();
  const { state: s } = lab;
  const A = useMemo(() => matA(s), [s]);
  const B = useMemo(() => matB(s), [s]);
  const c = useMemo(() => compose(A, B), [A, B]);
  const abSquare = useMemo(() => mapPoints(c.ab, UNIT_SQUARE), [c]);
  const baSquare = useMemo(() => mapPoints(c.ba, UNIT_SQUARE), [c]);
  const detAB = det(c.ab);
  useEffect(() => {
    out.emitAll({ commutator: c.commutator, det_ab: detAB });
  }, [out, c, detAB]);
  const abCorner = abSquare[2];
  const baCorner = baSquare[2];
  return (
    <LabShell
      {...shell}
      csv={() => csvColumns({ A, B, AB: c.ab, BA: c.ba, commutator: c.commutator, det_AB: detAB })}
      description={t("descriptions.product")}
      controls={
        <>
          <MatrixControls title={t("groups.a")} name="A" keys={["a11", "a12", "a21", "a22"]} lab={lab} />
          <MatrixControls title={t("groups.b")} name="B" keys={["b11", "b12", "b21", "b22"]} lab={lab} />
        </>
      }
      viewport={
        <PlaneScene variant={variant} ariaLabel={t("sceneAria.product", { commutator: f(c.commutator, 2) })}>
          <Outline points={UNIT_SQUARE} color={LAB_COLORS.neutral} dashed />
          <Quad corners={abSquare} color={LAB_COLORS.primary} />
          <Quad corners={baSquare} color={LAB_COLORS.secondary} />
          <Outline points={abSquare} color={LAB_COLORS.primary} />
          <Outline points={baSquare} color={LAB_COLORS.secondary} />
          <Dot p={[1, 1]} color={LAB_COLORS.neutral} />
          <Dot p={abCorner} color={LAB_COLORS.primary} />
          <Dot p={baCorner} color={LAB_COLORS.secondary} />
          <Label3D position={[abCorner[0], abCorner[1] + 0.3, 0]} text="AB (1, 1)" color={LAB_COLORS.primary} />
          <Label3D position={[baCorner[0], baCorner[1] - 0.3, 0]} text="BA (1, 1)" color={LAB_COLORS.secondary} />
        </PlaneScene>
      }
      readouts={
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 overflow-x-auto">
            <MatrixView M={c.ab} label="AB" precision={2} />
            <MatrixView M={c.ba} label="BA" precision={2} />
          </div>
          <Readouts
            items={[
              { label: t("readouts.commutator"), value: c.commutator, precision: 3 },
              { label: t("readouts.detA"), value: det(A), precision: 3 },
              { label: t("readouts.detB"), value: det(B), precision: 3 },
              { label: t("readouts.detAB"), value: detAB, precision: 3 },
            ]}
          />
          {c.commutator < EPS && <Callout>{t("hints.commute")}</Callout>}
        </div>
      }
      math={
        <Tex display>{`(AB)\\,x = A\\,(Bx),\\qquad \\det(AB) = \\det A\\,\\det B = ${fmt(det(A), 2)}\\cdot ${fmt(det(B), 2)} = ${fmt(detAB, 3)}`}</Tex>
      }
    />
  );
}

/** The determinant as the signed area of the image of the unit square. */
export function DeterminantMode({ shell, lab, out, variant }: MatrixModeProps) {
  const t = useT("matrix-lab");
  const f = useFmt();
  const { state: s } = lab;
  const A = useMemo(() => matA(s), [s]);
  const d = det(A);
  const square = useMemo(() => mapPoints(A, UNIT_SQUARE), [A]);
  const col1 = matVec(A, [1, 0]);
  const col2 = matVec(A, [0, 1]);
  useEffect(() => {
    out.emitAll({ det: d, area: Math.abs(d) });
  }, [out, d]);
  const collapsed = isSingular(A);
  const fill = collapsed ? LAB_COLORS.neutral : d > 0 ? LAB_COLORS.positive : LAB_COLORS.alert;
  return (
    <LabShell
      {...shell}
      csv={() => csvColumns({ A, det: d, area: Math.abs(d) })}
      description={t("descriptions.determinant")}
      controls={<MatrixControls title={t("groups.a")} name="A" keys={["a11", "a12", "a21", "a22"]} lab={lab} />}
      viewport={
        <PlaneScene variant={variant} ariaLabel={t("sceneAria.determinant", { det: f(d, 2) })}>
          <Outline points={UNIT_SQUARE} color={LAB_COLORS.neutral} dashed />
          <Quad corners={square} color={fill} opacity={0.3} />
          <Outline points={square} color={fill} />
          <Arrow origin={[0, 0, 0]} vector={[col1[0], col1[1], 0]} color={LAB_COLORS.primary} />
          <Arrow origin={[0, 0, 0]} vector={[col2[0], col2[1], 0]} color={LAB_COLORS.secondary} />
          <Label3D position={[col1[0] * 1.08, col1[1] * 1.08 - 0.2, 0]} text="Ae₁" color={LAB_COLORS.primary} />
          <Label3D position={[col2[0] * 1.08, col2[1] * 1.08 + 0.2, 0]} text="Ae₂" color={LAB_COLORS.secondary} />
        </PlaneScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.det"), value: d, precision: 3, tone: d < -EPS ? "warning" : "default" },
              { label: t("readouts.area"), value: Math.abs(d), precision: 3 },
            ]}
          />
          {collapsed && <Callout tone="warning">{t("hints.collapsed")}</Callout>}
          {d < -EPS && <Callout>{t("hints.flipped")}</Callout>}
        </div>
      }
      math={
        <Tex display>{`\\det A = a_{11}a_{22} - a_{12}a_{21} = ${fmt(s.a11, 2)}\\cdot ${fmt(s.a22, 2)} - ${fmt(s.a12, 2)}\\cdot ${fmt(s.a21, 2)} = ${fmt(d, 3)}`}</Tex>
      }
    />
  );
}

/** The inverse undoes A; the unit circle becomes an ellipse that flattens as A gets ill-conditioned. */
export function InverseMode({ shell, lab, out, variant }: MatrixModeProps) {
  const t = useT("matrix-lab");
  const f = useFmt();
  const { state: s, set } = lab;
  const A = useMemo(() => matA(s), [s]);
  const d = det(A);
  const inv = useMemo(() => inverse2(A), [A]);
  const { kappa, digitsLost } = useMemo(() => conditioning(A), [A]);
  const ellipse = useMemo(() => mapPoints(A, CIRCLE), [A]);
  const x: Point = [s.x1, s.x2];
  const y = matVec(A, x);
  const back = inv ? matVec(inv, y) : null;
  useEffect(() => {
    out.emitAll({ det: d, cond: kappa, digits_lost: digitsLost });
  }, [out, d, kappa, digitsLost]);
  return (
    <LabShell
      {...shell}
      csv={() => csvColumns({ A, ...(inv ? { A_inv: inv } : {}), det: d, cond: kappa, digits_lost: digitsLost })}
      description={t("descriptions.inverse")}
      controls={
        <>
          <MatrixControls title={t("groups.a")} name="A" keys={["a11", "a12", "a21", "a22"]} lab={lab} />
          <div className="space-y-2">
            <Slider label="x₁" ariaLabel={t("groups.x") + ": x₁"} value={s.x1} min={-2} max={2} step={0.1} onChange={(v) => set("x1", v)} />
            <Slider label="x₂" ariaLabel={t("groups.x") + ": x₂"} value={s.x2} min={-2} max={2} step={0.1} onChange={(v) => set("x2", v)} />
          </div>
        </>
      }
      viewport={
        <PlaneScene variant={variant} ariaLabel={t("sceneAria.inverse", { det: f(d, 2) })}>
          <Outline points={CIRCLE} color={LAB_COLORS.neutral} dashed />
          <Outline points={ellipse} color={LAB_COLORS.primary} />
          <Dot p={x} color={LAB_COLORS.secondary} />
          <Label3D position={[x[0], x[1] + 0.3, 0]} text={back ? "x = A⁻¹y" : "x"} color={LAB_COLORS.secondary} />
          <Dot p={[y[0], y[1]]} color={LAB_COLORS.primary} />
          <Label3D position={[y[0], y[1] - 0.3, 0]} text="y = Ax" color={LAB_COLORS.primary} />
        </PlaneScene>
      }
      readouts={
        <div className="space-y-2">
          {inv && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 overflow-x-auto">
              <MatrixView M={inv} label="A^{-1}" precision={3} />
              <MatrixView M={matmul(A, inv)} label="A A^{-1}" precision={3} />
            </div>
          )}
          <Readouts
            items={[
              { label: t("readouts.det"), value: d, precision: 3 },
              ...(Number.isFinite(kappa)
                ? [
                    { label: t("readouts.cond"), value: kappa, precision: 2, tone: kappa > 1e3 ? ("warning" as const) : ("default" as const) },
                    { label: t("readouts.digits"), value: digitsLost, precision: 1 },
                  ]
                : []),
            ]}
          />
          {!inv && <Callout tone="danger">{t("hints.singular")}</Callout>}
          {inv && kappa > 1e3 && <Callout tone="warning">{t("hints.illConditioned")}</Callout>}
        </div>
      }
      math={
        <Tex display>{`A^{-1} = \\frac{1}{\\det A}\\begin{bmatrix} a_{22} & -a_{12} \\\\ -a_{21} & a_{11} \\end{bmatrix},\\qquad \\kappa(A) = \\frac{\\sigma_{\\max}}{\\sigma_{\\min}} = ${Number.isFinite(kappa) ? fmt(kappa, 2) : "\\infty"}`}</Tex>
      }
    />
  );
}
