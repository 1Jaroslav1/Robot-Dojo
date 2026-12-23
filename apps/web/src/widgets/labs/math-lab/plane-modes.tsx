"use client";
import { useEffect, useMemo } from "react";
import { det, matVec } from "@robot-dojo/rd-core/src/kin";
import { Arrow, Callout, ControlGroup, Heatmap, Label3D, LabShell, LAB_COLORS, MatrixView, Readouts, Select, Slider, Tex } from "@/shared/lab";
import { fmt } from "@/shared/lab/latex";
import { useFmt } from "@/shared/lab/format";
import { useT } from "@/shared/i18n";
import { Dot, Fill, MatrixSliders, Outline, PlaneScene, type ModeProps } from "./common";
import { FIT_X, FUNCTIONS, csvColumns, eigen2, fieldGradient, fieldValue, fitLine, fitYs, matA, patchOutlines, solveSystem, svd2, warp, warpJacobian, type Point } from "./model";

const circle = (n = 64): Point[] => Array.from({ length: n + 1 }, (_, i) => [Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n)]);
const CIRCLE = circle();

/** Two equations are two lines; the rank says whether they meet in a point, along a line, or not at all. */
export function SystemMode({ shell, lab, out, variant }: ModeProps) {
  const t = useT("math-lab");
  const { state: s, set } = lab;
  const A = useMemo(() => matA(s), [s]);
  const sol = useMemo(() => solveSystem(A, [s.b1, s.b2]), [A, s.b1, s.b2]);
  useEffect(() => {
    out.emitAll({ rank: sol.rank, residual: sol.residual, x1: sol.x[0], x2: sol.x[1] });
  }, [out, sol]);
  // a line a·x + b·y = c, drawn across the view
  const line = (a: number, b: number, c: number): Point[] | null => {
    const n = Math.hypot(a, b);
    if (n < 1e-9) return null;
    const p: Point = [(a * c) / (n * n), (b * c) / (n * n)];
    const d: Point = [-b / n, a / n];
    return [
      [p[0] - 8 * d[0], p[1] - 8 * d[1]],
      [p[0] + 8 * d[0], p[1] + 8 * d[1]],
    ];
  };
  const l1 = line(s.a11, s.a12, s.b1);
  const l2 = line(s.a21, s.a22, s.b2);
  const nd = sol.nullDir;
  return (
    <LabShell
      {...shell}
      csv={() => csvColumns({ A, rank: sol.rank, x1: sol.x[0], x2: sol.x[1], residual: sol.residual })}
      description={t("descriptions.system")}
      controls={
        <>
          <MatrixSliders title={t("groups.a")} lab={lab} />
          <ControlGroup title={t("groups.b")}>
            <Slider label="b₁" ariaLabel={t("groups.b") + ": b₁"} value={s.b1} min={-5} max={5} step={0.1} onChange={(v) => set("b1", v)} />
            <Slider label="b₂" ariaLabel={t("groups.b") + ": b₂"} value={s.b2} min={-5} max={5} step={0.1} onChange={(v) => set("b2", v)} />
          </ControlGroup>
        </>
      }
      viewport={
        <PlaneScene variant={variant} extent={4} target={[0, 0, 0]} ariaLabel={t("sceneAria.system", { rank: sol.rank })}>
          {l1 && <Outline points={l1} color={LAB_COLORS.primary} />}
          {l2 && <Outline points={l2} color={LAB_COLORS.secondary} />}
          {sol.consistent && <Dot p={sol.x} color={LAB_COLORS.positive} radius={0.1} />}
          {sol.consistent && sol.rank === 2 && <Label3D position={[sol.x[0], sol.x[1] + 0.35, 0]} text="x*" color={LAB_COLORS.positive} />}
          {nd && sol.consistent && <Outline points={[[sol.x[0] - 8 * nd[0], sol.x[1] - 8 * nd[1]], [sol.x[0] + 8 * nd[0], sol.x[1] + 8 * nd[1]]]} color={LAB_COLORS.positive} dashed />}
        </PlaneScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.rank"), value: sol.rank, precision: 0 },
              { label: t("readouts.det"), value: det(A), precision: 3 },
              { label: "x₁", value: sol.x[0], precision: 3 },
              { label: "x₂", value: sol.x[1], precision: 3 },
              { label: t("readouts.residual"), value: sol.residual, precision: 3, tone: sol.consistent ? "default" : "warning" },
            ]}
          />
          {sol.rank === 2 && <Callout>{t("hints.unique")}</Callout>}
          {sol.rank === 1 && sol.consistent && <Callout>{t("hints.many")}</Callout>}
          {sol.rank === 1 && !sol.consistent && <Callout tone="warning">{t("hints.none")}</Callout>}
          {sol.rank === 0 && <Callout tone="warning">{t("hints.zero")}</Callout>}
        </div>
      }
      math={<Tex display>{`\\operatorname{rank}A = ${sol.rank},\\qquad x^{\\ast} = A^{+}b = (${fmt(sol.x[0], 3)},\\ ${fmt(sol.x[1], 3)}),\\qquad \\lVert Ax^{\\ast}-b\\rVert = ${fmt(sol.residual, 3)}`}</Tex>}
    />
  );
}

