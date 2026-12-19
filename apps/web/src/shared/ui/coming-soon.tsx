"use client";
import { cn } from "@/shared/lib/cn";
import { useT } from "@/shared/i18n";

export function ComingSoon({ children, className }: { children?: React.ReactNode; className?: string }) {
  const t = useT("common");
  return (
    <div className={cn("rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground", className)}>
      <span className="font-medium text-foreground">{t("comingSoon")}</span> {children}
    </div>
  );
}
