"use client";
import type { ReactNode } from "react";
import type { Chain } from "@robot-dojo/rd-core/src/kin";
import { useT, type TFunction } from "@/shared/i18n";
import { ControlGroup, Scene3D, Select, Slider, type LabShellCommon, type LabStateApi, type OutputEmitter } from "@/shared/lab";
import { DEG } from "@/shared/lab/latex";
import { ROBOTS, isPlanar, reachOf, robotDefaults, type ArmState, type RobotId } from "./model";

export interface ArmModeProps {
  shell: LabShellCommon;
  lab: LabStateApi<ArmState>;
  out: OutputEmitter;
  params: Record<string, unknown>;
  variant: "lesson" | "playground";
  chain: Chain;
  robot: RobotId;
  /** Robots offered in this mode. */
  robots: RobotId[];
}

export const sceneHeight = (variant: "lesson" | "playground") => (variant === "playground" ? 460 : 340);

/** Scene framed for the robot: 2D top view for planar arms (unless 3D chosen), 3D otherwise. */
export function ArmScene({ robot, s, variant, children, ariaLabel, frameloop, extent, target }: { robot: RobotId; s: ArmState; variant: "lesson" | "playground"; children: ReactNode; ariaLabel: string; frameloop?: "demand" | "always"; extent?: number; target?: [number, number, number] }) {
  const reach = reachOf(robot, s.l2, s.l3);
  const planar = isPlanar(robot);
  const view = planar && s.view === "2d" ? "2d" : "3d";
  const spatialCam: Record<string, [number, number, number]> = { ur5: [1.4, -1.6, 1.1], "7dof": [1.7, -1.9, 1.4] };
  return (
    <Scene3D
      view={view}
      height={sceneHeight(variant)}
      extent={extent ?? reach * 1.12}
      target={target ?? (planar ? [0, 0, 0] : [0, 0, robot === "ur5" ? 0.3 : 0.45])}
      cameraPosition={planar ? [reach * 0.5, -reach * 1.8, reach * 1.3] : spatialCam[robot]}
      gridCell={0.1}
      gridSection={planar ? 1 : 0.5}
      zoom={variant === "playground"}
      frameloop={frameloop}
      ariaLabel={ariaLabel}
    >
      {children}
    </Scene3D>
  );
}

/** Robot picker, planar link lengths and 2D/3D view. Changing robot loads its defaults. */
export function RobotControls({ lab, robot, robots, lengths = true }: { lab: LabStateApi<ArmState>; robot: RobotId; robots: RobotId[]; lengths?: boolean }) {
  const { state: s, patch } = lab;
  const planar = isPlanar(robot);
  const t = useT("arm-lab");
  return (
    <ControlGroup title={t("common.robot")}>
      {robots.length > 1 && <Select label={t("common.robot")} value={robot} options={ROBOTS.filter((r) => robots.includes(r.value)).map((r) => ({ value: r.value, label: robotLabel(r.value, t) }))} onChange={(r) => patch(robotDefaults(r, s.l2, s.l3))} />}
      {planar && (
        <Select
          label={t("common.view")}
          value={s.view}
          options={[
            { value: "2d", label: t("common.view2d") },
            { value: "3d", label: t("common.view3d") },
          ]}
          onChange={(v) => patch({ view: v })}
        />
      )}
      {planar && lengths && (
        <div className="grid grid-cols-1 gap-2">
          {(robot === "2R" ? s.l2 : s.l3).map((l, i) => (
            <Slider
              key={i}
              label={t("common.linkLength", { i: i + 1 })}
              value={l}
              min={0.2}
              max={1.5}
              step={0.01}
              unit="m"
              onChange={(v) => (robot === "2R" ? patch({ l2: s.l2.map((x, j) => (j === i ? v : x)) }) : patch({ l3: s.l3.map((x, j) => (j === i ? v : x)) }))}
            />
          ))}
        </div>
      )}
    </ControlGroup>
  );
}

/** One slider per joint (deg), limited by the chain's joint limits (shown within ±180°). */
export function JointSliders({ chain, q, onChange, title }: { chain: Chain; q: number[]; onChange: (q: number[]) => void; title?: string }) {
  const t = useT("arm-lab");
  return (
    <ControlGroup title={title ?? t("common.jointAngles")}>
      {chain.joints.map((j, i) => {
        const lo = Math.max(-180, Number.isFinite(j.limit?.lower) ? (j.limit!.lower as number) * DEG : -180);
        const hi = Math.min(180, Number.isFinite(j.limit?.upper) ? (j.limit!.upper as number) * DEG : 180);
        return <Slider key={i} label={`q${i + 1}`} ariaLabel={t("common.jointAngleAria", { i: i + 1 })} value={q[i] * DEG} min={Math.floor(lo)} max={Math.ceil(hi)} step={1} unit="deg" onChange={(v) => onChange(q.map((x, k) => (k === i ? v / DEG : x)))} />;
      })}
    </ControlGroup>
  );
}

/** Localized robot name (pass the "arm-lab" translator); falls back to the English label in model.ts. */
export function robotLabel(robot: RobotId, t?: TFunction): string {
  const en = ROBOTS.find((r) => r.value === robot)?.label ?? robot;
  return t ? t(`robots.${robot}`) : en;
}