/** Least squares: the line that makes the sum of squared vertical gaps smallest. */
export function LstsqMode({ shell, lab, out, variant }: ModeProps) {
  const t = useT("math-lab");
  const { state: s, set } = lab;
  const ys = fitYs(s);
  const fit = useMemo(() => fitLine(ys), [s.y0, s.y1, s.y2, s.y3, s.y4, s.y5]); // eslint-disable-line react-hooks/exhaustive-deps -- ys is rebuilt from these six values
  useEffect(() => {
    out.emitAll({ slope: fit.slope, intercept: fit.intercept, rss: fit.rss });
  }, [out, fit]);
  const keys = ["y0", "y1", "y2", "y3", "y4", "y5"] as const;
  const lineEnds: Point[] = [
    [-0.5, fit.intercept - 0.5 * fit.slope],
    [5.5, fit.intercept + 5.5 * fit.slope],
  ];
  const orth = fit.residuals.reduce((a, r) => a + r, 0);
  return (
    <LabShell
      {...shell}
      csv={() => [{ name: "x", values: FIT_X }, { name: "y", values: ys }, { name: "residual", values: fit.residuals }]}
      description={t("descriptions.lstsq")}
      controls={
        <ControlGroup title={t("groups.points")}>
          {keys.map((k, i) => (
            <Slider key={k} label={`y(${i})`} ariaLabel={`${t("groups.points")}: y(${i})`} value={s[k]} min={-1} max={6} step={0.1} onChange={(v) => set(k, v)} />
          ))}
        </ControlGroup>
      }
      viewport={
        <PlaneScene variant={variant} extent={4} target={[2.5, 2.2, 0]} ariaLabel={t("sceneAria.lstsq", { slope: fit.slope.toFixed(2), intercept: fit.intercept.toFixed(2) })}>
          <Outline points={lineEnds} color={LAB_COLORS.primary} />
          {FIT_X.map((x, i) => (
            <Outline key={x} points={[[x, ys[i]], [x, ys[i] - fit.residuals[i]]]} color={LAB_COLORS.secondary} dashed />
          ))}
          {FIT_X.map((x, i) => (
            <Dot key={x} p={[x, ys[i]]} color={LAB_COLORS.secondary} radius={0.1} />
          ))}
        </PlaneScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.slope"), value: fit.slope, precision: 3 },
              { label: t("readouts.intercept"), value: fit.intercept, precision: 3 },
              { label: t("readouts.rss"), value: fit.rss, precision: 3 },
              { label: t("readouts.residualSum"), value: orth, precision: 3 },
            ]}
          />
          <Callout>{t("hints.orthogonal")}</Callout>
        </div>
      }
      math={<Tex display>{`A^\\top A\\,p = A^\\top y \\;\\Rightarrow\\; y \\approx ${fmt(fit.slope, 3)}\\,x + ${fmt(fit.intercept, 3)},\\qquad \\sum_i r_i^2 = ${fmt(fit.rss, 3)}`}</Tex>}
    />
  );
}

