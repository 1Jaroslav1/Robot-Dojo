import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getContent, getModule, getSubject, moduleDir, readLesson } from "@/shared/content/server/load";
import { renderMdx, splitLesson } from "@/shared/content/server/mdx";
import { prepareTask } from "@/shared/content/server/tasks";
import { glossaryForTopic } from "@/shared/content/server/glossary";
import { routesFor } from "@/shared/config/routes";
import { Section } from "@/shared/ui/card";
import { ComingSoon } from "@/shared/ui/coming-soon";
import { NotTranslated } from "@/shared/ui/not-translated";
import { TaskCard } from "@/features/run-task";
import { LessonHeader, LessonWidget, QuickCheck, AcceptanceChecklist, InlineLab } from "@/widgets/lesson";
import type { WidgetId } from "@/shared/lab/contract";

/** Lesson page: the C.3 template, in order. */
export async function LessonView({ locale, subjectId, moduleSlug, topicSlug }: { locale: Locale; subjectId: string; moduleSlug: string; topicSlug: string }) {
  const subject = getSubject(subjectId, locale);
  const { module, topics } = getModule(subjectId, moduleSlug, locale);
  const routes = routesFor(locale);
  const t = getT(locale, "lesson");
  const tc = getT(locale, "common");
  const i = topics.findIndex((x) => x.slug === topicSlug);
  const topic = topics[i];
  const mdir = moduleDir(subjectId, moduleSlug);

  const lesson = readLesson(subjectId, moduleSlug, topic.file_slug, locale);
  const parts = lesson ? splitLesson(lesson.source) : { why: null, concept: null, worked: null };
  const [why, concept, worked] = await Promise.all([parts.why, parts.concept, parts.worked].map((p) => (p ? renderMdx(p, "mdx", { Lab: InlineLab }) : Promise.resolve(null))));
  const hasInlineLabs = /<Lab\s/.test(lesson?.source ?? "");
  const tasks = await Promise.all(topic.tasks.map((k) => prepareTask(mdir, k.statement, k.files, locale)));
  const reading = topic.further_reading.length ? topic.further_reading : subject.subject.references;
  const terms = glossaryForTopic(getContent(locale).glossary, topic.id, locale);

  const prev = topics[i - 1];
  const next = topics[i + 1];
  const end = module.project
    ? { href: routes.project(subjectId, moduleSlug), label: t("moduleProject") }
    : module.test
      ? { href: routes.moduleTest(subjectId, moduleSlug), label: t("moduleTest") }
      : { href: routes.module(subjectId, moduleSlug), label: t("backToModule") };

  return (
    <article className="mx-auto max-w-3xl space-y-12" data-testid="lesson" data-topic-id={topic.id}>
      <nav aria-label={tc("breadcrumb")} className="text-sm text-muted-foreground">
        <Link href={routes.subject(subjectId)} className="hover:underline">
          {subject.subject.title}
        </Link>{" "}
        /{" "}
        <Link href={routes.module(subjectId, moduleSlug)} className="hover:underline">
          {t("moduleNumber", { number: module.number })}
        </Link>
      </nav>

      {/* 1. Header */}
      <div className="space-y-4">
        <LessonHeader topicId={topic.id} code={topic.code} title={topic.title} minutes={topic.minutes} level={topic.level} moduleTitle={module.title} />
        <div>
          <p className="text-sm font-medium">{t("objectives")}</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
            {topic.objectives.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
        {lesson?.fallback && <NotTranslated locale={locale} what="lesson" />}
      </div>

      {/* 2. Why it matters */}
      <Section title={t("sections.why")} id="why">
        {why ? (
          <div className="prose-rd" lang={lesson?.fallback ? "en" : undefined}>
            {why}
          </div>
        ) : (
          <ComingSoon>{t("comingSoon.why")}</ComingSoon>
        )}
      </Section>

      {/* 3. Concept */}
      <Section title={t("sections.concept")} id="concept">
        {concept ? (
          <div className="prose-rd" lang={lesson?.fallback ? "en" : undefined}>
            {concept}
          </div>
        ) : (
          <ComingSoon>{t("comingSoon.concept")}</ComingSoon>
        )}
      </Section>

      {/* 4. Interactive widget: a lesson with inline figures needs no separate "coming soon" slot */}
      {(topic.widget || !hasInlineLabs) && (
      <Section title={t("sections.widget")} id="widget">
        {topic.widget ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground first-letter:uppercase">{topic.widget.description}</p>
            <LessonWidget topicId={topic.id} id={topic.widget.id as WidgetId} params={topic.widget.params} />
            <p className="text-xs text-muted-foreground">
              {t("openInPlayground.before")}{" "}
              <Link className="underline" href={routes.lab(topic.widget.id)}>
                {t("openInPlayground.link")}
              </Link>
              {t("openInPlayground.after")}
            </p>
          </div>
        ) : (
          <ComingSoon>{t("comingSoon.widget")}</ComingSoon>
        )}
      </Section>
      )}

      {/* 5. Worked example */}
      <Section title={t("sections.worked")} id="worked-example">
        {worked ? (
          <div className="prose-rd" lang={lesson?.fallback ? "en" : undefined}>
            {worked}
          </div>
        ) : (
          <ComingSoon>{t("comingSoon.worked")}</ComingSoon>
        )}
      </Section>

      {/* 6. Quick check */}
      <Section title={t("sections.quickCheck")} id="quick-check">
        <QuickCheck questions={topic.quick_check.questions} />
      </Section>

      {/* 7. Tasks L1–L4 */}
      <Section title={t("sections.tasks")} id="tasks">
        <div className="space-y-6">
          {topic.tasks.map((k, n) => (
            <TaskCard
              key={k.id}
              task={{ id: k.id, level_code: k.level_code, level: k.level, title: k.title, optional: k.optional, hints: k.hints }}
              statement={tasks[n].statement}
              statementFallback={tasks[n].statementFallback}
              files={tasks[n].files}
              examples={tasks[n].examples}
            />
          ))}
        </div>
      </Section>

      {/* 8. Acceptance criteria */}
      <Section title={t("sections.acceptance")} id="acceptance">
        <AcceptanceChecklist criteria={topic.acceptance_criteria} />
      </Section>

      {/* 9. Further reading */}
      <Section title={t("sections.reading")} id="reading">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {reading.map((l) => (
            <li key={l.title}>
              {l.url ? (
                <a href={l.url} target="_blank" rel="noreferrer" className="text-primary underline">
                  {l.title}
                </a>
              ) : (
                l.title
              )}
              {l.note && <span className="text-muted-foreground"> · {l.note}</span>}
            </li>
          ))}
        </ul>
      </Section>

      {/* Glossary terms used in this topic */}
      {terms.length > 0 && (
        <Section title={t("sections.terms")} id="terms">
          <dl className="space-y-2 text-sm" data-testid="lesson-terms">
            {terms.map((g) => (
              <div key={g.id} data-term={g.id}>
                <dt className="font-medium">
                  {g.term}
                  {g.symbol && <span className="ml-2 font-mono text-muted-foreground">{g.symbol}</span>}
                  {g.other && <span className="ml-2 text-xs text-muted-foreground">({g.other})</span>}
                </dt>
                <dd className="text-muted-foreground">{g.definition}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs">
            <Link className="text-primary underline" href={routes.glossary()}>
              {t("fullGlossary")} →
            </Link>
          </p>
        </Section>
      )}

      <nav aria-label={t("lessonNavigation")} className="flex justify-between gap-4 border-t border-border pt-6 text-sm">
        {prev ? (
          <Link href={routes.topic(subjectId, moduleSlug, prev.slug)} className="hover:underline">
            ← {prev.code} {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={routes.topic(subjectId, moduleSlug, next.slug)} className="hover:underline">
            {next.code} {next.title} →
          </Link>
        ) : (
          <Link href={end.href} className="hover:underline">
            {end.label} →
          </Link>
        )}
      </nav>
    </article>
  );
}
