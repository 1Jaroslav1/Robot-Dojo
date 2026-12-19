"use client";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { useT } from "@/shared/i18n";
import { useFmt } from "../format";
import { fmtPlain } from "../latex";

const inputBase =
  "rounded-md border border-border bg-background px-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50";

export interface SliderProps {
  label: ReactNode;
  /** Plain-text label for the number box / screen readers when `label` is not a string. */
  ariaLabel?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Unit shown after the number ("deg", "m", "rad/s"); always give one for physical quantities. */
  unit?: string;
  onChange: (v: number) => void;
  disabled?: boolean;
  /** Decimals shown in the number box (default from step). */
  precision?: number;
  className?: string;
  /** Extra hint under the slider. */
  hint?: ReactNode;
}

function decimalsOf(step: number): number {
  const s = String(step);
  return s.includes("e-") ? Number(s.split("e-")[1]) : (s.split(".")[1]?.length ?? 0);
}

/** Labelled range slider + number input + unit. Arrow keys / PageUp/PageDown work on the range. */
export function Slider({ label, ariaLabel, value, min, max, step = 0.01, unit, onChange, disabled, precision, className, hint }: SliderProps) {
  const id = useId();
  const digits = precision ?? Math.min(6, decimalsOf(step));
  const t = useT("labkit");
  const f = useFmt();
  // draft text while the number box is focused; otherwise it shows the value
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? f(value, digits);
  const plain = ariaLabel ?? (typeof label === "string" ? label : undefined);
  const commit = (raw: string) => {
    const v = Number(raw.replace(",", "."));
    if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
  };
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-foreground">
          {label}
        </label>
        <span className="flex shrink-0 items-center gap-1">
          <input
            type="text"
            inputMode="decimal"
            aria-label={`${plain ?? t("controls.value")}${unit ? ` (${unit})` : ""}`}
            className={cn(inputBase, "h-7 w-20 text-right tabular-nums")}
            value={text}
            disabled={disabled}
            onFocus={() => setDraft(text)}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={(e) => {
              setDraft(null);
              commit(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
            }}
          />
          {unit && <span className="w-10 text-xs text-muted-foreground">{unit}</span>}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        disabled={disabled}
        aria-valuetext={`${f(value, digits)}${unit ? ` ${unit}` : ""}`}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--primary)]"
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export function Select<T extends string>({ label, value, options, onChange, disabled, className }: { label: ReactNode; value: T; options: ReadonlyArray<SelectOption<T> | T>; onChange: (v: T) => void; disabled?: boolean; className?: string }) {
  const id = useId();
  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={id} className="block text-xs font-medium">
        {label}
      </label>
      <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as T)} className={cn(inputBase, "h-8 w-full")}>
        {options.map((o) => {
          const opt = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          );
        })}
      </select>
    </div>
  );
}

/** Switch-style checkbox. */
export function Toggle({ label, checked, onChange, disabled, hint, className }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn("space-y-0.5", className)}>
      <label htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm">
        <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
        <span>{label}</span>
      </label>
      {hint && <p className="pl-6 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Small labelled number box (no slider), e.g. matrix entries. */
export function NumberField({ label, value, onChange, step = 0.1, unit, className, precision = 3 }: { label: string; value: number; onChange: (v: number) => void; step?: number; unit?: string; className?: string; precision?: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? fmtPlain(value, precision);
  return (
    <input
      type="number"
      step={step}
      aria-label={unit ? `${label} (${unit})` : label}
      title={label}
      className={cn(inputBase, "h-8 w-full tabular-nums", className)}
      value={text}
      onFocus={() => setDraft(text)}
      onBlur={() => setDraft(null)}
      onChange={(e) => {
        setDraft(e.target.value);
        const v = Number(e.target.value);
        if (e.target.value !== "" && Number.isFinite(v)) onChange(v);
      }}
    />
  );
}

/** Compact button used inside lab control panels. */
export function LabButton({ children, onClick, pressed, disabled, title, className, variant = "secondary" }: { children: ReactNode; onClick: () => void; pressed?: boolean; disabled?: boolean; title?: string; className?: string; variant?: "secondary" | "primary" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-pressed={pressed}
      className={cn(
        "inline-flex h-8 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" || pressed ? "bg-primary text-primary-foreground hover:opacity-90" : "border border-border bg-card text-foreground hover:bg-muted",
        className,
      )}
    >
      {children}
    </button>
  );
}

export interface ReadoutItem {
  label: ReactNode;
  value: number | string;
  unit?: string;
  precision?: number;
  /** Visual emphasis (e.g. singular, diverged). */
  tone?: "default" | "warning" | "danger" | "success";
}

/** Grid of live numbers with units. */
export function Readouts({ items, className }: { items: ReadoutItem[]; className?: string }) {
  const f = useFmt();
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3", className)}>
      {items.map((it, i) => (
        <div key={i} className="flex items-baseline justify-between gap-2 border-b border-border/60 py-0.5">
          <dt className="text-xs text-muted-foreground">{it.label}</dt>
          <dd
            className={cn(
              "tabular-nums",
              it.tone === "warning" && "text-warning",
              it.tone === "danger" && "text-danger",
              it.tone === "success" && "text-success",
            )}
          >
            {typeof it.value === "number" ? f(it.value, it.precision ?? 3) : it.value}
            {it.unit && <span className="ml-1 text-xs text-muted-foreground">{it.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Titled group inside a controls panel. */
export function ControlGroup({ title, children, className }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cn("space-y-3", className)}>
      {title && <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</legend>}
      {children}
    </fieldset>
  );
}

/** Callout for lab hints (e.g. "gimbal lock"). */
export function Callout({ tone = "info", children }: { tone?: "info" | "warning" | "danger"; children: ReactNode }) {
  return (
    <div
      role="status"
      className={cn(
        "rounded-md border px-3 py-2 text-sm",
        tone === "info" && "border-border bg-accent",
        tone === "warning" && "border-warning/50 bg-warning/10",
        tone === "danger" && "border-danger/50 bg-danger/10",
      )}
    >
      {children}
    </div>
  );
}