/** The unit circle becomes an ellipse; its semi-axes are the singular values, the eigenvectors keep their direction. */
export function EigenMode({ shell, lab, out, variant }: ModeProps) {
  const t = useT("math-lab");
  const { state: s } = lab;
  const A = useMemo(() => matA(s), [s]);
  const e = useMemo(() => eigen2(A), [A]);
  const sv = useMemo(() => svd2(A), [A]);
  const ellipse = useMemo(() => CIRCLE.map((p) => matVec(A, p) as Point), [A]);
  const kappa = sv.sigma[1] > 1e-9 ? sv.sigma[0] / sv.sigma[1] : Infinity;
  useEffect(() => {
    out.emitAll({ sigma_max: sv.sigma[0], sigma_min: sv.sigma[1], lambda_1: e.values[0], lambda_2: e.values[1] });
  }, [out, sv, e]);
  const ext = (v: Point, k: number): Point[] => [[-k * v[0], -k * v[1]], [k * v[0], k * v[1]]];
  return (
    <LabShell
      {...shell}
      csv={() => csvColumns({ A, sigma_1: sv.sigma[0], sigma_2: sv.sigma[1], lambda_1: e.values[0], lambda_2: e.values[1] })}
      description={t("descriptions.eigen")}
      controls={<MatrixSliders title={t("groups.a")} lab={lab} />}
      viewport={
        <PlaneScene variant={variant} extent={4} target={[0, 0, 0]} ariaLabel={t("sceneAria.eigen", { s1: sv.sigma[0].toFixed(2), s2: sv.sigma[1].toFixed(2) })}>
          <Outline points={CIRCLE} color={LAB_COLORS.neutral} dashed />
          <Fill points={ellipse} color={LAB_COLORS.primary} opacity={0.12} />
          <Outline points={ellipse} color={LAB_COLORS.primary} />
          <Arrow origin={[0, 0, 0]} vector={[sv.u[0][0] * sv.sigma[0], sv.u[0][1] * sv.sigma[0], 0]} color={LAB_COLORS.primary} />
          <Arrow origin={[0, 0, 0]} vector={[sv.u[1][0] * sv.sigma[1], sv.u[1][1] * sv.sigma[1], 0]} color={LAB_COLORS.accent} />
          <Label3D position={[sv.u[0][0] * sv.sigma[0] * 1.1, sv.u[0][1] * sv.sigma[0] * 1.1 + 0.2, 0]} text="σ₁u₁" color={LAB_COLORS.primary} />
          {e.vectors && (
            <>
              <Outline points={ext(e.vectors[0], 4)} color={LAB_COLORS.secondary} dashed />
              <Outline points={ext(e.vectors[1], 4)} color={LAB_COLORS.positive} dashed />
            </>
          )}
        </PlaneScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.sigma1"), value: sv.sigma[0], precision: 3 },
              { label: t("readouts.sigma2"), value: sv.sigma[1], precision: 3 },
              ...(Number.isFinite(kappa) ? [{ label: t("readouts.cond"), value: kappa, precision: 2 }] : []),
              ...(e.real ? [{ label: "λ₁", value: e.values[0], precision: 3 }, { label: "λ₂", value: e.values[1], precision: 3 }] : []),
            ]}
          />
          {e.real && e.vectors && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 overflow-x-auto">
              <MatrixView M={[[e.vectors[0][0]], [e.vectors[0][1]]]} label="v_1" precision={3} />
              <MatrixView M={[[e.vectors[1][0]], [e.vectors[1][1]]]} label="v_2" precision={3} />
            </div>
          )}
          {!e.real && <Callout tone="warning">{t("hints.complex", { re: e.values[0].toFixed(2), im: e.imag.toFixed(2) })}</Callout>}
          {e.real && !e.vectors && <Callout>{t("hints.degenerate")}</Callout>}
          {e.real && e.vectors && <Callout>{t("hints.eigenDirection")}</Callout>}
        </div>
      }
      math={<Tex display>{`\\det(A-\\lambda I)=0,\\qquad \\sigma_i=\\sqrt{\\lambda_i(A^\\top A)},\\qquad \\kappa=\\sigma_1/\\sigma_2 = ${Number.isFinite(kappa) ? fmt(kappa, 2) : "\\infty"}`}</Tex>}
    />
  );
}

const FIELD_RANGE = 2;

/** f(x, y) as a heat map, with its gradient and the slope along a chosen direction. */
export function GradientMode({ shell, lab, out }: ModeProps) {
  const t = useT("math-lab");
  const { state: s, set } = lab;
  const nx = 61;
  const values = useMemo(() => {
    const v = new Float64Array(nx * nx);
    for (let iy = 0; iy < nx; iy++) for (let ix = 0; ix < nx; ix++) v[iy * nx + ix] = fieldValue(s.fn, -FIELD_RANGE + (2 * FIELD_RANGE * ix) / (nx - 1), -FIELD_RANGE + (2 * FIELD_RANGE * iy) / (nx - 1));
    return v;
  }, [s.fn]);
  const g = fieldGradient(s.fn, s.px, s.py);
  const gn = Math.hypot(g[0], g[1]);
  const dirDeriv = g[0] * Math.cos(s.dir) + g[1] * Math.sin(s.dir);
  const steepest = Math.atan2(g[1], g[0]);
  useEffect(() => {
    out.emitAll({ grad_x: g[0], grad_y: g[1], directional_derivative: dirDeriv });
  }, [out, g[0], g[1], dirDeriv]); // eslint-disable-line react-hooks/exhaustive-deps -- g is rebuilt from px, py, fn
  return (
    <LabShell
      {...shell}
      csv={() => csvColumns({ x: s.px, y: s.py, f: fieldValue(s.fn, s.px, s.py), grad_x: g[0], grad_y: g[1], directional_derivative: dirDeriv })}
      description={t("descriptions.gradient")}
      controls={
        <>
          <Select label={t("groups.function")} value={s.fn as (typeof FUNCTIONS)[number]} options={FUNCTIONS.map((id) => ({ value: id, label: t(`functions.${id}`) }))} onChange={(v) => set("fn", v)} />
          <ControlGroup title={t("groups.point")}>
            <Slider label="x" value={s.px} min={-2} max={2} step={0.05} onChange={(v) => set("px", v)} />
            <Slider label="y" value={s.py} min={-2} max={2} step={0.05} onChange={(v) => set("py", v)} />
            <Slider label={t("groups.direction")} value={s.dir} min={-Math.PI} max={Math.PI} step={0.05} unit="rad" onChange={(v) => set("dir", v)} />
          </ControlGroup>
        </>
      }
      viewport={<Heatmap values={values} nx={nx} ny={nx} xRange={[-FIELD_RANGE, FIELD_RANGE]} yRange={[-FIELD_RANGE, FIELD_RANGE]} xLabel="x (–)" yLabel="y (–)" valueLabel="f (–)" marker={[s.px, s.py]} onPick={(x, y) => { set("px", Math.round(x * 20) / 20); set("py", Math.round(y * 20) / 20); }} keyStep={0.05} />}
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: "f", value: fieldValue(s.fn, s.px, s.py), precision: 3 },
              { label: "∂f/∂x", value: g[0], precision: 3 },
              { label: "∂f/∂y", value: g[1], precision: 3 },
              { label: t("readouts.gradNorm"), value: gn, precision: 3 },
              { label: t("readouts.dirDeriv"), value: dirDeriv, precision: 3 },
              { label: t("readouts.steepest"), value: steepest, precision: 2, unit: "rad" },
            ]}
          />
          <Callout>{t("hints.gradient")}</Callout>
        </div>
      }
      math={<Tex display>{`\\nabla f = (${fmt(g[0], 3)},\\ ${fmt(g[1], 3)}),\\qquad D_{\\hat d}f = \\nabla f\\cdot\\hat d = ${fmt(dirDeriv, 3)} \\le \\lVert\\nabla f\\rVert = ${fmt(gn, 3)}`}</Tex>}
    />
  );
}

