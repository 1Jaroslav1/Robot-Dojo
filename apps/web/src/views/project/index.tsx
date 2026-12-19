import Link from "next/link";
import { basename } from "node:path";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getModule, getSubject, moduleDir, readAsset, readLocalizedAsset } from "@/shared/content/server/load";
import { renderMdx } from "@/shared/content/server/mdx";
import { routesFor } from "@/shared/config/routes";
import { Section } from "@/shared/ui/card";
import { ComingSoon } from "@/shared/ui/coming-soon";
import { NotTranslated } from "@/shared/ui/not-translated";
import { ProjectWorkbench } from "@/widgets/project-workbench";
import { LabHost } from "@/widgets/lab-host";
import type { WidgetId } from "@/shared/lab/contract";

export async function ProjectView({ locale, subjectId, moduleSlug }: { locale: Locale; subjectId: string; moduleSlug: string }) {
  const subject = getSubject(subjectId, locale);
  const { module: m } = getModule(subjectId, moduleSlug, locale);
  const routes = routesFor(locale);
  const t = getT(locale, "project");
  const tc = getT(locale, "common");
  const p = m.project!;
  const dir = moduleDir(subjectId, moduleSlug);
  const mdx = readLocalizedAsset(dir, p.files.statement_mdx, locale);
  const statement = await renderMdx(mdx?.source ?? p.statement, mdx ? "mdx" : "md");
  const files = p.files.starters.map((rel) => ({ name: basename(rel).replace(/^starter_/, ""), source: readAsset(dir, rel) })).filter((f): f is { name: string; source: string } => f.source !== null);
  return (
    <article className="mx-auto max-w-4xl space-y-10" data-testid="project">
      <header className="space-y-2">
        <nav aria-label={tc("breadcrumb")} className="text-sm text-muted-foreground">
          <Link href={routes.subject(subjectId)} className="hover:underline">
            {subject.subject.title}
          </Link>{" "}
          /{" "}
          <Link href={routes.module(subjectId, moduleSlug)} className="hover:underline">
            {t("moduleNumber", { number: m.number })}
          </Link>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight">{p.title}</h1>
      </header>
      <Section title={t("sections.statement")} id="statement">
        {mdx?.fallback && <NotTranslated locale={locale} what="statement" />}
        <div className="prose-rd" lang={mdx?.fallback ? "en" : undefined}>
          {statement}
        </div>
      </Section>
      {p.widget && (
        <Section title={t("sections.visual")} id="visual">
          <p className="mb-2 text-sm text-muted-foreground first-letter:uppercase">{p.widget.description}</p>
          <LabHost id={p.widget.id as WidgetId} params={p.widget.params} variant="lesson" />
        </Section>
      )}
      <Section title={t("sections.code")} id="code">
        {files.length ? (
          <ProjectWorkbench
            projectId={p.id}
            files={files}
            hiddenTests={readAsset(dir, p.files.tests_hidden)}
            solution={readAsset(dir, p.files.solution)}
            criteria={p.pass_criteria.map((c) => ({ id: c.id, text: c.text }))}
          />
        ) : (
          <div className="space-y-3">
            <ComingSoon>{t("filesComingSoon")}</ComingSoon>
            <ul className="list-disc pl-5 text-sm">
              {p.pass_criteria.map((c) => (
                <li key={c.id}>{c.text}</li>
              ))}
            </ul>
          </div>
        )}
      </Section>
    </article>
  );
}
