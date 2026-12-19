import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getModule, getSubject } from "@/shared/content/server/load";
import { routesFor } from "@/shared/config/routes";
import { Card } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { formatHours, formatMinutes, formatPercent } from "@/shared/lib/format";
import { ModuleProgress, TopicStatus, AssessmentStatus, ProjectStatus } from "@/widgets/progress-status";

/**
 * Module outline. Module 0 (kind "diagnostic") shows the diagnostic first, then its refresher
 * topics (ordinary lesson pages), the Module 0 test and the optional project.
 */
export function ModuleView({ locale, subjectId, moduleSlug }: { locale: Locale; subjectId: string; moduleSlug: string }) {
  const subject = getSubject(subjectId, locale);
  const { module: m, topics } = getModule(subjectId, moduleSlug, locale);
  const routes = routesFor(locale);
  const t = getT(locale, "learn");
  const tl = getT(locale, "common");
  const isM0 = m.kind === "diagnostic";
  return (
    <div className="space-y-8" data-testid="module" data-module-kind={m.kind}>
      <nav aria-label={tl("breadcrumb")} className="text-sm text-muted-foreground">
        <Link href={routes.subject(subjectId)} className="hover:underline">
          {subject.subject.title}
        </Link>
      </nav>
      <header className="space-y-3">
        <p className="text-sm text-muted-foreground">{t("moduleNumber", { number: m.number })}</p>
        <h1 className="text-3xl font-bold tracking-tight">{m.title}</h1>
        {m.estimated_hours !== null && <p className="text-sm text-muted-foreground">≈{formatHours(m.estimated_hours, locale)}</p>}
        {topics.length > 0 && (
          <div className="max-w-md">
            <ModuleProgress moduleId={m.id} />
          </div>
        )}
      </header>

      {isM0 && m.diagnostic && (
        <section aria-labelledby="diag-h" data-testid="module-diagnostic">
          <Link href={routes.diagnostic(subjectId)} className="block">
            <Card className="space-y-2 transition-colors hover:border-primary">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="diag-h" className="text-lg font-semibold">
                  {t("diagnosticTitle")}
                </h2>
                <Badge>{t("minutes", { count: m.diagnostic.duration_minutes })}</Badge>
                <Badge>{t("passMark", { percent: formatPercent(m.diagnostic.pass_threshold, locale) })}</Badge>
                <AssessmentStatus id={m.diagnostic.id} />
              </div>
              <p className="text-sm text-muted-foreground">{t("diagnosticIntro")}</p>
              <p className="text-sm text-primary underline">{t("takeDiagnostic")} →</p>
            </Card>
          </Link>
        </section>
      )}

      {topics.length > 0 && (
        <section aria-labelledby="topics-h" className="space-y-3">
          <h2 id="topics-h" className="text-xl font-semibold">
            {isM0 ? t("refresherTopics") : t("topics")}
          </h2>
          {isM0 && <p className="text-sm text-muted-foreground">{t("refresherIntro")}</p>}
          <ol className="space-y-2" data-testid="topic-list">
            {topics.map((tp) => (
              <li key={tp.id}>
                <Link href={routes.topic(subjectId, m.slug, tp.slug)} className="block">
                  <Card className="flex flex-wrap items-center gap-2 py-3 transition-colors hover:border-primary">
                    <span className="text-sm tabular-nums text-muted-foreground">{tp.code}</span>
                    <span className="font-medium">{tp.title}</span>
                    <Badge>{formatMinutes(tp.minutes, locale)}</Badge>
                    {tp.level && <Badge tone="primary">{tl(`levels.${tp.level}`)}</Badge>}
                    <TopicStatus topicId={tp.id} />
                  </Card>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {(m.project || m.test) && (
        <section className="grid gap-4 sm:grid-cols-2">
          {m.test && (
            <Link href={routes.moduleTest(subjectId, m.slug)} className="block" data-testid="module-test-link">
              <Card className="h-full space-y-1 transition-colors hover:border-primary">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold">{t("moduleTest")}</h2>
                  <AssessmentStatus id={m.test.id} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("minutes", { count: m.test.duration_minutes })} · {t("passMark", { percent: formatPercent(m.test.pass_threshold, locale) })}
                </p>
                {isM0 && <p className="text-xs text-muted-foreground">{t("foundationsHint")}</p>}
              </Card>
            </Link>
          )}
          {m.project && (
            <Link href={routes.project(subjectId, m.slug)} className="block" data-testid="module-project-link">
              <Card className="h-full space-y-1 transition-colors hover:border-primary">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{t("project")}</h2>
                  {isM0 && <Badge>{t("optional")}</Badge>}
                  <ProjectStatus id={m.project.id} />
                </div>
                <p className="text-sm">{m.project.title}</p>
              </Card>
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
