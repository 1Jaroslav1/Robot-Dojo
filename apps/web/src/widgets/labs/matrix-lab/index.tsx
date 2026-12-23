"use client";
import { useMemo } from "react";
import { useT } from "@/shared/i18n";
import { useLabOutputs, useLabState, type LabProps, type LabShellCommon } from "@/shared/lab";
import { meta } from "./meta";
import { defaultsFor, normalizeMode, validate } from "./model";
import { DeterminantMode, InverseMode, ProductMode } from "./modes";

/**
 * Matrix Lab: 2×2 matrices as maps of the plane. The product AB and why the order matters, the determinant
 * as signed area, the inverse and the condition number. Math: @robot-dojo/rd-core (kin).
 */
export default function MatrixLab({ params, variant, onOutput }: LabProps) {
  const scope = typeof params.mode === "string" ? normalizeMode(params.mode) : "";
  const defaults = useMemo(() => defaultsFor(scope), [scope]);
  const lab = useLabState(defaults, params, { id: "matrix-lab", variant, scope, validate });
  const out = useLabOutputs(onOutput);
  const t = useT("matrix-lab");
  const { state: s } = lab;
  const shell: LabShellCommon = {
    labId: "matrix-lab",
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
    case "determinant":
      return <DeterminantMode {...props} />;
    case "inverse":
      return <InverseMode {...props} />;
    default:
      return <ProductMode {...props} />;
  }
}
