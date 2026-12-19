import type { HTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

type Tone = "neutral" | "primary" | "success" | "danger" | "warning";
const tones: Record<Tone, string> = {
  neutral: "border-border text-muted-foreground",
  primary: "border-primary text-primary",
  success: "border-success text-success",
  danger: "border-danger text-danger",
  warning: "border-warning text-warning",
};

export function Badge({ tone = "neutral", className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", tones[tone], className)} {...rest} />;
}
