"use client";
import { useEffect, useMemo } from "react";
import {
  det,
  eulerZYXRateMatrix,
  isRotationMatrix,
  mat3Mul,
  mulberry32,
  orthogonalityError,
  orthonormalize,
  quatToRotmat,
  rotX,
  rotY,
  rotZ,
  transpose,
} from "@robot-dojo/rd-core/src/kin";
import { Arrow, Callout, ControlGroup, FrameAxes, LabButton, LabShell, MatrixView, NumberField, Readouts, Scene3D, Select, Slider, Tex, Toggle, LAB_COLORS } from "@/shared/lab";
import { useT } from "@/shared/i18n";
import { useFmt } from "@/shared/lab";
import { RAD, fmt } from "@/shared/lab/latex";
import { flat3, rows3 } from "@/shared/lab/three/convert";
import { BodyBox, sceneHeight, type FrameModeProps } from "./shared";
import { cFromRep, eulerAxesXYZ, eulerAxesZYX, nearGimbalLock, repsFromC, repsFromParams, type RepMode } from "./model";

const EULER_AXIS_COLORS = LAB_COLORS.eulerAxes;

export function RepresentationsMode({ shell, lab, out, params, variant }: FrameModeProps) {
  const { state: s, patch } = lab;
  const t = useT("frame-lab");
  const f = useFmt();
  const mode = s.mode as RepMode;
  const C = useMemo(() => rows3(s.C), [s.C]);
  const M = useMemo(() => rows3(s.M), [s.M]);
  const reps = useMemo(() => repsFromC(C), [C]);
  const allowed = repsFromParams(params.representations);
  const gimbalButton = variant === "playground" || params.showGimbalLock === true || params.gimbalLockButton === true;

  /** Update the active representation's parameters and derive C (and keep the raw matrix in sync). */
  const setRep = (p: Partial<typeof s>) => {
    const next = { ...s, ...p };
    const Cn = cFromRep(mode, next);
    if (mode === "rotmat") {
      patch({ ...p, ...(isRotationMatrix(Cn, 1e-6) ? { C: flat3(Cn) } : {}) });
    } else patch({ ...p, C: flat3(Cn), M: flat3(Cn) });
  };

  const switchRep = (m: RepMode) => patch({ mode: m, ...repsFromC(C), M: s.C.slice() });

  const gimbal = () => {
    if (mode === "euler-xyz") setRep({ xyz: [s.xyz[0], 90, s.xyz[2]] });
    else if (mode === "euler-zyx") setRep({ zyx: [s.zyx[0], 90, s.zyx[2]] });
    else {
      const zyx = [reps.zyx[0], 90, reps.zyx[2]];
      const Cn = cFromRep("euler-zyx", { ...s, zyx });
      patch({ mode: "euler-zyx", ...repsFromC(Cn), zyx, C: flat3(Cn), M: flat3(Cn) });
    }
  };

  const random = () => {
    const rng = mulberry32(s.seed * 7919 + 17);
    const u = [rng(), rng(), rng()];
    // uniform random rotation (Shoemake)
    const q = [Math.sqrt(1 - u[0]) * Math.sin(2 * Math.PI * u[1]), Math.sqrt(1 - u[0]) * Math.cos(2 * Math.PI * u[1]), Math.sqrt(u[0]) * Math.sin(2 * Math.PI * u[2]), Math.sqrt(u[0]) * Math.cos(2 * Math.PI * u[2])];
    const Cn = quatToRotmat(q);
    patch({ ...repsFromC(Cn), C: flat3(Cn), M: flat3(Cn), seed: s.seed + 1 });
  };

  const Mvalid = mode === "rotmat" ? M : C;
  const detC = det(Mvalid);
  const orth = orthogonalityError(Mvalid);
  const q = reps.quat;
  const pitchZYX = mode === "euler-zyx" ? s.zyx[1] : reps.zyx[1];
  const lockZYX = mode === "euler-zyx" && nearGimbalLock(s.zyx[1]);
  const lockXYZ = mode === "euler-xyz" && nearGimbalLock(s.xyz[1]);
  const E = eulerZYXRateMatrix(reps.zyx.map((v) => v * RAD));

  useEffect(() => {
    out.emitAll({
      det_c: detC,
      orth_error: orth,
      quat_w: q[0],
      quat_x: q[1],
      quat_y: q[2],
      quat_z: q[3],
      yaw_deg: mode === "euler-zyx" ? s.zyx[0] : reps.zyx[0],
      pitch_deg: pitchZYX,
      roll_deg: mode === "euler-zyx" ? s.zyx[2] : reps.zyx[2],
      angle_deg: reps.aaAngle,
    });
  });

  const eulerAxes = mode === "euler-zyx" ? eulerAxesZYX(s.zyx) : mode === "euler-xyz" ? eulerAxesXYZ(s.xyz) : null;
  const aaAxis = mode === "angle-axis" || mode === "rotation-vector" || mode === "quaternion" ? reps.rv : null;

  const controls = (
    <>
      {variant === "lesson" && allowed.length > 1 && (
        <Select label={t("rep.representation")} value={mode} options={allowed.map((m) => ({ value: m, label: t(`modes.${m}`) }))} onChange={(m) => switchRep(m)} />
      )}
      {mode === "euler-zyx" && (
        <ControlGroup title={t("rep.zyxGroup")}>
          <Slider label={t("rep.yaw")} value={s.zyx[0]} min={-180} max={180} step={1} unit="deg" onChange={(v) => setRep({ zyx: [v, s.zyx[1], s.zyx[2]] })} />
          <Slider label={t("rep.pitch")} value={s.zyx[1]} min={-90} max={90} step={1} unit="deg" onChange={(v) => setRep({ zyx: [s.zyx[0], v, s.zyx[2]] })} />
          <Slider label={t("rep.roll")} value={s.zyx[2]} min={-180} max={180} step={1} unit="deg" onChange={(v) => setRep({ zyx: [s.zyx[0], s.zyx[1], v] })} />
        </ControlGroup>
      )}
      {mode === "euler-xyz" && (
        <ControlGroup title={t("rep.xyzGroup")}>
          <Slider label="x" value={s.xyz[0]} min={-180} max={180} step={1} unit="deg" onChange={(v) => setRep({ xyz: [v, s.xyz[1], s.xyz[2]] })} />
          <Slider label="y" value={s.xyz[1]} min={-90} max={90} step={1} unit="deg" onChange={(v) => setRep({ xyz: [s.xyz[0], v, s.xyz[2]] })} />
          <Slider label="z" value={s.xyz[2]} min={-180} max={180} step={1} unit="deg" onChange={(v) => setRep({ xyz: [s.xyz[0], s.xyz[1], v] })} />
        </ControlGroup>
      )}
      {mode === "angle-axis" && (
        <ControlGroup title={t("rep.aaGroup")}>
          <Slider label={t("rep.angleTheta")} value={s.aaAngle} min={0} max={180} step={1} unit="deg" onChange={(v) => setRep({ aaAngle: v })} />
          <Slider label={t("rep.azimuth")} value={s.aaAz} min={-180} max={180} step={1} unit="deg" onChange={(v) => setRep({ aaAz: v })} />
          <Slider label={t("rep.elevation")} value={s.aaEl} min={-90} max={90} step={1} unit="deg" onChange={(v) => setRep({ aaEl: v })} />
        </ControlGroup>
      )}
      {mode === "rotation-vector" && (
        <ControlGroup title={t("rep.rvGroup")}>
          {(["φx", "φy", "φz"] as const).map((l, i) => (
            <Slider key={l} label={l} value={s.rv[i]} min={-Math.PI} max={Math.PI} step={0.01} unit="rad" onChange={(v) => setRep({ rv: s.rv.map((x, j) => (j === i ? v : x)) })} />
          ))}
        </ControlGroup>
      )}
      {mode === "quaternion" && (
        <ControlGroup title={t("rep.quatGroup")}>
          {(["w", "x", "y", "z"] as const).map((l, i) => (
            <Slider key={l} label={l} value={s.quat[i]} min={-1} max={1} step={0.01} unit="–" onChange={(v) => setRep({ quat: s.quat.map((x, j) => (j === i ? v : x)) })} />
          ))}
          <LabButton onClick={() => setRep({ quat: s.quat.map((v) => -v) })} title={t("rep.flipTitle")}>
            {t("rep.flip")}
          </LabButton>
        </ControlGroup>
      )}
      {mode === "rotmat" && (
        <ControlGroup title={t("rep.rotmatGroup")}>
          <div className="grid grid-cols-3 gap-1">
            {s.M.map((v, i) => (
              <NumberField key={i} label={t("rep.entry", { row: Math.floor(i / 3) + 1, col: (i % 3) + 1 })} value={v} step={0.05} onChange={(x) => setRep({ M: s.M.map((y, j) => (j === i ? x : y)) })} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <LabButton onClick={() => patch({ M: flat3(orthonormalize(M)), C: flat3(orthonormalize(M)) })} title={t("rep.projectTitle")}>
              {t("rep.project")}
            </LabButton>
            <LabButton onClick={() => patch({ M: [1, 0, 0, 0, 1, 0, 0, 0, 1], C: [1, 0, 0, 0, 1, 0, 0, 0, 1] })}>{t("rep.identity")}</LabButton>
          </div>
          <Select label={t("rep.elemAxis")} value={s.rotAxis} options={[{ value: "x", label: "x" }, { value: "y", label: "y" }, { value: "z", label: "z" }]} onChange={(v) => patch({ rotAxis: v })} />
          <Slider label={t("rep.angle")} value={s.rotAngle} min={-180} max={180} step={5} unit="deg" onChange={(v) => patch({ rotAngle: v })} />
          <Select
            label={t("rep.compose")}
            value={s.rotSide}
            options={[
              { value: "world", label: t("rep.preMultiply") },
              { value: "body", label: t("rep.postMultiply") },
            ]}
            onChange={(v) => patch({ rotSide: v })}
          />
          <LabButton
            onClick={() => {
              const R = { x: rotX, y: rotY, z: rotZ }[s.rotAxis as "x" | "y" | "z"](s.rotAngle * RAD);
              const base = orthonormalize(M);
              const Cn = s.rotSide === "world" ? mat3Mul(R, base) : mat3Mul(base, R);
              patch({ M: flat3(Cn), C: flat3(Cn) });
            }}
          >
            {t("rep.apply", { axis: s.rotAxis, angle: f(s.rotAngle, 0) })}
          </LabButton>
        </ControlGroup>
      )}
      <div className="flex flex-wrap gap-2">
        {gimbalButton && (
          <LabButton onClick={gimbal} title={t("rep.gimbalTitle")}>
            {t("rep.gimbal")}
          </LabButton>
        )}
        <LabButton onClick={random} title={t("rep.randomTitle")}>
          {t("rep.random", { seed: s.seed })}
        </LabButton>
      </div>
      {(mode === "euler-zyx" || mode === "euler-xyz") && <Toggle label={t("rep.showEulerAxes")} checked={s.showEulerAxes} onChange={(v) => patch({ showEulerAxes: v })} />}
    </>
  );

  const lockText = lockZYX ? (
    <Callout tone="warning">
      {t("rep.lockZyx", { diff: f(s.zyx[0] - s.zyx[2], 0) })}
    </Callout>
  ) : lockXYZ ? (
    <Callout tone="warning">
      {t("rep.lockXyz", { sum: f(s.xyz[0] + s.xyz[2], 0) })}
    </Callout>
  ) : null;

  const viewport = (
    <>
      <Scene3D height={sceneHeight(variant)} cameraPosition={[1.15, -1.45, 0.95]} gridSection={0.5} zoom={variant === "playground"} ariaLabel={t("rep.sceneAria", { mode: t(`modes.${mode}`) })}>
        <FrameAxes C={Mvalid} size={0.7} label="B" axisLabels lineWidth={3} />
        <BodyBox C={Mvalid} color={LAB_COLORS.ghost} opacity={0.3} />
        {eulerAxes && s.showEulerAxes && eulerAxes.map((a, i) => <Arrow key={i} origin={[0, 0, 0]} vector={a} scale={0.5} color={EULER_AXIS_COLORS[i]} />)}
        {aaAxis && <Arrow origin={[0, 0, 0]} vector={aaAxis} scale={1 / Math.max(0.3, Math.hypot(...aaAxis))} color={LAB_COLORS.accent} />}
      </Scene3D>
      {(eulerAxes && s.showEulerAxes) || aaAxis ? (
        <p className="text-xs text-muted-foreground">
          {eulerAxes && s.showEulerAxes ? (
            <>
              {t("rep.arrows")} <span style={{ color: EULER_AXIS_COLORS[0] }}>{t("rep.first")}</span>, <span style={{ color: EULER_AXIS_COLORS[1] }}>{t("rep.second")}</span> {t("rep.and")} <span style={{ color: EULER_AXIS_COLORS[2] }}>{t("rep.third")}</span> {t("rep.axesSuffix")}{" "}
            </>
          ) : null}
          {aaAxis ? <span style={{ color: LAB_COLORS.accent }}>{t("rep.purple")}</span> : null}
        </p>
      ) : null}
      {lockText}
    </>
  );

  const readouts = (
    <Readouts
      items={[
        { label: "det C", value: detC, precision: 4, tone: Math.abs(detC - 1) > 1e-6 ? "danger" : "default" },
        { label: "‖CᵀC − I‖max", value: orth, precision: 4, tone: orth > 1e-6 ? "danger" : "default" },
        { label: t("rep.angleReadout"), value: reps.aaAngle, unit: "deg", precision: 1 },
        { label: "q", value: `(${q.map((v) => f(v, 3)).join("; ")})` },
        { label: "ZYX χ", value: `(${reps.zyx.map((v) => f(v, 1)).join("; ")})`, unit: "deg" },
        { label: t("rep.normSliders"), value: mode === "quaternion" ? Math.hypot(...s.quat) : 1, precision: 3 },
      ]}
    />
  );

  const CtC = mat3Mul(transpose(Mvalid), Mvalid);
  const math = (
    <div className="grid gap-x-6 gap-y-2 lg:grid-cols-2">
      <MatrixView M={Mvalid} label="C_{IB}" caption={t("rep.captionC")} />
      <div>
        <MatrixView M={CtC} label="C^{\top}C" />
        <Tex display>{`\\det C = ${fmt(detC, 6)}`}</Tex>
      </div>
      <div>
        <Tex display>{`q = (${q.map((v) => fmt(v, 4)).join(",\;")}),\\quad -q = (${q.map((v) => fmt(-v, 4)).join(",\;")})`}</Tex>
        <p className="text-xs text-muted-foreground">{t("rep.doubleCover")}</p>
      </div>
      <div>
        <Tex display>{`\\chi_{ZYX} = (${reps.zyx.map((v) => fmt(v, 1)).join(",\;")})^\\circ,\\quad \\chi_{XYZ} = (${reps.xyz.map((v) => fmt(v, 1)).join(",\;")})^\\circ`}</Tex>
        <Tex display>{`\\theta = ${fmt(reps.aaAngle, 2)}^\\circ,\; n = (${repsAxis(reps).join(",\;")}),\\quad \\varphi = \\theta n = (${reps.rv.map((v) => fmt(v, 3)).join(",\;")})\\,\\mathrm{rad}`}</Tex>
      </div>
      <div>
        <MatrixView M={E} label="E_{ZYX}(\chi)" caption={t("rep.captionE")} />
        <Tex display>{`\\det E = ${fmt(det(E), 4)}`}</Tex>
      </div>
    </div>
  );

  return <LabShell {...shell} controls={controls} viewport={viewport} readouts={readouts} math={math} description={t(`rep.describe.${mode}`)} />;
}

function repsAxis(reps: ReturnType<typeof repsFromC>): string[] {
  const n = Math.hypot(...reps.rv);
  return (n < 1e-9 ? [1, 0, 0] : reps.rv.map((v) => v / n)).map((v) => fmt(v, 3));
}
