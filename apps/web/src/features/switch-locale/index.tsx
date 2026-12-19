"use client";
import { usePathname } from "next/navigation";
import { LOCALES, LOCALE_NAMES, saveLocale, switchLocalePath, useLocale, useT, type Locale } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

/** EN / PL switch in the header: same page in the other language, choice saved for the next visit. */
export function LanguageSwitcher() {
  const locale = useLocale();
  const path = usePathname() ?? `/${locale}/`;
  const t = useT("common");
  return (
    <nav aria-label={t("language.label")} className="flex items-center rounded-md border border-border text-xs" data-testid="language-switcher">
      {LOCALES.map((l: Locale) => {
        const href = switchLocalePath(path, l);
        const current = l === locale;
        return (
          <a
            key={l}
            href={href}
            hrefLang={l}
            lang={l}
            aria-current={current ? "true" : undefined}
            title={LOCALE_NAMES[l]}
            aria-label={t("language.switchTo", { language: LOCALE_NAMES[l] })}
            data-locale={l}
            className={cn("px-2 py-1.5 font-medium uppercase first:rounded-l-md last:rounded-r-md", current ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-muted")}
            onClick={(e) => {
              saveLocale(l);
              if (current) return;
              // keep the query and hash (lab share state) of the page being viewed
              e.preventDefault();
              window.location.assign(switchLocalePath(window.location.pathname, l) + window.location.search + window.location.hash);
            }}
          >
            {l}
          </a>
        );
      })}
    </nav>
  );
}

/** <link rel="alternate" hreflang> for every locale of the current page (React hoists <link> into <head>). */
export function LocaleAlternates() {
  const locale = useLocale();
  const path = usePathname() ?? `/${locale}/`;
  const abs = (p: string) => `${SITE_URL}${p.endsWith("/") ? p : `${p}/`}`;
  return (
    <>
      {LOCALES.map((l) => (
        <link key={l} rel="alternate" hrefLang={l} href={abs(switchLocalePath(path, l))} />
      ))}
      <link rel="alternate" hrefLang="x-default" href={abs("/")} />
    </>
  );
}
