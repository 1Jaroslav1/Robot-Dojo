"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { createT, type TFunction } from "./translate";
import type { Namespace } from "./registry";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Wrap each locale's layout: <I18nProvider locale={locale}>…</I18nProvider>. */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** Client components: `const t = useT("labkit"); t("reset")`, `t("steps", { count: 3 })`. */
export function useT(ns: Namespace): TFunction {
  const locale = useLocale();
  return useMemo(() => createT(locale, ns), [locale, ns]);
}
