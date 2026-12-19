"use client";
import type { ReactNode } from "react";
import type { CourseIndex } from "@/shared/content/types";
import { I18nProvider, useT, type Locale } from "@/shared/i18n";
import { CourseProvider } from "@/entities/course";
import { ProgressHydrator } from "@/entities/progress";
import { CommandPalette } from "@/widgets/command-palette";
import { SiteHeader } from "@/widgets/site-header";
import { LocaleAlternates } from "@/features/switch-locale";
import { DevFeedback } from "./dev-feedback";

function Footer() {
  const t = useT("common");
  return <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">{t("footer")}</footer>;
}

/** Whole client tree of a localized page; labs and every widget read the locale from I18nProvider. */
export function Providers({ locale, index, children }: { locale: Locale; index: CourseIndex; children: ReactNode }) {
  return (
    <I18nProvider locale={locale}>
      <CourseProvider index={index}>
        <LocaleAlternates />
        <ProgressHydrator />
        <SiteHeader />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
        <Footer />
        <CommandPalette />
        <DevFeedback />
      </CourseProvider>
    </I18nProvider>
  );
}
