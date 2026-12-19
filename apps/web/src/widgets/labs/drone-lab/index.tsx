"use client";
import { useState } from "react";
import { useT } from "@/shared/i18n";
import { useLabOutputs, useLabState, type LabProps, type LabShellCommon } from "@/shared/lab";
import { meta } from "./meta";
import { DEFAULTS, normalizeMode, validate } from "./state";
import { DroneView } from "./drone-view";

export default function DroneLab({ params, variant, onOutput }: LabProps) {
  const gates = typeof params.gates === "number" ? params.gates : 0;
  const scope = typeof params.mode === "string" ? normalizeMode(params.mode, gates) : "";
  const api = useLabState(DEFAULTS, params, { id: "drone-lab", variant, scope, validate });
  const out = useLabOutputs(onOutput);
  const t = useT("drone-lab");
  const [epoch, setEpoch] = useState(0);
  const { state } = api;
  const common: LabShellCommon = {
    labId: "drone-lab",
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
  return <DroneView key={`${state.mode}:${epoch}`} api={api} common={common} out={out} />;
}
