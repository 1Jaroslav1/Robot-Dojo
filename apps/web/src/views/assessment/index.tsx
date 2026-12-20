import Link from "next/link";
import type { FinalExam, LoadedSubject } from "@robot-dojo/content";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getModule, getSubject, moduleDir, subjectDir } from "@/shared/content/server/load";
import { buildQuestionRefs } from "@/shared/content/server/course-index";
import { prepareTask } from "@/shared/content/server/tasks";
import { isAnswerable } from "@/shared/content/types";
import { routesFor } from "@/shared/config/routes";
import { DIAGNOSTIC_REFRESHERS } from "@/shared/config/refreshers";
import { Assessment, type AssessmentTask, type RefresherArea } from "@/widgets/assessment";

type GradedTask = FinalExam["graded_tasks"][number];

/**
 * Is a topic in a test's question pool? Explicit pools list topic ids; "all" means every topic of the
 * standard modules — Module 0 refresher topics are prerequisites, not course content (DECISIONS E26).
 */
function inPool(subject: LoadedSubject, pools: "all" | string[], topicId: string): boolean {
  if (pools !== "all") return pools.includes(topicId);
  return subject.modules.some((m) => m.module.kind === "standard" && m.topics.some((t) => t.id === topicId));
}

async function prepareGraded(baseDir: string, tasks: GradedTask[], locale: Locale): Promise<AssessmentTask[]> {
  return Promise.all(
    tasks.map(async (g) => {
      const p = await prepareTask(baseDir, g.statement, g.files, locale);
      return { id: g.id, label: g.label, statement: p.statement, statementFallback: p.statementFallback, grading: g.grading, rubric: g.rubric ?? [], files: { starter: p.files.starter, visible: p.files.visible, hidden: p.files.hidden }, examples: p.examples };
    }),
  );
}

function Header({ crumbs, title, label, children }: { crumbs: { label: string; href: string }[]; title: string; label: string; children?: React.ReactNode }) {
  return (
    <header className="space-y-2">
      <nav aria-label={label} className="text-sm text-muted-foreground">
        {crumbs.map((c, i) => (
          <span key={c.href}>
            {i > 0 && " / "}
            <Link href={c.href} className="hover:underline">
              {c.label}
            </Link>
          </span>
        ))}
      </nav>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {children}
    </header>
  );
}

export async function ModuleTestView({ locale, subjectId, moduleSlug }: { locale: Locale; subjectId: string; moduleSlug: string }) {
  const subject = getSubject(subjectId, locale);
  const { module: m } = getModule(subjectId, moduleSlug, locale);
  const routes = routesFor(locale);
  const t = getT(locale, "assessment");
  const test = m.test!;
  const pools = test.quick_questions.from_pools;
  const pool = buildQuestionRefs(subjectId, locale).filter((r) => r.topicId && isAnswerable(r.question) && inPool(subject, pools, r.topicId));
  const poolTopics = subject.modules.flatMap((x) => x.topics).filter((tp) => inPool(subject, pools, tp.id));
  const tasks = await prepareGraded(moduleDir(subjectId, moduleSlug), test.graded_tasks, locale);
  const title = t("moduleTestTitle", { number: m.number });
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Header
        label={getT(locale, "common")("breadcrumb")}
        crumbs={[
          { label: subject.subject.title, href: routes.subject(subjectId) },
          { label: t("moduleNumber", { number: m.number }), href: routes.module(subjectId, moduleSlug) },
        ]}
        title={title}
      >
        <p className="text-muted-foreground">{m.title}</p>
      </Header>
      <Assessment
        kind="module-test"
        id={test.id}
        title={title}
        durationMinutes={test.duration_minutes}
        passThreshold={test.pass_threshold}
        retryAfterHours={test.retry_after_hours}
        pool={pool}
        draw={{ count: test.quick_questions.count, randomised: test.quick_questions.randomised, weighting: test.quick_questions.weighting }}
        tasks={tasks}
        criteria={poolTopics.map((tp) => ({ topicId: tp.id, topicTitle: `${tp.code} ${tp.title}`, acceptance: tp.acceptance_criteria }))}
        topicTitles={Object.fromEntries(poolTopics.map((tp) => [tp.id, `${tp.code} ${tp.title}`]))}
        next={{ label: t("backToModule"), href: routes.module(subjectId, moduleSlug) }}
      />
    </div>
  );
}

