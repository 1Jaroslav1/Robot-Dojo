"use client";
import { useEffect, useMemo } from "react";
import { Callout, ControlGroup, Label3D, LabShell, LAB_COLORS, Plot, Readouts, SeriesBuffer, Slider, Tex } from "@/shared/lab";
import { fmt } from "@/shared/lab/latex";
import { cn } from "@/shared/lib/cn";
import { useT } from "@/shared/i18n";
import { Dot, Outline, PlaneScene, type ModeProps } from "./common";
import { broadcastShapes, csvColumns, inertia, runIntegrators, shapeA, shapeB } from "./model";

/** ẍ = −ω²x: explicit Euler, semi-implicit Euler and RK4 against the exact cosine. */
export function IntegratorsMode({ shell, lab, out }: ModeProps) {
  const t = useT("math-lab");
  const { state: s, set } = lab;
  const run = useMemo(() => runIntegrators(s.omega, s.h, s.tEnd), [s.omega, s.h, s.tEnd]);
  const names = ["time (s)", "exact", "euler", "semi_implicit", "rk4"];
  const pos = useMemo(() => new SeriesBuffer(names, 4000), []); // eslint-disable-line react-hooks/exhaustive-deps -- fixed column names
  const en = useMemo(() => new SeriesBuffer(["time (s)", "euler", "semi_implicit", "rk4"], 4000), []);
  useEffect(() => {
    pos.set([run.t, run.exact, run.euler, run.semi, run.rk4]);
    en.set([run.t, run.eEuler, run.eSemi, run.eRk4]);
  }, [pos, en, run]);
  useEffect(() => {
    out.emitAll({ error_euler: run.errEuler, error_semi: run.errSemi, error_rk4: run.errRk4 });
  }, [out, run]);
  const labels = [t("series.time"), t("series.exact"), t("series.euler"), t("series.semi"), t("series.rk4")];
  const colors = [LAB_COLORS.ink, LAB_COLORS.alert, LAB_COLORS.secondary, LAB_COLORS.primary];
  const posColors = [LAB_COLORS.neutral, ...colors.slice(1)];
  return (
    <LabShell
      {...shell}
      description={t("descriptions.integrators")}
      controls={
        <ControlGroup title={t("groups.ode")}>
          <Slider label="ω" value={s.omega} min={0.5} max={6} step={0.1} unit="rad/s" onChange={(v) => set("omega", v)} />
          <Slider label="h" value={s.h} min={0.01} max={1} step={0.01} unit="s" onChange={(v) => set("h", v)} />
          <Slider label={t("groups.tEnd")} value={s.tEnd} min={1} max={12} step={0.5} unit="s" onChange={(v) => set("tEnd", v)} />
        </ControlGroup>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.errEuler"), value: run.errEuler, precision: 3, tone: run.errEuler > 0.5 ? "warning" : "default" },
              { label: t("readouts.errSemi"), value: run.errSemi, precision: 3 },
              { label: t("readouts.errRk4"), value: run.errRk4, precision: 4 },
              { label: t("readouts.steps"), value: run.t.length - 1, precision: 0 },
            ]}
          />
          {s.omega * s.h > 1 && <Callout tone="warning">{t("hints.largeStep")}</Callout>}
          <Callout>{t("hints.energy")}</Callout>
        </div>
      }
      plots={
        <div className="grid gap-3 md:grid-cols-2">
          <Plot buffer={pos} labels={labels} title={t("plots.position")} csvLabel="position" xLabel="time (s)" yLabel="x (m)" colors={posColors} dashed={[1]} height={220} />
          <Plot buffer={en} labels={[labels[0], labels[2], labels[3], labels[4]]} title={t("plots.energy")} csvLabel="energy" xLabel="time (s)" yLabel="E / E₀ (–)" colors={colors.slice(1)} yRange={[0, 3]} height={220} />
        </div>
      }
      math={<Tex display>{`\\ddot x=-\\omega^2x,\\qquad \\text{Euler: } x_{k+1}=x_k+h v_k,\\ v_{k+1}=v_k-h\\omega^2x_k;\\qquad \\text{semi-implicit: } v_{k+1}=v_k-h\\omega^2x_k,\\ x_{k+1}=x_k+h v_{k+1}`}</Tex>}
    />
  );
}

