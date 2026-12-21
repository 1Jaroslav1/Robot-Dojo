import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getContent } from "@/shared/content/server/load";
import { routesFor } from "@/shared/config/routes";
import { buttonClass } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { LabHost } from "@/widgets/lab-host";
import { SubjectProgress } from "@/widgets/progress-status";

export function HomeView({ locale }: { locale: Locale }) {
  const c = getContent(locale);
  const routes = routesFor(locale);
  const t = getT(locale, "home");
  const rd = c.subjects[0];
  const learnHref = rd ? routes.subject(rd.subject.id) : routes.curriculum();
  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-5">
          <p className="text-sm font-medium text-primary">Robot Dojo</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{t("headline")}</h1>
          <p className="text-lg text-muted-foreground">{t("intro")}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={rd ? routes.diagnostic(rd.subject.id) : routes.curriculum()} className={buttonClass("primary")}>
              {t("startDiagnostic")}
            </Link>
            <Link href={learnHref} className={buttonClass("secondary")}>
              {rd ? t("browse", { subject: rd.subject.title }) : t("browseCourse")}
            </Link>
          </div>
          {rd && <SubjectProgress subjectId={rd.subject.id} />}
        </div>
        <div aria-label={t("heroLabel")}>
          <LabHost id="arm-lab" params={{ mode: "fk", robot: "ur5", hero: true }} variant="lesson" />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { t: t("cards.learn.title"), d: t("cards.learn.text"), href: learnHref },
          { t: t("cards.playground.title"), d: t("cards.playground.text", { count: c.labs.labs.length }), href: routes.playground() },
          { t: t("cards.interview.title"), d: t("cards.interview.text"), href: routes.interview() },
        ].map((x) => (
          <Link key={x.href} href={x.href} className="block">
            <Card className="h-full transition-colors hover:border-primary">
              <h2 className="text-lg font-semibold">{x.t}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{x.d}</p>
            </Card>
          </Link>
        ))}
      </section>
      <p className="text-center text-sm text-muted-foreground">
        {t("tipBefore")} <kbd className="rounded border border-border px-1">Ctrl</kbd> + <kbd className="rounded border border-border px-1">K</kbd> {t("tipAfter")}
      </p>
    </div>
  );
}
