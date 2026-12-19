"use client";
import { useState } from "react";
import { useT } from "@/shared/i18n";
import { useLabOutputs, useLabState, type LabProps, type LabShellCommon } from "@/shared/lab";
import { meta } from "./meta";
import { DEFAULTS, normalizeMode, validate } from "./state";
import { ControlView } from "./control-view";

export default function ControlLab({ params, variant, onOutput }: LabProps) {
  const contentMode = typeof params.mode === "string" ? params.mode : typeof params.controller === "string" ? params.controller : "";
  const scope = contentMode ? normalizeMode(contentMode) : "";
  const merged = !params.mode && contentMode ? { ...params, mode: contentMode } : params;
  const api = useLabState(DEFAULTS, merged, { id: "control-lab", variant, scope, validate });
  const out = useLabOutputs(onOutput);
  const [epoch, setEpoch] = useState(0);
  const t = useT("control-lab");
  const { state } = api;
  const common: LabShellCommon = {
    labId: "control-lab",
    title: t("title"),
    variant,
    modes: meta.modes.map((id) => ({ id, label: t(`modes.${id}`) })),
    mode: state.mode,
    onModeChange: (m) => api.set("mode", m),
    onReset: () => {
      api.reset();
      setEpoch((e) => e + 1);
    },
    getShareUrl: api.shareUrl,
    seed: state.seed,
    onSeedChange: (s) => api.set("seed", s),
  };
  return <ControlView key={`${state.mode}:${epoch}`} api={api} common={common} out={out} />;
}