/** A small square under a nonlinear map is a curved patch; its Jacobian replaces it by a parallelogram. */
export function JacobianMode({ shell, lab, out, variant }: ModeProps) {
  const t = useT("math-lab");
  const f = useFmt();
  const { state: s, set } = lab;
  const J = useMemo(() => warpJacobian(s.u, s.v), [s.u, s.v]);
  const { exact, linear } = useMemo(() => patchOutlines(s.u, s.v, s.patch), [s.u, s.v, s.patch]);
  const f0 = warp(s.u, s.v);
  const gap = Math.max(...exact.map((p, i) => Math.hypot(p[0] - linear[i][0], p[1] - linear[i][1])));
  const dJ = det(J);
  useEffect(() => {
    out.emitAll({ det_j: dJ, linearisation_gap: gap });
  }, [out, dJ, gap]);
  return (
    <LabShell
      {...shell}
      csv={() => csvColumns({ J, det_J: dJ, patch: s.patch, gap })}
      description={t("descriptions.jacobian")}
      controls={
        <ControlGroup title={t("groups.point")}>
          <Slider label="u" value={s.u} min={-2} max={2} step={0.05} onChange={(v) => set("u", v)} />
          <Slider label="v" value={s.v} min={-2} max={2} step={0.05} onChange={(v) => set("v", v)} />
          <Slider label={t("groups.patch")} value={s.patch} min={0.05} max={1} step={0.05} onChange={(v) => set("patch", v)} />
        </ControlGroup>
      }
      viewport={
        <PlaneScene variant={variant} extent={4} target={[1, 1, 0]} ariaLabel={t("sceneAria.jacobian", { det: f(dJ, 2) })}>
          <Fill points={linear} color={LAB_COLORS.secondary} opacity={0.2} />
          <Outline points={linear} color={LAB_COLORS.secondary} dashed />
          <Fill points={exact} color={LAB_COLORS.primary} opacity={0.25} />
          <Outline points={exact} color={LAB_COLORS.primary} />
          <Dot p={f0} color={LAB_COLORS.neutral} />
          <Label3D position={[f0[0], f0[1] - 0.3, 0]} text="f(u, v)" color={LAB_COLORS.neutral} />
        </PlaneScene>
      }
      readouts={
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 overflow-x-auto">
            <MatrixView M={J} label="J" precision={2} />
          </div>
          <Readouts items={[{ label: t("readouts.detJ"), value: dJ, precision: 3 }, { label: t("readouts.gap"), value: gap, precision: 4, tone: gap > 0.1 ? "warning" : "default" }]} />
          <Callout>{t("hints.jacobian")}</Callout>
        </div>
      }
      math={<Tex display>{`f(u,v)=(u+0.4v^2,\\ v+0.4u^2),\\qquad J=\\begin{bmatrix}1 & 0.8v\\\\ 0.8u & 1\\end{bmatrix},\\qquad f(p+\\delta)\\approx f(p)+J\\delta`}</Tex>}
    />
  );
}

