"use client";
import { useT } from "@/shared/i18n";
import { useLabOutputs, useLabState, type LabProps, type LabShellCommon } from "@/shared/lab";
import { meta } from "./meta";
import { DEFAULTS, normalizeMode, tabsFromParams, validate } from "./model";
import { CrossMode, DotMode, SkewMode } from "./products";
import { JacobianMode, TorqueMode, VelocityMode } from "./applications";

/**
 * Vector Lab: dot product as a projection, cross product as an area and a direction, the skew-symmetric
 * matrix, and their robotics uses (point velocity, torque, a Jacobian column). Math: @robot-dojo/rd-core (kin).
 */
export default function VectorLab({ params, variant, onOutput }: LabProps) {
  const scope = typeof params.mode === "string" ? normalizeMode(params.mode) : "";
  const lab = useLabState(DEFAULTS, params, { id: "vector-lab", variant, scope, validate });
  const out = useLabOutputs(onOutput);
  const t = useT("vector-lab");
  const { state: s } = lab;
  // a lesson figure shows mode tabs only when it names them; the playground always shows every mode
  const tabs = tabsFromParams(params.tabs);
  const shell: LabShellCommon = {
    labId: "vector-lab",
    title: t("title"),
    variant,
    modes: (variant === "lesson" && tabs ? tabs : meta.modes).map((id) => ({ id, label: t(`modes.${id}`) })),
    showModeTabs: Boolean(tabs),
    mode: s.mode,
    onModeChange: (m) => lab.set("mode", m),
    onReset: lab.reset,
    getShareUrl: lab.shareUrl,
  };
  const props = { shell, lab, out, variant };
  switch (s.mode) {
    case "cross":
      return <CrossMode {...props} />;
    case "skew":
      return <SkewMode {...props} />;
    case "velocity":
      return <VelocityMode {...props} />;
    case "torque":
      return <TorqueMode {...props} />;
    case "jacobian":
      return <JacobianMode {...props} />;
    default:
      return <DotMode {...props} />;
  }
}
