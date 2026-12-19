import { LOCALES, LOCALE_NAMES } from "@/shared/i18n/config";
import { redirectScript, withLocale } from "@/shared/i18n/detect";
import { getT } from "@/shared/i18n/translate";
import { InlineScript } from "@/shared/ui/inline-script";

/**
 * Unprefixed URL ("/", "/curriculum/", old /learn/… links): an inline script picks the locale
 * (saved choice → browser languages → English) and replaces the location before paint.
 * Without JavaScript the page lists the page in every language.
 */
export function LocaleRedirect({ path }: { path: string }) {
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-16 text-center" data-testid="locale-redirect">
      <InlineScript html={redirectScript} />
      <h1 className="text-2xl font-bold tracking-tight">Robot Dojo</h1>
      <noscript>
        <ul className="space-y-2">
          {LOCALES.map((l) => (
            <li key={l}>
              <a className="text-primary underline" href={withLocale(l, path)} hrefLang={l} lang={l}>
                {getT(l, "common")("redirect.open", { language: LOCALE_NAMES[l] })}
              </a>
            </li>
          ))}
        </ul>
      </noscript>
      <p className="text-sm text-muted-foreground">
        {LOCALES.map((l) => (
          <a key={l} className="mx-2 underline" href={withLocale(l, path)} hrefLang={l} lang={l}>
            {LOCALE_NAMES[l]}
          </a>
        ))}
      </p>
    </main>
  );
}