/** Two point masses on a line: centre of mass, I about the centre, I about a second axis and the parallel-axis theorem. */
export function InertiaMode({ shell, lab, out, variant }: ModeProps) {
  const t = useT("math-lab");
  const { state: s, set } = lab;
  const r = useMemo(() => inertia(s.m1, s.x1, s.m2, s.x2, s.axis), [s.m1, s.x1, s.m2, s.x2, s.axis]);
  useEffect(() => {
    out.emitAll({ com_x: r.com, inertia_com: r.iCom, inertia_axis: r.iAxis });
  }, [out, r]);
  const rad = (m: number) => 0.1 + 0.06 * m;
  return (
    <LabShell
      {...shell}
      csv={() => csvColumns({ m1: s.m1, x1: s.x1, m2: s.m2, x2: s.x2, axis: s.axis, com: r.com, I_com: r.iCom, I_axis: r.iAxis })}
      description={t("descriptions.inertia")}
      controls={
        <>
          <ControlGroup title={t("groups.mass1")}>
            <Slider label="m₁" value={s.m1} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("m1", v)} />
            <Slider label="x₁" value={s.x1} min={-2} max={2} step={0.05} unit="m" onChange={(v) => set("x1", v)} />
          </ControlGroup>
          <ControlGroup title={t("groups.mass2")}>
            <Slider label="m₂" value={s.m2} min={0.1} max={5} step={0.1} unit="kg" onChange={(v) => set("m2", v)} />
            <Slider label="x₂" value={s.x2} min={-2} max={2} step={0.05} unit="m" onChange={(v) => set("x2", v)} />
          </ControlGroup>
          <Slider label={t("groups.axis")} value={s.axis} min={-2} max={2} step={0.05} unit="m" onChange={(v) => set("axis", v)} />
        </>
      }
      viewport={
        <PlaneScene variant={variant} extent={3} target={[0, 0, 0]} ariaLabel={t("sceneAria.inertia", { com: r.com.toFixed(2) })}>
          <Outline points={[[-3, 0], [3, 0]]} color={LAB_COLORS.neutral} />
          <Outline points={[[s.x1, 0], [s.x2, 0]]} color={LAB_COLORS.structure} />
          <Dot p={[s.x1, 0]} color={LAB_COLORS.primary} radius={rad(s.m1)} />
          <Dot p={[s.x2, 0]} color={LAB_COLORS.secondary} radius={rad(s.m2)} />
          <Dot p={[r.com, 0]} color={LAB_COLORS.positive} radius={0.09} />
          <Outline points={[[r.com, -0.8], [r.com, 0.8]]} color={LAB_COLORS.positive} dashed />
          <Outline points={[[s.axis, -0.8], [s.axis, 0.8]]} color={LAB_COLORS.accent} />
          <Label3D position={[r.com, 1, 0]} text="CoM" color={LAB_COLORS.positive} />
          <Label3D position={[s.axis, -1, 0]} text="axis" color={LAB_COLORS.accent} />
          <Label3D position={[s.x1, 0.5, 0]} text="m₁" color={LAB_COLORS.primary} />
          <Label3D position={[s.x2, 0.5, 0]} text="m₂" color={LAB_COLORS.secondary} />
        </PlaneScene>
      }
      readouts={
        <div className="space-y-2">
          <Readouts
            items={[
              { label: t("readouts.mass"), value: r.mass, precision: 2, unit: "kg" },
              { label: t("readouts.com"), value: r.com, precision: 3, unit: "m" },
              { label: t("readouts.iCom"), value: r.iCom, precision: 3, unit: "kg·m²" },
              { label: t("readouts.iAxis"), value: r.iAxis, precision: 3, unit: "kg·m²" },
              { label: t("readouts.iParallel"), value: r.iParallel, precision: 3, unit: "kg·m²" },
            ]}
          />
          <Callout>{t("hints.parallel")}</Callout>
        </div>
      }
      math={<Tex display>{`x_C=\\frac{m_1x_1+m_2x_2}{m_1+m_2}=${fmt(r.com, 3)},\\qquad I_{axis}=I_C+M d^2=${fmt(r.iCom, 3)}+${fmt(r.mass, 2)}\\cdot${fmt(r.d, 2)}^2=${fmt(r.iParallel, 3)}`}</Tex>}
    />
  );
}

const SIZES = [1, 2, 3, 4, 5];

