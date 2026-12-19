"use client";
import { useMemo } from "react";
import { useT } from "@/shared/i18n";
import type { LabProps } from "@/shared/lab/contract";
import { useLabOutputs, useLabState, type LabShellCommon } from "@/shared/lab";
import { rows3 } from "@/shared/lab/three/convert";
import { FRAME_DEFAULTS, FRAME_MODES, frameParamsToState, framesFromParams, isRepMode, repsFromC, validateFrameState, type FrameState } from "./model";
import { RepresentationsMode } from "./representations";
import { SlerpMode } from "./slerp";
import { FrameTreeMode } from "./frame-tree";
import { AngularVelocityMode } from "./angular-velocity";

/**
 * Frame Lab: rotation representations (Euler ZYX/XYZ, angle–axis, rotation vector, quaternion,
 * rotation matrix) with gimbal lock and double cover, SLERP vs Euler interpolation, a frame tree with
 * homogeneous transforms, and angular-velocity integration drift. Math: @robot-dojo/rd-core (kin).
 */
export default function FrameLab({ params, variant, onOutput }: LabProps) {
  const nFrames = framesFromParams(params.frames).length;
  const mapped = useMemo(() => frameParamsToState(params), [params]);
  const validate = useMemo(() => validateFrameState(nFrames), [nFrames]);
  const lab = useLabState<FrameState>(FRAME_DEFAULTS, mapped, { id: "frame-lab", variant, scope: String(params.mode ?? ""), validate });
  const out = useLabOutputs(onOutput);
  const t = useT("frame-lab");
  const modes = useMemo(() => FRAME_MODES.map((m) => ({ id: m.id, label: t(`modes.${m.id}`) })), [t]);
  const { state: s, patch } = lab;

  const onModeChange = (m: string) => {
    if (isRepMode(m)) patch({ mode: m, ...repsFromC(rows3(s.C)), M: s.C.slice() });
    else patch({ mode: m });
  };

  const shell: LabShellCommon = {
    labId: "frame-lab",
    title: t("title"),
    variant,
    modes,
    mode: s.mode,
    onModeChange,
    onReset: lab.reset,
    getShareUrl: lab.shareUrl,
    seed: s.seed,
    onSeedChange: (seed) => patch({ seed }),
  };
  const props = { shell, lab, out, params, variant };

  switch (s.mode) {
    case "slerp":
      return <SlerpMode {...props} />;
    case "frame-tree":
      return <FrameTreeMode {...props} />;
    case "angular-velocity":
      return <AngularVelocityMode key={JSON.stringify(params.integrators ?? null)} {...props} />;
    default:
      return <RepresentationsMode {...props} />;
  }
}
