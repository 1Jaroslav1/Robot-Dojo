"use client";
import { useCourse } from "@/entities/course";
import { useHydrated, refSatisfied, criterionMet, useProgressData } from "@/entities/progress";
import { cn } from "@/shared/lib/cn";
import { useT, type TFunction } from "@/shared/i18n";

const REF_KINDS = new Set(["task", "quiz", "widget", "project", "test", "exam"]);

function refText(ref: string, t: TFunction): string {
  const [kind, id] = [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)];
  const tail = id.split(".").pop() ?? id;
  return `${REF_KINDS.has(kind) ? t(`acceptance.refs.${kind}`) : kind} ${kind === "widget" ? "" : tail}`.trim();
}

export function AcceptanceChecklist({ criteria }: { criteria: { id: string; text: string; verified_by: string[] }[] }) {
  const idx = useCourse();
  const t = useT("lesson");
  const hydrated = useHydrated();
  const p = useProgressData();
  return (
    <ul className="space-y-2" data-testid="ac-checklist">
      {criteria.map((ac) => {
        const met = hydrated && criterionMet(p, ac.verified_by, idx);
        return (
          <li key={ac.id} className="flex items-start gap-3 rounded-lg border border-border p-3" data-testid="ac-item" data-met={met ? "true" : "false"}>
            <span
              aria-hidden
              className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs", met ? "border-success bg-success text-success-foreground" : "border-border")}
            >
              {met ? "✓" : ""}
            </span>
            <div>
              <p className="text-sm">
                <span className="sr-only">{met ? t("acceptance.met") : t("acceptance.notMet")}</span>
                {ac.text}
              </p>
              <p className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                {ac.verified_by.map((r) => (
                  <span key={r} className={cn(hydrated && refSatisfied(p, r, idx) && "text-success")}>
                    {hydrated && refSatisfied(p, r, idx) ? "✓ " : "○ "}
                    {refText(r, t)}
                  </span>
                ))}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
