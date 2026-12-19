"use client";
import { useEffect, useMemo, useRef } from "react";
import { useT } from "@/shared/i18n";
import { Callout, ControlGroup, DEG, LabShell, MatrixView, RAD, Readouts, Slider, Tex, Toggle, fmt, useCsvSource, useFmt } from "@/shared/lab";
import { PlanarCanvas, type PlanarCanvasHandle } from "../dynamics-lab/common/planar-canvas";
import { drawCone, drawGround, drawRobot } from "./draw";
import { LEG_NAMES, makeModel, staticBalance } from "./legged-sim";
import type { ModeProps } from "./state";

const FORCE_SCALE = 0.004; // m per N

/** Exports the current balance solution (no time series in this mode). */
function BalanceCsv({ rows }: { rows: { leg: string; x: number; z: number; fx: number; fz: number }[] }) {
  useCsvSource("Foot forces", () => [
    { name: "leg", values: rows.map((r) => r.leg) },
    { name: "foot x (m)", values: rows.map((r) => r.x) },
    { name: "foot z (m)", values: rows.map((r) => r.z) },
    { name: "force x (N)", values: rows.map((r) => r.fx) },
    { name: "force z (N)", values: rows.map((r) => r.fz) },
  ]);
  return null;
}

export function StaticBalanceMode({ api, common, out }: ModeProps) {
  const { state: s, set, patch } = api;
  const model = useMemo(() => makeModel("planar-quadruped"), []);
  const slope = s.slopeDeg * RAD;
  const res = useMemo(() => staticBalance(model, { slope, mu: s.mu, dx: s.dx, dz: s.dz }), [model, slope, s.mu, s.dx, s.dz]);
  const canvas = useRef<PlanarCanvasHandle>(null);
  const showCones = s.showCones;
  const t = useT("legged-lab");
  const f = useFmt();

  useEffect(() => {
    canvas.current?.draw((p) => {
      const th = p.theme;
      drawGround(p, slope);
      // support interval and the CoM's vertical projection
      const [a, b] = res.support;
      p.line([[a, a * Math.tan(slope)], [b, b * Math.tan(slope)]], res.margin > 0 ? th.success : th.danger, 6);
      const gz = res.com[0] * Math.tan(slope);
      p.line([[res.com[0], res.com[1]], [res.com[0], gz]], res.stable ? th.success : th.danger, 1.5, [5, 4]);
      if (showCones) res.feet.forEach((f, i) => i % 2 === 0 && drawCone(p, f, slope, s.mu));
      drawRobot(p, model, res.q);
      if (res.status === "optimal")
        res.forces.forEach((force, i) => {
          if (i % 2 === 1) return;
          // left and right legs share a foot point in the plane: draw their sum
          const fx = force[0] + res.forces[i + 1][0];
          const fz = force[1] + res.forces[i + 1][1];
          p.arrow(res.feet[i][0], res.feet[i][1], fx * FORCE_SCALE, fz * FORCE_SCALE, th.warning, 2.5);
          p.text(res.feet[i][0], res.feet[i][1] - 0.04, `${f(Math.hypot(fx, fz), 1)} N`, th.warning, "center");
        });
      p.text(res.com[0] + 0.03, res.com[1] + 0.03, t("static.comDrag"), th.danger);
      if (!res.stable) p.text((p.view.x0 + p.view.x1) / 2, p.view.y1 - 0.05, res.margin <= 0 ? t("static.tipsOver") : res.reachError > 0.01 ? t("static.outOfReach") : t("static.slips"), th.danger, "center");
    });
    const fz = res.forces.reduce((acc, f) => acc + f[1], 0);
    out.emitAll({
      com_margin: res.margin,
      max_slope_deg: res.maxSlope * DEG,
      stable: res.stable ? 1 : 0,
      slope_deg: s.slopeDeg,
      mu: s.mu,
      com_x: res.com[0],
      com_z: res.com[1],
      total_normal_force: fz,
      qp_feasible: res.status === "optimal" ? 1 : 0,
    });
  }, [res, model, slope, s.mu, s.slopeDeg, showCones, out, t, f]);

  const drag = useRef(false);
  const onPointer = (phase: "down" | "move" | "up", x: number, y: number) => {
    if (phase === "down") {
      drag.current = Math.hypot(x - res.com[0], y - res.com[1]) < 0.1;
      return drag.current;
    }
    if (phase === "up") {
      drag.current = false;
      return;
    }
    const r = (v: number) => Math.round(v * 1000) / 1000;
    patch({ dx: r(Math.min(0.35, Math.max(-0.35, s.dx + (x - res.com[0])))), dz: r(Math.min(0.1, Math.max(-0.15, s.dz + (y - res.com[1])))) });
  };

  const legNames = LEG_NAMES.map((n) => t(`legs.${n}`)).join(", ");
  const rows = res.feet.map((f, i) => ({ leg: LEG_NAMES[i], x: f[0], z: f[1], fx: res.forces[i][0], fz: res.forces[i][1] }));

  return (
    <LabShell
      {...common}
      description={t("static.description")}
      controls={
        <>
          <ControlGroup title={t("common.ground")}>
            {(s.slope || common.variant === "playground") && <Slider label={t("static.slope")} value={s.slopeDeg} min={-40} max={40} step={1} unit="deg" onChange={(v) => set("slopeDeg", v)} />}
            {(s.frictionSlider || common.variant === "playground") && <Slider label={t("static.friction")} value={s.mu} min={0.05} max={1.5} step={0.01} unit="–" onChange={(v) => set("mu", v)} hint={t("static.maxSlopeHint", { value: f(Math.atan(s.mu) * DEG, 1) })} />}
          </ControlGroup>
          <ControlGroup title={t("static.comGroup")}>
            {(s.comDrag || common.variant === "playground") && (
              <>
                <Slider label={t("static.baseShiftX")} value={s.dx} min={-0.35} max={0.35} step={0.005} unit="m" onChange={(v) => set("dx", v)} />
                <Slider label={t("static.baseHeightChange")} value={s.dz} min={-0.15} max={0.1} step={0.005} unit="m" onChange={(v) => set("dz", v)} />
              </>
            )}
            <Toggle label={t("static.showCones")} checked={s.showCones} onChange={(v) => set("showCones", v)} />
          </ControlGroup>
        </>
      }
      viewport={
        <>
          <PlanarCanvas ref={canvas} bounds={{ x0: -0.75, x1: 0.75, y0: -0.45, y1: 0.7 }} onPointer={onPointer} ariaLabel={t("static.canvasAria")} />
          <BalanceCsv rows={rows} />
        </>
      }
      readouts={
        <div className="space-y-2">
          {!res.stable && <Callout tone="danger">{res.margin <= 0 ? t("static.calloutTips") : res.reachError > 0.01 ? t("static.calloutReach") : t("static.calloutSlip", { slope: f(s.slopeDeg, 0), max: f(res.maxSlope * DEG, 1) })}</Callout>}
          <Readouts
            items={[
              { label: t("static.comMargin"), value: res.margin * 100, unit: "cm", precision: 1, tone: res.margin > 0 ? "success" : "danger" },
              { label: t("static.maxSlope"), value: res.maxSlope * DEG, unit: "deg", precision: 1 },
              { label: t("static.stable"), value: res.stable ? t("common.yes") : t("common.no"), tone: res.stable ? "success" : "danger" },
              { label: t("static.qpStatus"), value: t(`static.qp.${res.status}`) },
              { label: t("static.frontForce"), value: Math.hypot(res.forces[0][0] + res.forces[1][0], res.forces[0][1] + res.forces[1][1]), unit: "N", precision: 1 },
              { label: t("static.hindForce"), value: Math.hypot(res.forces[2][0] + res.forces[3][0], res.forces[2][1] + res.forces[3][1]), unit: "N", precision: 1 },
              { label: t("static.weight"), value: res.mass * 9.81, unit: "N", precision: 1 },
              { label: t("static.comX"), value: res.com[0], unit: "m" },
            ]}
          />
        </div>
      }
      math={
        <div className="space-y-3">
          <Tex display>{"\\min_f \\|f\\|^2 \\quad \\text{s.t.}\\quad A f = w,\\quad |f_{t,i}| \\le \\mu f_{n,i},\\quad f_{n,i} \\ge 0"}</Tex>
          <div className="flex flex-wrap gap-6">
            <MatrixView M={res.A} label="A" precision={3} caption={t("static.captionA", { legs: legNames })} />
            <MatrixView M={res.wrench} label="w" suffix="\;\mathrm{N}" precision={2} caption={t("static.captionW")} />
            <MatrixView M={res.forces} label="f_i^\top" suffix="\;\mathrm{N}" precision={2} caption={t("common.groundForcePerFoot")} />
          </div>
          <Tex>{`\\text{${t("static.support")} } [${fmt(res.support[0])}, ${fmt(res.support[1])}]\\,\\mathrm{m},\\; x_{\\mathrm{CoM}} = ${fmt(res.com[0])}\\,\\mathrm{m},\\; \\alpha_{max} = \\arctan\\mu = ${fmt(res.maxSlope * DEG, 1)}^\\circ`}</Tex>
        </div>
      }
    />
  );
}
