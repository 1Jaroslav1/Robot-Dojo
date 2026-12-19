/**
 * Content translations.
 *
 * English is the source language: everything under content/ (JSON + .mdx) is English.
 * A translation for locale L lives in content/i18n/<L>/**\/*.json; every file is
 *   { "locale": "pl", "entries": { "<key>": { ...partial object with translated strings } } }
 * Files are merged in path order; a key may appear in only one file.
 *
 * Keys
 *   - any dotted content id: module "rd.m1", topic "rd.m1.t1-1", task "rd.m1.t1-1.L2",
 *     question "rd.m1.t1-1.q1", project "rd.m1.project", module test "rd.m1.test",
 *     graded task "rd.m1.test.a" / "rd.final.t1" / "rd.final.open1", diagnostic "rd.m0.diagnostic",
 *     final exam "rd.final"
 *   - "subject:<subject id>"  (subject.json)
 *   - "curriculum"            (curriculum.json)
 *   - "labs"                  (site/labs.json)
 *
 * An entry mirrors the shape of the English object, containing ONLY translatable string fields
 * (TRANSLATABLE_KEYS below). Rules:
 *   - a string replaces the English string at the same path;
 *   - an array of strings must have the same length as the English array (hints, objectives, options…);
 *   - an array of objects is matched element by element: by `id` when the English elements have an `id`
 *     (acceptance_criteria ac1, pass_criteria pc1, curriculum subjects, labs, refresher areas…), else by index;
 *   - nested objects that have their own dotted id (questions inside a topic, tasks, graded tasks, project, test)
 *     are translated through THEIR OWN key, not nested in the parent entry.
 * Anything else (ids, slugs, numbers, enums, file paths, answers, URLs) is never translated.
 *
 * Long prose lives next to the English .mdx file with a locale suffix:
 *   lesson.mdx -> lesson.pl.mdx, tasks/L1.mdx -> tasks/L1.pl.mdx, project/statement.mdx -> project/statement.pl.mdx,
 *   test/a.mdx -> test/a.pl.mdx, final-exam/t1.mdx -> final-exam/t1.pl.mdx.
 * Python files are not translated.
 */
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { z } from "zod";
import type { LoadedContent } from "./loader.ts";

export const LOCALES = ["en", "pl"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const TRANSLATABLE_KEYS = new Set([
  "title",
  "prompt",
  "explanation",
  "options",
  "statement",
  "hints",
  "reference_answer",
  "text",
  "objectives",
  "description",
  "notes",
  "on_fail",
  "summary",
  "meaning",
  "success_criteria",
  "global_success_criterion",
  "order_notes",
  "rubric",
  "prerequisites",
  "note",
  "weighting_note",
  "optional_capstone",
  "shared_features",
  // containers that hold translatable children
  "acceptance_criteria",
  "pass_criteria",
  "widget",
  "subjects",
  "priorities",
  "labs",
  "notation",
  "source_course",
  "references",
  "further_reading",
  "refreshers",
  "links",
  "quick_check",
  "diagnostic",
  "quick_questions",
  "answer_labels",
]);

const Entry = z.record(z.string(), z.unknown());
export const TranslationFile = z.object({
  locale: z.enum(LOCALES),
  entries: z.record(z.string(), Entry),
});

export interface Translations {
  locale: Locale;
  entries: Map<string, Record<string, unknown>>;
  /** key -> file it came from (for messages) */
  sources: Map<string, string>;
}

function walkJson(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walkJson(p));
    else if (name.endsWith(".json")) out.push(p);
  }
  return out;
}

/** Load content/i18n/<locale>/**\/*.json. For the default locale returns an empty set. */
export function loadTranslations(contentDir: string, locale: Locale, issues: string[] = []): Translations {
  const t: Translations = { locale, entries: new Map(), sources: new Map() };
  if (locale === DEFAULT_LOCALE) return t;
  const root = join(contentDir, "i18n", locale);
  for (const file of walkJson(root)) {
    const rel = relative(contentDir, file).replaceAll("\\", "/");
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      issues.push(`${rel}: invalid JSON (${(e as Error).message})`);
      continue;
    }
    const r = TranslationFile.safeParse(data);
    if (!r.success) {
      for (const i of r.error.issues) issues.push(`${rel}: ${i.path.join(".")}: ${i.message}`);
      continue;
    }
    if (r.data.locale !== locale) issues.push(`${rel}: locale "${r.data.locale}" but folder is "${locale}"`);
    for (const [k, v] of Object.entries(r.data.entries)) {
      if (t.entries.has(k)) issues.push(`${rel}: key ${k} already defined in ${t.sources.get(k)}`);
      t.entries.set(k, v);
      t.sources.set(k, rel);
    }
  }
  return t;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const DOTTED = /^[a-z0-9]+(\.[A-Za-z0-9-]+)+$/;

