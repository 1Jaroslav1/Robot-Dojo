/**
 * Build-time content access (server components only). Loads content/ once per build,
 * schema-checks it and cross-checks references; any problem fails the build.
 *
 * Localisation (DECISIONS E22): English is loaded once, then `localizeContent` applies
 * content/i18n/<locale>/*.json per locale (cached per locale). Translation *issues*
 * (unknown keys, wrong shapes) fail the build; missing translations fall back to English.
 * Authored prose: `<name>.<locale>.mdx` next to the English file, else the English file.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  loadContent,
  crossCheck,
  ContentError,
  loadTranslations,
  localizeContent,
  localizedMdxPath,
  type LoadedContent,
  type LoadedSubject,
  type LoadedModule,
} from "@robot-dojo/content";
import type { Topic } from "@robot-dojo/content";
import { DEFAULT_LOCALE, type Locale } from "@/shared/i18n/config";

export const CONTENT_DIR = resolve(process.env.RD_CONTENT_DIR ?? join(process.cwd(), "..", "..", "content"));

let cache: LoadedContent | null = null;
const localized = new Map<Locale, LoadedContent>();

const RESERVED_TOPIC_SLUGS = new Set(["project", "test"]);
const RESERVED_MODULE_SLUGS = new Set(["final-exam", "diagnostic"]);

const cacheOn = () => process.env.NODE_ENV === "production";

function getEnglish(): LoadedContent {
  if (cache && cacheOn()) return cache;
  const c = loadContent(CONTENT_DIR);
  const issues = crossCheck(c);
  for (const s of c.subjects)
    for (const m of s.modules) {
      if (RESERVED_MODULE_SLUGS.has(m.module.slug)) issues.push(`${m.module.id}: slug "${m.module.slug}" clashes with a route`);
      for (const t of m.topics)
        if (RESERVED_TOPIC_SLUGS.has(t.slug)) issues.push(`${t.id}: slug "${t.slug}" clashes with a route`);
    }
  if (issues.length) throw new ContentError(issues);
  cache = c;
  localized.clear();
  return c;
}

/** Localise loaded English content (exported for unit tests). Throws ContentError on translation issues. */
export function localize(en: LoadedContent, contentDir: string, locale: Locale): LoadedContent {
  if (locale === DEFAULT_LOCALE) return en;
  const issues: string[] = [];
  const tr = loadTranslations(contentDir, locale, issues);
  const r = localizeContent(en, tr);
  issues.push(...r.issues);
  if (issues.length) {
    const msgs = issues.map((i) => `[i18n ${locale}] ${i}`);
    // Local escape hatch while translators work (never set in CI): report instead of failing.
    if (process.env.RD_I18N_LENIENT === "1") console.warn(`[content] ${msgs.length} translation problem(s) ignored (RD_I18N_LENIENT=1):\n- ${msgs.join("\n- ")}`);
    else throw new ContentError(msgs);
  }
  return r.content;
}

/** Content in `locale` (English strings where no translation exists). */
export function getContent(locale: Locale = DEFAULT_LOCALE): LoadedContent {
  const en = getEnglish();
  if (locale === DEFAULT_LOCALE) return en;
  let c = cacheOn() ? localized.get(locale) : undefined;
  if (!c) {
    c = localize(en, CONTENT_DIR, locale);
    localized.set(locale, c);
  }
  return c;
}

export function getSubject(id: string, locale: Locale = DEFAULT_LOCALE): LoadedSubject {
  const s = getContent(locale).subjects.find((x) => x.subject.id === id);
  if (!s) throw new Error(`unknown subject ${id}`);
  return s;
}

export function getModule(subjectId: string, moduleSlug: string, locale: Locale = DEFAULT_LOCALE): LoadedModule {
  const m = getSubject(subjectId, locale).modules.find((x) => x.module.slug === moduleSlug);
  if (!m) throw new Error(`unknown module ${subjectId}/${moduleSlug}`);
  return m;
}

export function getTopic(subjectId: string, moduleSlug: string, topicSlug: string, locale: Locale = DEFAULT_LOCALE): Topic {
  const t = getModule(subjectId, moduleSlug, locale).topics.find((x) => x.slug === topicSlug);
  if (!t) throw new Error(`unknown topic ${subjectId}/${moduleSlug}/${topicSlug}`);
  return t;
}

export const subjectDir = (subjectId: string) => join(CONTENT_DIR, subjectId);
export const moduleDir = (subjectId: string, moduleSlug: string) => join(CONTENT_DIR, subjectId, moduleSlug);

const readText = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

/**
 * Read an authored asset. `rel` is relative to the folder of the JSON that references it.
 * null path (not authored yet) or a missing file -> null ("coming soon").
 */
export function readAsset(baseDir: string, rel: string | null | undefined): string | null {
  if (!rel) return null;
  const p = join(baseDir, rel);
  if (!existsSync(p)) {
    console.warn(`[content] referenced file missing: ${p}`);
    return null;
  }
  return readText(p);
}

/** An optional file (relative to `baseDir`): its text, or null without a warning when it does not exist. */
export function readOptionalAsset(baseDir: string, rel: string): string | null {
  const p = join(baseDir, rel);
  return existsSync(p) ? readText(p) : null;
}

/** An authored text in the requested locale, or the English file (`fallback: true`) when no translation exists. */
export interface LocalizedText {
  source: string;
  /** true when locale ≠ English and the English file was used */
  fallback: boolean;
}

/** Localized variant of an .mdx asset (`x.mdx` → `x.pl.mdx`), else the English file. Non-mdx files are never translated. */
export function readLocalizedAsset(baseDir: string, rel: string | null | undefined, locale: Locale): LocalizedText | null {
  if (!rel) return null;
  if (locale !== DEFAULT_LOCALE && rel.endsWith(".mdx")) {
    const p = join(baseDir, localizedMdxPath(rel, locale));
    if (existsSync(p)) return { source: readText(p), fallback: false };
  }
  const en = readAsset(baseDir, rel);
  return en === null ? null : { source: en, fallback: locale !== DEFAULT_LOCALE && rel.endsWith(".mdx") };
}

/** lesson.mdx by convention: <module>/<file_slug>/lesson.mdx (lesson.<locale>.mdx when translated). */
export function readLesson(subjectId: string, moduleSlug: string, fileSlug: string, locale: Locale = DEFAULT_LOCALE): LocalizedText | null {
  const dir = join(moduleDir(subjectId, moduleSlug), fileSlug);
  if (locale !== DEFAULT_LOCALE) {
    const p = join(dir, localizedMdxPath("lesson.mdx", locale));
    if (existsSync(p)) return { source: readText(p), fallback: false };
  }
  const p = join(dir, "lesson.mdx");
  return existsSync(p) ? { source: readText(p), fallback: locale !== DEFAULT_LOCALE } : null;
}

export { dirname };
