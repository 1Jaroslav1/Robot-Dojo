/**
 * URL builders for every C.2 route. Keep links going through these.
 * Every page lives under /<locale>/ (DECISIONS E21): `routesFor(locale)` in server code,
 * `useRoutes()` (./use-routes) in client components. `paths` are the unprefixed forms
 * (used by the redirect pages and to build the prefixed ones).
 */
import type { Locale } from "@/shared/i18n/config";
import { withLocale } from "@/shared/i18n/detect";

export const paths = {
  home: () => "/",
  curriculum: () => "/curriculum",
  subject: (subject: string) => `/learn/${subject}`,
  module: (subject: string, module: string) => `/learn/${subject}/${module}`,
  topic: (subject: string, module: string, topicSlug: string) => `/learn/${subject}/${module}/${topicSlug}`,
  project: (subject: string, module: string) => `/learn/${subject}/${module}/project`,
  moduleTest: (subject: string, module: string) => `/learn/${subject}/${module}/test`,
  finalExam: (subject: string) => `/learn/${subject}/final-exam`,
  diagnostic: (subject: string) => `/learn/${subject}/diagnostic`,
  playground: () => "/playground",
  lab: (lab: string) => `/playground/${lab}`,
  interview: () => "/interview",
  progress: () => "/progress",
  glossary: () => "/glossary",
  privacy: () => "/privacy",
};

type Paths = typeof paths;
export type Routes = { [K in keyof Paths]: Paths[K] };

const cache = new Map<Locale, Routes>();

/** Locale-prefixed builders: routesFor("pl").topic(…) → "/pl/learn/…". */
export function routesFor(locale: Locale): Routes {
  let r = cache.get(locale);
  if (!r) {
    r = Object.fromEntries(
      Object.entries(paths).map(([k, fn]) => [k, (...args: string[]) => withLocale(locale, (fn as (...a: string[]) => string)(...args))]),
    ) as Routes;
    cache.set(locale, r);
  }
  return r;
}

/** Main navigation: message key in namespace "nav" + unprefixed path. */
export const mainNav = [
  { key: "learn", path: "/learn/robot-dynamics" },
  { key: "playground", path: paths.playground() },
  { key: "interview", path: paths.interview() },
  { key: "progress", path: paths.progress() },
  { key: "glossary", path: paths.glossary() },
  { key: "curriculum", path: paths.curriculum() },
] as const;
