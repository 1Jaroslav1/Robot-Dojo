import { LOCALES } from "@/shared/i18n/config";
import { getContent } from "./load";

/**
 * generateStaticParams helpers: every route is derived from content (English ids/slugs; they are
 * the same in every locale). `[locale]` comes from the root layout's generateStaticParams, so the
 * page helpers below return only their own segments (Next fills in the parent params).
 */
export const localeParams = () => LOCALES.map((locale) => ({ locale }));

export const subjectParams = () => getContent().subjects.map((s) => ({ subject: s.subject.id }));

export const moduleParams = (kind?: "standard") =>
  getContent().subjects.flatMap((s) =>
    s.modules.filter((m) => !kind || m.module.kind === kind).map((m) => ({ subject: s.subject.id, module: m.module.slug })),
  );

export const topicParams = () =>
  getContent().subjects.flatMap((s) => s.modules.flatMap((m) => m.topics.map((t) => ({ subject: s.subject.id, module: m.module.slug, topic: t.slug }))));

export const projectParams = () =>
  getContent().subjects.flatMap((s) => s.modules.filter((m) => m.module.project).map((m) => ({ subject: s.subject.id, module: m.module.slug })));

export const testParams = () =>
  getContent().subjects.flatMap((s) => s.modules.filter((m) => m.module.test).map((m) => ({ subject: s.subject.id, module: m.module.slug })));

export const diagnosticParams = () =>
  getContent().subjects.filter((s) => s.modules.some((m) => m.module.diagnostic)).map((s) => ({ subject: s.subject.id }));

export const labParams = () => getContent().labs.labs.map((l) => ({ lab: l.id }));

/** Every unprefixed /learn/… path (without "/learn/"), for the old-URL redirect pages. */
export const legacyLearnParams = () => {
  const out: { path: string[] }[] = [];
  for (const s of getContent().subjects) {
    const sid = s.subject.id;
    out.push({ path: [sid] }, { path: [sid, "final-exam"] });
    if (s.modules.some((m) => m.module.diagnostic)) out.push({ path: [sid, "diagnostic"] });
    for (const { module: m, topics } of s.modules) {
      out.push({ path: [sid, m.slug] });
      if (m.project) out.push({ path: [sid, m.slug, "project"] });
      if (m.test) out.push({ path: [sid, m.slug, "test"] });
      for (const t of topics) out.push({ path: [sid, m.slug, t.slug] });
    }
  }
  return out;
};
