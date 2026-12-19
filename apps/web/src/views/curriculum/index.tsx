import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getContent } from "@/shared/content/server/load";
import { routesFor } from "@/shared/config/routes";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { SubjectProgress } from "@/widgets/progress-status";

const PRIORITY_TONE = { P0: "danger", P1: "primary", P2: "neutral" } as const;

export function CurriculumView({ locale }: { locale: Locale }) {
  const { curriculum } = getContent(locale);
  const routes = routesFor(locale);
  const t = getT(locale, "curriculum");
  const orderPos = new Map(curriculum.recommended_order.map((id, i) => [id, i + 1]));
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="max-w-3xl text-muted-foreground">{t("goal", { goal: curriculum.global_success_criterion })}</p>
      </header>
      <dl className="grid gap-2 text-sm sm:grid-cols-3">
        {curriculum.priorities.map((p) => (
          <div key={p.id} className="flex gap-2">
            <dt>
              <Badge tone={PRIORITY_TONE[p.id]}>{p.id}</Badge>
            </dt>
            <dd className="text-muted-foreground">{p.meaning}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="order-h" className="space-y-1 text-sm">
        <h2 id="order-h" className="font-semibold">
          {t("recommendedOrder")}
        </h2>
        <p className="text-muted-foreground">
          {curriculum.recommended_order.map((id) => curriculum.subjects.find((s) => s.id === id)?.number ?? id).join(" → ")}. {curriculum.order_notes.join(" ")}
        </p>
      </section>
      <ul className="grid gap-4 md:grid-cols-2" data-testid="subject-list">
        {curriculum.subjects.map((s) => {
          const active = s.status === "active";
          const body = (
            <Card className={active ? "h-full transition-colors hover:border-primary" : "h-full opacity-75"}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm tabular-nums text-muted-foreground">#{s.number}</span>
                <h2 className="text-lg font-semibold">{s.title}</h2>
                <Badge tone={PRIORITY_TONE[s.priority]}>{s.priority}</Badge>
                {!active && <Badge>{t("comingSoon")}</Badge>}
                {orderPos.has(s.id) && <Badge>{t("step", { n: orderPos.get(s.id)! })}</Badge>}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                ETH {s.eth.code}
                {s.eth.title ? ` ${s.eth.title}` : ""} · MIT {s.mit.join(", ")}
              </p>
              <p className="mt-2 text-sm">{s.success_criteria}</p>
              {active && (
                <div className="mt-3">
                  <SubjectProgress subjectId={s.id} />
                </div>
              )}
            </Card>
          );
          return (
            <li key={s.id} data-subject={s.id} data-status={s.status}>
              {active ? (
                <Link href={routes.subject(s.id)} className="block h-full">
                  {body}
                </Link>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
