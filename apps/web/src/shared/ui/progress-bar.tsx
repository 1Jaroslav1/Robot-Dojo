import { cn } from "@/shared/lib/cn";

export interface ProgressBarProps {
  value: number;
  max: number;
  label: string;
  /** replaces the "value/max" text next to the bar (and is read out as the value) */
  text?: string;
  className?: string;
}

export function ProgressBar({ value, max, label, text, className }: ProgressBarProps) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={text} className="h-2 min-w-12 flex-1 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground">
        {text ?? `${value}/${max}`}
      </span>
    </div>
  );
}