export async function FinalExamView({ locale, subjectId }: { locale: Locale; subjectId: string }) {
  const subject = getSubject(subjectId, locale);
  const routes = routesFor(locale);
  const t = getT(locale, "assessment");
  const fe = subject.finalExam;
  const pools = fe.quick_questions.from_pools;
  const pool = buildQuestionRefs(subjectId, locale).filter((r) => r.topicId && isAnswerable(r.question) && inPool(subject, pools, r.topicId));
  const allTopics = subject.modules.flatMap((x) => x.topics).filter((tp) => inPool(subject, pools, tp.id));
  const tasks = await prepareGraded(subjectDir(subjectId), [...fe.graded_tasks, ...fe.open_questions], locale);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Header label={getT(locale, "common")("breadcrumb")} crumbs={[{ label: subject.subject.title, href: routes.subject(subjectId) }]} title={t("finalExamTitle", { subject: subject.subject.title })}>
        {fe.optional_capstone && <p className="text-sm text-muted-foreground">{t("optionalCapstone", { text: fe.optional_capstone })}</p>}
      </Header>
      <Assessment
        kind="final-exam"
        id={fe.id}
        title={t("finalExam")}
        durationMinutes={fe.duration_minutes}
        passThreshold={fe.pass_threshold}
        retryAfterHours={fe.retry_after_hours}
        pool={pool}
        draw={{ count: fe.quick_questions.count, randomised: fe.quick_questions.randomised, weighting: fe.quick_questions.weighting }}
        tasks={tasks}
        criteria={allTopics.map((tp) => ({ topicId: tp.id, topicTitle: `${tp.code} ${tp.title}`, acceptance: tp.acceptance_criteria }))}
        topicTitles={Object.fromEntries(allTopics.map((tp) => [tp.id, `${tp.code} ${tp.title}`]))}
        next={{ label: t("seeBelts"), href: routes.progress() }}
      />
    </div>
  );
}

export function DiagnosticView({ locale, subjectId }: { locale: Locale; subjectId: string }) {
  const subject = getSubject(subjectId, locale);
  const routes = routesFor(locale);
  const t = getT(locale, "assessment");
  const dm = subject.modules.find((m) => m.module.kind === "diagnostic");
  const d = dm?.module.diagnostic;
  if (!d) return <p>{t("noDiagnostic")}</p>;
  const pool = buildQuestionRefs(subjectId, locale).filter((r) => r.topicId === null && isAnswerable(r.question));
  const first = subject.modules.find((m) => m.module.kind === "standard");

  // Refreshers from content (diagnostic.refreshers); the static list is only a fallback (DECISIONS E19 → E25).
  const topicLinks = new Map<string, { id: string; label: string; href: string }>();
  for (const { module: m, topics } of subject.modules)
    for (const tp of topics) topicLinks.set(tp.id, { id: tp.id, label: `${tp.code} ${tp.title}`, href: routes.topic(subjectId, m.slug, tp.slug) });
  const areas: RefresherArea[] = d.refreshers.map((a) => ({
    id: a.id,
    title: a.title,
    questionIds: a.question_ids,
    topics: a.topics.flatMap((id) => (topicLinks.has(id) ? [topicLinks.get(id)!] : [])),
    links: a.links,
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Header label={getT(locale, "common")("breadcrumb")} crumbs={[{ label: subject.subject.title, href: routes.subject(subjectId) }]} title={t("diagnosticTitle")}>
        <p className="text-muted-foreground">{t("prerequisites", { list: subject.subject.prerequisites.join(", ") })}</p>
        {dm && (dm.topics.length > 0 || dm.module.test) && (
          <p className="text-sm">
            <Link className="text-primary underline" href={routes.module(subjectId, dm.module.slug)}>
              {t("module0Link")} →
            </Link>
          </p>
        )}
      </Header>
      <Assessment
        kind="diagnostic"
        id={d.id}
        title={t("diagnosticShort")}
        durationMinutes={d.duration_minutes}
        passThreshold={d.pass_threshold}
        retryAfterHours={0}
        pool={pool}
        draw={null}
        tasks={[]}
        criteria={[]}
        topicTitles={{}}
        onFail={{ text: d.on_fail, links: areas.length ? [] : DIAGNOSTIC_REFRESHERS, areas }}
        next={first ? { label: t("startModule", { number: first.module.number }), href: routes.module(subjectId, first.module.slug) } : undefined}
      />
      {pool.length < d.questions.length && (
        <p className="text-xs text-muted-foreground">{t("questionsPending", { count: d.questions.length - pool.length, total: d.questions.length })}</p>
      )}
    </div>
  );
}
