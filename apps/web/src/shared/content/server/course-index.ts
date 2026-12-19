import type { Question } from "@robot-dojo/content";
import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getContent } from "./load";
import { routesFor } from "@/shared/config/routes";
import { difficultyFor, isAnswerable, type CourseIndex, type QuestionRef, type SearchItem, type TaskCode } from "../types";

/** Lightweight index of the whole course for the client (progress rules, search), in one locale. */
export function buildCourseIndex(locale: Locale): CourseIndex {
  const c = getContent(locale);
  const routes = routesFor(locale);
  const t = getT(locale, "search");
  const search: SearchItem[] = [
    { kind: "page", title: t("pages.curriculum.title"), subtitle: t("pages.curriculum.subtitle"), href: routes.curriculum() },
    { kind: "page", title: t("pages.playground.title"), subtitle: t("pages.playground.subtitle"), href: routes.playground() },
    { kind: "page", title: t("pages.interview.title"), subtitle: t("pages.interview.subtitle"), href: routes.interview() },
    { kind: "page", title: t("pages.progress.title"), subtitle: t("pages.progress.subtitle"), href: routes.progress() },
    { kind: "page", title: t("pages.glossary.title"), subtitle: t("pages.glossary.subtitle"), href: routes.glossary() },
  ];
  const subjects = c.subjects.map((s) => {
    const sid = s.subject.id;
    search.push({ kind: "page", title: s.subject.title, subtitle: t("subjectOverview"), href: routes.subject(sid) });
    const diag = s.modules.find((m) => m.module.kind === "diagnostic" && m.module.diagnostic);
    if (diag) search.push({ kind: "test", title: t("diagnostic"), subtitle: t("diagnosticSubtitle", { subject: s.subject.title }), href: routes.diagnostic(sid) });
    search.push({ kind: "exam", title: t("finalExam"), subtitle: s.subject.title, href: routes.finalExam(sid) });
    return {
      id: sid,
      code: s.subject.code,
      title: s.subject.title,
      diagnostic: diag ? { id: diag.module.diagnostic!.id, threshold: diag.module.diagnostic!.pass_threshold, moduleSlug: diag.module.slug } : null,
      finalExam: {
        id: s.finalExam.id,
        threshold: s.finalExam.pass_threshold,
        gradedTaskIds: [...s.finalExam.graded_tasks, ...s.finalExam.open_questions].map((g) => g.id),
      },
      modules: s.modules.map(({ module: m, topics }) => {
        const moduleName = t("moduleName", { number: m.number, title: m.title });
        if (m.kind === "standard" || topics.length || m.test || m.project)
          search.push({ kind: "page", title: moduleName, subtitle: t("moduleOutline"), href: routes.module(sid, m.slug) });
        if (m.project) search.push({ kind: "project", title: m.project.title, subtitle: t("moduleNumber", { number: m.number }), href: routes.project(sid, m.slug) });
        if (m.test) search.push({ kind: "test", title: t("moduleTest", { number: m.number }), subtitle: m.title, href: routes.moduleTest(sid, m.slug) });
        return {
          id: m.id,
          slug: m.slug,
          number: m.number,
          kind: m.kind,
          title: m.title,
          hours: m.estimated_hours,
          projectId: m.project?.id ?? null,
          testId: m.test?.id ?? null,
          testThreshold: m.test?.pass_threshold ?? null,
          testGradedTaskIds: m.test?.graded_tasks.map((g) => g.id) ?? [],
          topics: topics.map((tp) => {
            search.push({ kind: "topic", title: `${tp.code} ${tp.title}`, subtitle: moduleName, href: routes.topic(sid, m.slug, tp.slug) });
            const tasks = Object.fromEntries(
              tp.tasks.map((k) => [k.level_code, { id: k.id, available: Boolean(k.files.starter && k.files.tests_hidden) }]),
            ) as Record<TaskCode, { id: string; available: boolean }>;
            return {
              id: tp.id,
              code: tp.code,
              slug: tp.slug,
              title: tp.title,
              moduleId: m.id,
              moduleSlug: m.slug,
              subjectId: sid,
              minutes: tp.minutes,
              level: tp.level,
              questionIds: tp.quick_check.questions.filter(isAnswerable).map((q) => q.id),
              tasks,
              acceptance: tp.acceptance_criteria.map((a) => ({ id: a.id, text: a.text, verified_by: a.verified_by })),
            };
          }),
        };
      }),
    };
  });
  for (const lab of c.labs.labs) search.push({ kind: "lab", title: lab.title, subtitle: t("playgroundLab"), href: routes.lab(lab.id) });
  return {
    passRules: c.curriculum.pass_rules,
    belts: c.gamification.belts,
    reviewDays: c.gamification.spaced_review_days,
    subjects,
    search,
  };
}

/** Every quick-check and diagnostic question of a subject, with location metadata, in one locale. */
export function buildQuestionRefs(subjectId: string, locale: Locale): QuestionRef[] {
  const s = getContent(locale).subjects.find((x) => x.subject.id === subjectId);
  if (!s) return [];
  const routes = routesFor(locale);
  const t = getT(locale, "search");
  const out: QuestionRef[] = [];
  for (const { module: m, topics } of s.modules) {
    if (m.diagnostic)
      for (const q of m.diagnostic.questions)
        out.push({ question: q, topicId: null, topicTitle: t("diagnostic"), moduleId: m.id, moduleNumber: m.number, href: routes.diagnostic(subjectId), difficulty: difficultyFor(q, "beginner") });
    for (const tp of topics)
      for (const q of tp.quick_check.questions)
        out.push({
          question: q as Question,
          topicId: tp.id,
          topicTitle: `${tp.code} ${tp.title}`,
          moduleId: m.id,
          moduleNumber: m.number,
          href: routes.topic(subjectId, m.slug, tp.slug),
          difficulty: difficultyFor(q, tp.level),
        });
  }
  return out;
}