function Grid({ shape, tone }: { shape: number[]; tone: string }) {
  const rows = shape.length === 2 ? shape[0] : 1;
  const cols = shape[shape.length - 1];
  return (
    <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 1.25rem)` }} aria-hidden="true">
      {Array.from({ length: rows * cols }, (_, i) => (
        <span key={i} className={cn("h-5 w-5 rounded-sm", tone)} />
      ))}
    </div>
  );
}

function SizeSelect({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (v: number) => void }) {
  const opts = min === 0 ? [0, ...SIZES] : SIZES;
  return (
    <label className="flex items-center gap-2 text-xs font-medium">
      <span className="w-8">{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-8 rounded-md border border-border bg-card px-2 text-sm">
        {opts.map((o) => (
          <option key={o} value={o}>
            {o === 0 ? "–" : o}
          </option>
        ))}
      </select>
    </label>
  );
}

const fmtShape = (sh: number[]) => (sh.length === 1 ? `(${sh[0]},)` : `(${sh.join(", ")})`);

/** NumPy broadcasting: align the shapes on the right; every pair of sizes must be equal or contain a 1. */
export function BroadcastMode({ shell, lab, out }: ModeProps) {
  const t = useT("math-lab");
  const { state: s, set } = lab;
  const a = shapeA(s);
  const b = shapeB(s);
  const res = broadcastShapes(a, b);
  useEffect(() => {
    out.emitAll({ ok: res ? 1 : 0, result_size: res ? res.reduce((p, x) => p * x, 1) : 0 });
  }, [out, res]);
  const n = Math.max(a.length, b.length);
  const cell = (sh: number[], i: number) => sh[sh.length - n + i] ?? "·";
  return (
    <LabShell
      {...shell}
      description={t("descriptions.broadcast")}
      controls={
        <>
          <ControlGroup title={t("groups.shapeA")}>
            <SizeSelect label="a₀" value={s.sa0} min={1} onChange={(v) => set("sa0", v)} />
            <SizeSelect label="a₁" value={s.sa1} min={1} onChange={(v) => set("sa1", v)} />
          </ControlGroup>
          <ControlGroup title={t("groups.shapeB")}>
            <SizeSelect label="b₀" value={s.sb0} min={0} onChange={(v) => set("sb0", v)} />
            <SizeSelect label="b₁" value={s.sb1} min={1} onChange={(v) => set("sb1", v)} />
          </ControlGroup>
        </>
      }
      viewport={
        <div className="space-y-4 p-2" data-testid="broadcast-view">
          <div className="overflow-x-auto">
            <table className="text-sm">
              <thead>
                <tr>
                  <th className="pr-3 text-left font-medium text-muted-foreground">{t("table.array")}</th>
                  {Array.from({ length: n }, (_, i) => (
                    <th key={i} className="w-10 text-center font-medium text-muted-foreground">
                      {t("table.axis", { i: i - n })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono">
                {[
                  ["A", a],
                  ["B", b],
                ].map(([name, sh]) => (
                  <tr key={name as string}>
                    <td className="pr-3">{name as string}</td>
                    {Array.from({ length: n }, (_, i) => (
                      <td key={i} className="text-center">
                        {cell(sh as number[], i)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t border-border">
                  <td className="pr-3">A + B</td>
                  {Array.from({ length: n }, (_, i) => {
                    const x = cell(a, i);
                    const y = cell(b, i);
                    const bad = res === null && typeof x === "number" && typeof y === "number" && x !== y && x !== 1 && y !== 1;
                    return (
                      <td key={i} className={cn("text-center font-semibold", bad ? "text-danger" : res ? "text-success" : "")}>
                        {res ? res[i] : bad ? "✗" : "?"}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="mb-1 text-xs text-muted-foreground">A {fmtShape(a)}</p>
              <Grid shape={a} tone="bg-primary/70" />
            </div>
            <div>
              <p className="mb-1 text-xs text-muted-foreground">B {fmtShape(b)}</p>
              <Grid shape={b} tone="bg-warning/70" />
            </div>
            {res && res.length <= 2 && (
              <div>
                <p className="mb-1 text-xs text-muted-foreground">A + B {fmtShape(res)}</p>
                <Grid shape={res} tone="bg-success/70" />
              </div>
            )}
          </div>
        </div>
      }
      readouts={
        res ? (
          <Callout>{t("hints.ok", { shape: fmtShape(res) })}</Callout>
        ) : (
          <Callout tone="danger">{t("hints.error", { a: fmtShape(a), b: fmtShape(b) })}</Callout>
        )
      }
      math={<Tex display>{`\\text{shape}(A+B)_i=\\max(a_i,b_i)\\ \\text{if}\\ a_i=b_i\\ \\text{or}\\ a_i=1\\ \\text{or}\\ b_i=1`}</Tex>}
    />
  );
}
