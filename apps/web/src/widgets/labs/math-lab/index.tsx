"use client";
import { useMemo } from "react";
import { useT } from "@/shared/i18n";
import { useLabOutputs, useLabState, type LabProps, type LabShellCommon } from "@/shared/lab";
import { meta } from "./meta";
import { defaultsFor, normalizeMode, validate } from "./model";
import { EigenMode, GradientMode, JacobianMode, LstsqMode, SystemMode } from "./plane-modes";
import { BroadcastMode, InertiaMode, IntegratorsMode } from "./other-modes";

/**
 * Math Lab: the interactive figures of module 0. Linear systems and least squares, eigenvalues and the SVD,
 * gradients and Jacobians, integrators, centre of mass and inertia, NumPy broadcasting.
 */
export default function MathLab({ params, variant, onOutput }: LabProps) {
  const scope = typeof params.mode === "string" ? normalizeMode(params.mode) : "";
  const defaults = useMemo(() => defaultsFor(scope), [scope]);
  const lab = useLabState(defaults, params, { id: "math-lab", variant, scope, validate });
  const out = useLabOutputs(onOutput);
  const t = useT("math-lab");
  const { state: s } = lab;
  const shell: LabShellCommon = {
    labId: "math-lab",
    title: t("title"),
    variant,
    modes: meta.modes.map((id) => ({ id, label: t(`modes.${id}`) })),
    mode: s.mode,
    onModeChange: (m) => lab.set("mode", m),
    onReset: lab.reset,
    getShareUrl: lab.shareUrl,
  };
  const props = { shell, lab, out, variant };
  switch (s.mode) {
    case "lstsq":
      return <LstsqMode {...props} />;
    case "eigen":
      return <EigenMode {...props} />;
    case "gradient":
      return <GradientMode {...props} />;
    case "jacobian":
      return <JacobianMode {...props} />;
    case "integrators":
      return <IntegratorsMode {...props} />;
    case "inertia":
      return <InertiaMode {...props} />;
    case "broadcast":
      return <BroadcastMode {...props} />;
    default:
      return <SystemMode {...props} />;
  }
}
