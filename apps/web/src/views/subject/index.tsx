import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getSubject } from "@/shared/content/server/load";
import { routesFor } from "@/shared/config/routes";
import { Card } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { formatHours, formatPercent } from "@/shared/lib/format";
import { ModuleProgress, SubjectProgress, AssessmentStatus } from "@/widgets/progress-status";

export function SubjectView({ locale, subjectId }: { locale: Locale; subjectId: string }) {
  const { subject, modules, finalExam } = getSubject(subjectId, locale);
  const routes = routesFor(locale);
  const t = getT(locale, "learn");
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">{subject.title}</h1>
        <p className="max-w-3xl text-muted-foreground">{subject.source_course.summary}</p>
        <p className="text-sm text-muted-foreground">
          {t("basedOn", { eth: subject.source_course.eth_code, cross: subject.cross_check.join(", "), min: subject.estimated_hours.min, max: subject.estimated_hours.max })}
        </p>
        <div className="max-w-md">
          <SubjectProgress subjectId={subjectId} />
        </div>
      </header>
      <ol className="space-y-3">
        {modules.map(({ module: m, topics }) => {
          // Module 0 has its own page once it carries refresher topics, a test or a project; otherwise the diagnostic is the module.
          const hasPage = m.kind === "standard" || topics.length > 0 || Boolean(m.test) || Boolean(m.project);
          const href = hasPage ? routes.module(subjectId, m.slug) : routes.diagnostic(subjectId);
          return (
            <li key={m.id}>
              <Link href={href} className="block">
                <Card className="space-y-2 transition-colors hover:border-primary">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm tabular-nums text-muted-foreground">{t("moduleNumber", { number: m.number })}</span>
                    <h2 className="text-lg font-semibold">{m.title}</h2>
                    {m.estimated_hours !== null && <Badge>≈{formatHours(m.estimated_hours, locale)}</Badge>}
                    {m.kind === "diagnostic" && <Badge tone="primary">{t("diagnosticBadge")}</Badge>}
                    {m.diagnostic && <AssessmentStatus id={m.diagnostic.id} />}
                  </div>
                  {topics.length > 0 && (
                    <>
                      <p className="text-sm text-muted-foreground">{topics.map((tp) => tp.title).join(" · ")}</p>
                      <ModuleProgress moduleId={m.id} />
                    </>
                  )}
                </Card>
              </Link>
            </li>
          );
        })}
        <li>
          <Link href={routes.finalExam(subjectId)} className="block">
            <Card className="flex flex-wrap items-center gap-2 transition-colors hover:border-primary">
              <h2 className="text-lg font-semibold">{t("finalExam")}</h2>
              <Badge>{t("minutes", { count: finalExam.duration_minutes })}</Badge>
              <Badge>{t("passMark", { percent: formatPercent(finalExam.pass_threshold, locale) })}</Badge>
              <AssessmentStatus id={finalExam.id} />
            </Card>
          </Link>
        </li>
      </ol>
    </div>
  );
}
