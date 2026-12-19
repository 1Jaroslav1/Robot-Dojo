import type { LoadedContent } from "@robot-dojo/content";
import { DEFAULT_LOCALE, type Locale } from "@/shared/i18n/config";
import { routesFor } from "@/shared/config/routes";
import { getContent } from "./load";

type Glossary = LoadedContent["glossary"];
type Term = Glossary["terms"][number];

/** One glossary row for the glossary page (client-safe, serialisable). */
export interface GlossaryRow {
  id: string;
  en: string;
  pl: string;
  uk: string | null;
  symbol: string | null;
  /** definition in the page locale (English when missing) */
  definition: string;
  topics: { id: string; label: string; href: string }[];
}

const termIn = (g: Term, locale: Locale) => (locale === "pl" ? g.pl : g.en) || g.en;
const definitionIn = (g: Term, locale: Locale) => (locale === "pl" ? g.definition.pl : g.definition.en) || g.definition.en;

/** Topic id → {label, href} for every topic of every subject, in `locale`. */
function topicLinks(locale: Locale) {
  const routes = routesFor(locale);
  const map = new Map<string, { label: string; href: string }>();
  for (const s of getContent(locale).subjects)
    for (const { module: m, topics } of s.modules)
      for (const t of topics) map.set(t.id, { label: `${t.code} ${t.title}`, href: routes.topic(s.subject.id, m.slug, t.slug) });
  return map;
}

/** Glossary rows sorted by the term in the page locale (unknown topic ids are dropped). */
export function glossaryRows(locale: Locale): GlossaryRow[] {
  const links = topicLinks(locale);
  const collator = new Intl.Collator(locale);
  return getContent(locale)
    .glossary.terms.map((g) => ({
      id: g.id,
      en: g.en,
      pl: g.pl,
      uk: g.uk ?? null,
      symbol: g.symbol ?? null,
      definition: definitionIn(g, locale),
      topics: g.topics.flatMap((id) => {
        const l = links.get(id);
        return l ? [{ id, ...l }] : [];
      }),
    }))
    .sort((a, b) => collator.compare(locale === "pl" ? a.pl : a.en, locale === "pl" ? b.pl : b.en));
}

/** "Terms in this lesson": glossary terms whose `topics` include the topic, in the page locale. */
export function glossaryForTopic(glossary: Glossary, topicId: string, locale: Locale) {
  const other: Locale = locale === DEFAULT_LOCALE ? "pl" : DEFAULT_LOCALE;
  const collator = new Intl.Collator(locale);
  return glossary.terms
    .filter((g) => g.topics.includes(topicId))
    .map((g) => ({ id: g.id, term: termIn(g, locale), other: termIn(g, other), symbol: g.symbol ?? null, definition: definitionIn(g, locale) }))
    .sort((a, b) => collator.compare(a.term, b.term));
}
