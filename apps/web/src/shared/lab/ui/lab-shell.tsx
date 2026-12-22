"use client";
import { useCallback, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { toCsv, type CsvColumn } from "../csv";
import { LabShellContext, type CsvSource, type LabShellContextValue } from "./lab-shell-context";

export interface LabMode {
  id: string;
  label: string;
}

/** Props every lab passes through unchanged (build them once, spread into each mode's LabShell). */
export interface LabShellCommon {
  /** Lab id, used for file names ("frame-lab"). */
  labId: string;
  title: string;
  variant: "lesson" | "playground";
  /** Mode tabs. Shown in the playground; in lessons only when `showModeTabs` is set. */
  modes?: LabMode[];
  mode?: string;
  onModeChange?: (mode: string) => void;
  showModeTabs?: boolean;
  onReset: () => void;
  /** Returns the absolute share URL (useLabState().shareUrl). */
  getShareUrl?: () => string;
  /** Seed for reproducible randomness; omit to hide the seed box. */
  seed?: number;
  onSeedChange?: (seed: number) => void;
  /** "full" (default): everything; "none": viewport only (landing-page hero). */
  chrome?: "full" | "none";
}

export interface LabShellProps extends LabShellCommon {
  /** Controls panel (sliders, selects, toggles). */
  controls?: ReactNode;
  /** 3D/2D view. */
  viewport?: ReactNode;
  /** Live numbers under the viewport. */
  readouts?: ReactNode;
  /** Plots area. */
  plots?: ReactNode;
  /** "Show the math" panel content (live matrices). */
  math?: ReactNode;
  /** Extra toolbar buttons (e.g. Play/Pause). */
  actions?: ReactNode;
  /** Mode-specific hint shown under the title. */
  description?: ReactNode;
  /** Open the math panel initially (default: playground yes, lesson no). */
  mathOpen?: boolean;
  /** Data for Export CSV, for a lab with no plot. Read when the button is pressed. */
  csv?: () => CsvColumn[];
  className?: string;
}

const toolBtn =
  "inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Common frame for every lab: title, mode tabs, toolbar (Reset, Share, Seed, Export CSV), controls,
 * viewport, readouts, plots and a collapsible "show the math" panel. Lesson variant is compact
 * (stacked), playground is two-column. Provides the CSV registry used by Plot / useCsvSource.
 */
export function LabShell(props: LabShellProps) {
  const { labId, title, variant, modes = [], mode, onModeChange, showModeTabs, onReset, getShareUrl, seed, onSeedChange, chrome = "full" } = props;
  const { controls, viewport, readouts, plots, math, actions, description, className, csv } = props;
  const [mathOpen, setMathOpen] = useState(props.mathOpen ?? variant === "playground");
  const [status, setStatus] = useState("");
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const sources = useRef(new Map<string, CsvSource>());
  const [csvCount, setCsvCount] = useState(0);
  const mathId = useId();
  const tabsId = useId();
  const t = useT("labkit");

  const ctx = useMemo<LabShellContextValue>(
    () => ({
      variant,
      registerCsv: (id, src) => {
        if (src) sources.current.set(id, src);
        else sources.current.delete(id);
        setCsvCount(sources.current.size);
      },
    }),
    [variant],
  );

  const flash = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus((s) => (s === msg ? "" : s)), 2500);
  };

  const share = useCallback(async () => {
    const url = getShareUrl?.() ?? window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setFallbackUrl(null);
      flash(t("shell.linkCopied"));
    } catch {
      setFallbackUrl(url);
      flash(t("shell.copyBelow"));
    }
  }, [getShareUrl, t]);

  const exportCsv = useCallback(() => {
    const cols: CsvColumn[] = [];
    const many = sources.current.size > 1;
    for (const src of sources.current.values()) for (const c of src.get()) cols.push({ name: many ? `${src.label}: ${c.name}` : c.name, values: c.values });
    if (csv) cols.push(...csv());
    if (!cols.length) return;
    const blob = new Blob([toCsv(cols)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${labId}${mode ? `-${mode}` : ""}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    flash(t("shell.csvDownloaded"));
  }, [labId, mode, t, csv]);

  const tabsVisible = modes.length > 1 && onModeChange && (variant === "playground" || showModeTabs);
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!tabsVisible) return;
    const i = modes.findIndex((m) => m.id === mode);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? modes.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const m = modes[(next + modes.length) % modes.length];
    onModeChange?.(m.id);
    requestAnimationFrame(() => document.getElementById(`${tabsId}-${m.id}`)?.focus());
  };

  if (chrome === "none") {
    return (
      <LabShellContext.Provider value={ctx}>
        <section aria-label={title} className={cn("relative", className)} data-lab={labId}>
          {viewport}
          {readouts}
        </section>
      </LabShellContext.Provider>
    );
  }

  const playground = variant === "playground";
  const activeLabel = modes.find((m) => m.id === mode)?.label;

  return (
    <LabShellContext.Provider value={ctx}>
      <section aria-label={`${title}${activeLabel ? ` — ${activeLabel}` : ""}`} className={cn("rounded-lg border border-border bg-card text-foreground", className)} data-lab={labId} data-mode={mode}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
          <div className="min-w-0">
            <h2 className={cn("font-semibold", playground ? "text-base" : "text-sm")}>
              {title}
              {activeLabel && !tabsVisible && <span className="ml-2 font-normal text-muted-foreground">{activeLabel}</span>}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label={t("shell.toolbar", { title })}>
            {actions}
            <button type="button" className={toolBtn} onClick={onReset} title={t("shell.resetTitle")}>
              {t("shell.reset")}
            </button>
            <button type="button" className={toolBtn} onClick={() => void share()} title={t("shell.shareTitle")}>
              {t("shell.share")}
            </button>
            {seed !== undefined && onSeedChange && (
              <label className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-card px-2 text-xs">
                <span>{t("shell.seed")}</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={seed}
                  onChange={(e) => {
                    const v = Math.floor(Number(e.target.value));
                    if (Number.isFinite(v) && v >= 0) onSeedChange(v);
                  }}
                  className="h-6 w-16 rounded border border-border bg-background px-1 text-right tabular-nums"
                  aria-label={t("shell.seedAria")}
                />
              </label>
            )}
            {(csvCount > 0 || csv) && (
              <button type="button" className={toolBtn} onClick={exportCsv} title={t("shell.exportCsvTitle")}>
                {t("shell.exportCsv")}
              </button>
            )}
          </div>
        </header>

        {(status || fallbackUrl) && (
          <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-xs text-muted-foreground">
            <span>{status}</span>
            {fallbackUrl && <input readOnly value={fallbackUrl} onFocus={(e) => e.currentTarget.select()} aria-label={t("shell.shareLink")} className="h-6 flex-1 rounded border border-border bg-background px-1" />}
          </div>
        )}

        {tabsVisible && (
          <div role="tablist" aria-label={t("shell.modes", { title })} className="flex gap-1 overflow-x-auto border-b border-border px-2 py-1.5" onKeyDown={onTabKey}>
            {modes.map((m) => {
              const sel = m.id === mode;
              return (
                <button
                  key={m.id}
                  id={`${tabsId}-${m.id}`}
                  type="button"
                  role="tab"
                  aria-selected={sel}
                  tabIndex={sel ? 0 : -1}
                  onClick={() => onModeChange?.(m.id)}
                  className={cn("whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium", sel ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        )}

        <div role={tabsVisible ? "tabpanel" : undefined} className={cn("gap-4 p-3", playground ? "grid md:grid-cols-[18rem_minmax(0,1fr)]" : "flex flex-col")}>
          {description && <div className={cn("text-sm text-muted-foreground", playground && "md:col-span-2")}>{description}</div>}
          {playground && controls && <aside aria-label={t("shell.controls")} className="space-y-4 md:max-h-[44rem] md:overflow-y-auto md:pr-1">{controls}</aside>}
          <div className="min-w-0 space-y-3">
            {viewport}
            {readouts}
            {!playground && controls && (
              <div aria-label={t("shell.controls")} role="group" className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {controls}
              </div>
            )}
            {plots && <div className="space-y-3">{plots}</div>}
          </div>
        </div>

        {math && (
          <div className="border-t border-border">
            <button type="button" aria-expanded={mathOpen} aria-controls={mathId} onClick={() => setMathOpen((o) => !o)} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm font-medium hover:bg-muted">
              <span>{t("shell.showMath")}</span>
              <span aria-hidden>{mathOpen ? "−" : "+"}</span>
            </button>
            <div id={mathId} hidden={!mathOpen} className="space-y-3 overflow-x-auto px-3 pb-3 text-sm">
              {mathOpen && math}
            </div>
          </div>
        )}

        <div aria-live="polite" className="sr-only">
          {status}
        </div>
      </section>
    </LabShellContext.Provider>
  );
}
