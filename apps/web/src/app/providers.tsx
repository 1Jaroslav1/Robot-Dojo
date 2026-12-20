"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CourseIndex } from "@/shared/content/types";
import { I18nProvider, useT, type Locale } from "@/shared/i18n";
import { CourseProvider } from "@/entities/course";
import { ProgressHydrator } from "@/entities/progress";
import { SessionWatcher } from "@/entities/session";
import { ProgressSync } from "@/features/sync-progress";
import { useRoutes } from "@/shared/config/use-routes";
import { CommandPalette } from "@/widgets/command-palette";
import { SiteHeader } from "@/widgets/site-header";
import { LocaleAlternates } from "@/features/switch-locale";
import { DevFeedback } from "./dev-feedback";

function Footer() {
  const t = useT("common");
  const tp = useT("privacy");
  const routes = useRoutes();
  return (
    <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
      {t("footer")} ·{" "}
      <Link href={routes.privacy()} className="underline">
        {tp("title")}
      </Link>
    </footer>
  );
}

/** Whole client tree of a localized page; labs and every widget read the locale from I18nProvider. */
export function Providers({ locale, index, children }: { locale: Locale; index: CourseIndex; children: ReactNode }) {
  return (
    <I18nProvider locale={locale}>
      <CourseProvider index={index}>
        <LocaleAlternates />
        <ProgressHydrator />
        <SessionWatcher />
        <ProgressSync />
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
