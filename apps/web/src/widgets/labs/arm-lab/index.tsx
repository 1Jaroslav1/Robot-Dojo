"use client";
import { useMemo } from "react";
import { useT } from "@/shared/i18n";
import type { LabProps } from "@/shared/lab/contract";
import { useLabOutputs, useLabState, type LabShellCommon } from "@/shared/lab";
import { ARM_DEFAULTS, ARM_MODES, armParamsToState, makeChain, normalizeRobot, robotDefaults, robotsFor, validateArmState, type ArmMode, type ArmState, type RobotId } from "./model";
import { FkMode } from "./fk";
import { JacobianMode } from "./jacobian";
import { ManipulabilityMode } from "./manipulability";
import { IkDlsMode } from "./ik-dls";
import { RedundancyMode } from "./redundancy";
import { TrajectoryMode } from "./trajectory";
import { HeroMode } from "./hero";

/**
 * Arm Lab: 2R / 3R planar, UR5-like and Panda-like arms. Modes: forward kinematics + workspace,
 * Jacobian and velocities, manipulability ellipsoids + heatmap, pseudo-inverse vs DLS through a
 * singularity, redundancy with a task-priority stack, trajectory tracking, and the landing-page hero.
 * All kinematics from @robot-dojo/rd-core (kin).
 */
export default function ArmLab({ params, variant, onOutput }: LabProps) {
  const mapped = useMemo(() => armParamsToState(params), [params]);
  const lab = useLabState<ArmState>(ARM_DEFAULTS, mapped, { id: "arm-lab", variant, scope: String(params.hero === true ? "hero" : (params.mode ?? "")), validate: validateArmState });
  const out = useLabOutputs(onOutput);
  const t = useT("arm-lab");
  const modes = useMemo(() => ARM_MODES.map((m) => ({ id: m.id, label: t(`modes.${m.id}`) })), [t]);
  const { state: s, patch } = lab;
  const mode = s.mode as ArmMode;
  const robots = robotsFor(mode, params.robots);
  const robot: RobotId = robots.includes(s.robot as RobotId) ? (s.robot as RobotId) : robots[0];
  const lkey = robot === "2R" ? s.l2.join(",") : robot === "3R" ? s.l3.join(",") : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the link lengths are keyed by lkey, so a new array with the same values keeps the chain
  const chain = useMemo(() => makeChain(robot, s.l2, s.l3), [robot, lkey]);

  const onModeChange = (m: string) => {
    const allowed = robotsFor(m as ArmMode, params.robots);
    const r = normalizeRobot(s.robot);
    patch(r && allowed.includes(r) ? { mode: m } : { mode: m, ...robotDefaults(allowed[0], s.l2, s.l3) });
  };

  const shell: LabShellCommon = {
    labId: "arm-lab",
    title: t("title"),
    variant,
    modes,
    mode,
    onModeChange,
    onReset: lab.reset,
    getShareUrl: lab.shareUrl,
    seed: s.seed,
    onSeedChange: (seed) => patch({ seed }),
  };
  const props = { shell, lab, out, params, variant, chain, robot, robots };
  // sims restart when the robot or link lengths change
  const key = `${mode}:${robot}:${lkey}`;

  switch (mode) {
    case "hero":
      return <HeroMode key={key} {...props} />;
    case "jacobian":
      return <JacobianMode key={key} {...props} />;
    case "manipulability":
      return <ManipulabilityMode key={key} {...props} />;
    case "ik-dls":
      return <IkDlsMode key={`${key}:${s.ikLine.join(",")}`} {...props} />;
    case "redundancy":
      return <RedundancyMode key={key} {...props} />;
    case "trajectory":
      return <TrajectoryMode key={key} {...props} />;
    default:
      return <FkMode key={key} {...props} />;
  }
}
