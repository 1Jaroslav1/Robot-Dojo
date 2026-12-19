"use client";
import { useState } from "react";
import { useT } from "@/shared/i18n";
import { useLabOutputs, useLabState, type LabProps, type LabShellCommon } from "@/shared/lab";
import { meta } from "./meta";
import { DEFAULTS, normalizeMode, validate } from "./state";
import { StaticBalanceMode } from "./static-mode";
import { ContactsMode } from "./contacts-mode";
import { FallingMode } from "./falling-mode";
import { TrotMode } from "./trot-mode";

export default function LeggedLab({ params, variant, onOutput }: LabProps) {
  const scope = typeof params.mode === "string" ? normalizeMode(params.mode) : "";
  const api = useLabState(DEFAULTS, params, { id: "legged-lab", variant, scope, validate });
  const out = useLabOutputs(onOutput);
  const [epoch, setEpoch] = useState(0);
  const t = useT("legged-lab");
  const { state } = api;
  const common: LabShellCommon = {
    labId: "legged-lab",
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
  const key = `${state.mode}:${epoch}`;
  const props = { api, common, out };
  if (state.mode === "contacts") return <ContactsMode key={key} {...props} />;
  if (state.mode === "falling") return <FallingMode key={key} {...props} />;
  if (state.mode === "trot") return <TrotMode key={key} {...props} />;
  return <StaticBalanceMode key={key} {...props} />;
}
