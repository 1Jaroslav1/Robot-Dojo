"use client";
import { Component, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { labRegistry } from "@/widgets/labs";
import type { LabProps, WidgetId } from "@/shared/lab/contract";
import { useT, type TFunction } from "@/shared/i18n";

class LabBoundary extends Component<{ children: ReactNode; title: string; t: TFunction }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  render() {
    if (this.state.error)
      return (
        <div role="alert" className="rounded-lg border border-danger p-4 text-sm text-danger">
          {this.props.t("crashed", { title: this.props.title, error: this.state.error })}
        </div>
      );
    return this.props.children;
  }
}

/**
 * Lazy-loads a lab from the registry (src/widgets/labs) and renders it.
 * This is the only place the web shell touches lab implementations.
 */
export function LabHost({ id, params, variant, onOutput, className }: { id: WidgetId; params: Record<string, unknown>; variant: LabProps["variant"]; onOutput?: LabProps["onOutput"]; className?: string }) {
  const def = labRegistry[id];
  const t = useT("playground");
  const [Lab, setLab] = useState<ComponentType<LabProps> | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (!def) return;
    def
      .load()
      .then((m) => alive && setLab(() => m.default))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [def]);
  if (!def) return <p className="text-sm text-danger">{t("unknownLab", { id })}</p>;
  return (
    <div className={className} data-testid="lab" data-lab-id={id} data-variant={variant}>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t("loadFailed", { title: def.title, error })}
        </p>
      ) : Lab ? (
        <LabBoundary title={def.title} t={t}>
          <Lab params={params} variant={variant} onOutput={onOutput} />
        </LabBoundary>
      ) : (
        <div className="flex h-48 items-center justify-center rounded-lg border border-border bg-muted text-sm text-muted-foreground" role="status">
          {t("loading", { title: def.title })}
        </div>
      )}
    </div>
  );
}
