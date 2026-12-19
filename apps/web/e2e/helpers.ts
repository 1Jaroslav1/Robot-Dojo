import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

export const CONTENT = join(__dirname, "..", "..", "..", "content");
export const SUBJECT = "robot-dynamics";
export const LOCALES = ["en", "pl"] as const;
export type Locale = (typeof LOCALES)[number];

/** Locale-prefixed URL: L("pl", "/curriculum/") → "/pl/curriculum/"; L("en", "/") → "/en/". */
export const L = (locale: Locale, path: string) => `/${locale}${path.startsWith("/") ? path : `/${path}`}`;

interface TopicJson {
  id: string;
  title: string;
  slug: string;
  tasks: { id: string; level_code: string; files: { starter: string | null; tests_hidden: string | null } }[];
}

/** Topics of a subject in order, with their module slug (read from content at test time). */
export function topics(subject = SUBJECT): { module: string; topic: TopicJson }[] {
  const sdir = join(CONTENT, subject);
  const subj = JSON.parse(readFileSync(join(sdir, "subject.json"), "utf8")) as { modules: string[] };
  const out: { module: string; topic: TopicJson }[] = [];
  for (const m of subj.modules) {
    const mod = JSON.parse(readFileSync(join(sdir, m, "module.json"), "utf8")) as { topics: string[] };
    for (const t of mod.topics) out.push({ module: m, topic: JSON.parse(readFileSync(join(sdir, m, `${t}.json`), "utf8")) });
  }
  return out;
}

/** First task whose starter and hidden tests exist on disk, or null. */
export function firstAuthoredTask(): { url: string; taskId: string } | null {
  for (const { module, topic } of topics()) {
    for (const k of topic.tasks) {
      const base = join(CONTENT, SUBJECT, module);
      if (k.files.starter && k.files.tests_hidden && existsSync(join(base, k.files.starter)) && existsSync(join(base, k.files.tests_hidden)))
        return { url: L("en", `/learn/${SUBJECT}/${module}/${topic.slug}/`), taskId: k.id };
    }
  }
  return null;
}

export function listModules(): string[] {
  return readdirSync(join(CONTENT, SUBJECT), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
}

/** Collect console errors and page errors. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Module 0 (diagnostic module) json, or null. */
export function moduleZero(subject = SUBJECT): { slug: string; topics: string[]; test: unknown; project: unknown } | null {
  const sdir = join(CONTENT, subject);
  const subj = JSON.parse(readFileSync(join(sdir, "subject.json"), "utf8")) as { modules: string[] };
  for (const m of subj.modules) {
    const mod = JSON.parse(readFileSync(join(sdir, m, "module.json"), "utf8")) as { kind: string; slug: string; topics: string[]; test: unknown; project: unknown };
    if (mod.kind === "diagnostic") return mod;
  }
  return null;
}
