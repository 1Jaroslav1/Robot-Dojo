"use client";
import { useState } from "react";
import { useT } from "@/shared/i18n";
import { useLabOutputs, useLabState, type LabProps, type LabShellCommon } from "@/shared/lab";
import { meta } from "./meta";
import { DEFAULTS, normalizeMode, validate } from "./state";
import { ChainMode } from "./chain-mode";
import { IntegratorsMode } from "./integrators-mode";
import { FreeBodyMode } from "./free-body-mode";

export default function DynamicsLab({ params, variant, onOutput }: LabProps) {
  const scope = typeof params.mode === "string" ? normalizeMode(params.mode) : "";
  const api = useLabState(DEFAULTS, params, { id: "dynamics-lab", variant, scope, validate });
  const out = useLabOutputs(onOutput);
  const [epoch, setEpoch] = useState(0);
  const { state } = api;
  const t = useT("dynamics-lab");

  const common: LabShellCommon = {
    labId: "dynamics-lab",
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
  const restart = () => setEpoch((e) => e + 1);
  const key = `${state.mode}:${epoch}`;
  const props = { api, common, out, restart };

  if (state.mode === "integrators") return <IntegratorsMode key={key} {...props} />;
  if (state.mode === "free-body") return <FreeBodyMode key={key} {...props} />;
  return <ChainMode key={key} {...props} />;
}