/** Merge translated strings `tr` onto English `en` (returns a new value). Reports shape problems. */
function mergeStrings(en: unknown, tr: unknown, path: string, issues: string[], stats: Stats): unknown {
  if (typeof en === "string") {
    if (typeof tr !== "string") {
      issues.push(`${path}: expected a string`);
      return en;
    }
    stats.translated++;
    return tr;
  }
  if (Array.isArray(en)) {
    if (!Array.isArray(tr) && !isObj(tr)) {
      issues.push(`${path}: expected an array`);
      return en;
    }
    const byId = en.length > 0 && en.every((e) => isObj(e) && typeof e.id === "string");
    if (byId) {
      const trItems = Array.isArray(tr) ? tr : Object.entries(tr).map(([id, v]) => ({ ...(v as object), id }));
      const map = new Map<string, unknown>();
      for (const item of trItems) {
        if (!isObj(item) || typeof item.id !== "string") {
          issues.push(`${path}: array elements must carry the English element's "id"`);
          continue;
        }
        map.set(item.id, item);
      }
      for (const id of map.keys())
        if (!en.some((e) => (e as Record<string, unknown>).id === id)) issues.push(`${path}: no English element with id "${id}"`);
      return en.map((e) => {
        const m = map.get((e as Record<string, unknown>).id as string);
        return m ? mergeStrings(e, m, `${path}[${(e as Record<string, unknown>).id}]`, issues, stats) : e;
      });
    }
    if (!Array.isArray(tr)) {
      issues.push(`${path}: expected an array`);
      return en;
    }
    if (tr.length !== en.length) {
      issues.push(`${path}: ${tr.length} items but English has ${en.length}`);
      return en;
    }
    return en.map((e, i) => (tr[i] === null || tr[i] === undefined ? e : mergeStrings(e, tr[i], `${path}[${i}]`, issues, stats)));
  }
  if (isObj(en)) {
    if (!isObj(tr)) {
      issues.push(`${path}: expected an object`);
      return en;
    }
    const out: Record<string, unknown> = { ...en };
    for (const [k, v] of Object.entries(tr)) {
      if (k === "id") continue;
      if (!TRANSLATABLE_KEYS.has(k)) {
        issues.push(`${path}.${k}: not a translatable field`);
        continue;
      }
      if (!(k in en)) {
        issues.push(`${path}.${k}: no such field in English`);
        continue;
      }
      if (isObj(en[k]) && typeof (en[k] as Record<string, unknown>).id === "string" && DOTTED.test((en[k] as Record<string, unknown>).id as string)) {
        issues.push(`${path}.${k}: translate it under its own key "${(en[k] as Record<string, unknown>).id}"`);
        continue;
      }
      out[k] = mergeStrings(en[k], v, `${path}.${k}`, issues, stats);
    }
    return out;
  }
  issues.push(`${path}: cannot translate a ${typeof en}`);
  return en;
}

interface Stats {
  translated: number;
}

export interface LocalizeResult {
  content: LoadedContent;
  /** translation problems (unknown keys, wrong shapes); empty for the default locale */
  issues: string[];
  /** keys of every object that could be translated but has no entry */
  untranslated: string[];
  /** translated string leaves / translatable string leaves */
  coverage: { translated: number; total: number };
}

/** Count translatable string leaves of an English object (excluding nested dotted-id objects). */
function countLeaves(v: unknown, key?: string): number {
  if (typeof v === "string") return 1;
  if (Array.isArray(v)) return v.reduce((n: number, e) => n + countLeaves(e), 0);
  if (isObj(v)) {
    let n = 0;
    for (const [k, c] of Object.entries(v)) {
      if (!TRANSLATABLE_KEYS.has(k)) continue;
      if (isObj(c) && typeof c.id === "string" && DOTTED.test(c.id)) continue;
      n += countLeaves(c, k);
    }
    return n;
  }
  void key;
  return 0;
}

/**
 * Apply translations to loaded (English) content. Every object with a dotted `id` is looked up
 * by that id; the roots use "curriculum", "labs" and "subject:<id>". Returns a deep copy.
 */
export function localizeContent(content: LoadedContent, tr: Translations): LocalizeResult {
  const issues: string[] = [];
  const stats: Stats = { translated: 0 };
  const used = new Set<string>();
  const untranslated: string[] = [];
  let total = 0;

  const visit = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(visit);
    if (!isObj(node)) return node;
    // children first (nested dotted-id objects get their own entries)
    let out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) out[k] = visit(v);
    const id = typeof node.id === "string" && DOTTED.test(node.id) ? node.id : undefined;
    if (id) out = apply(id, out);
    return out;
  };

  const apply = (key: string, obj: Record<string, unknown>): Record<string, unknown> => {
    const leaves = countLeaves(obj);
    total += leaves;
    const entry = tr.entries.get(key);
    if (!entry) {
      if (leaves > 0) untranslated.push(key);
      return obj;
    }
    used.add(key);
    return mergeStrings(obj, entry, key, issues, stats) as Record<string, unknown>;
  };

  const curriculum = apply("curriculum", content.curriculum as unknown as Record<string, unknown>);
  const labs = apply("labs", content.labs as unknown as Record<string, unknown>);
  const subjects = content.subjects.map((s) => ({
    subject: apply(`subject:${s.subject.id}`, s.subject as unknown as Record<string, unknown>),
    modules: s.modules.map((m) => ({ module: visit(m.module), topics: m.topics.map(visit) })),
    finalExam: visit(s.finalExam),
  }));

  if (tr.locale !== DEFAULT_LOCALE)
    for (const k of tr.entries.keys()) if (!used.has(k)) issues.push(`${tr.sources.get(k)}: key ${k} does not match any content`);

  return {
    content: { ...content, curriculum, labs, subjects } as unknown as LoadedContent,
    issues,
    untranslated,
    coverage: { translated: stats.translated, total },
  };
}

/** Path of the localized variant of an authored .mdx file, e.g. lesson.mdx -> lesson.pl.mdx. */
export function localizedMdxPath(path: string, locale: Locale): string {
  return locale === DEFAULT_LOCALE ? path : path.replace(/\.mdx$/, `.${locale}.mdx`);
}
