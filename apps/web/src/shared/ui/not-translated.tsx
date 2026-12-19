import { DEFAULT_LOCALE, type Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";

/** Small note shown where a whole text falls back to English (no `.<locale>.mdx` yet). Server component. */
export function NotTranslated({ locale, what }: { locale: Locale; what: "lesson" | "statement" }) {
  if (locale === DEFAULT_LOCALE) return null;
  const t = getT(locale, "common");
  return (
    <p className="inline-block rounded border border-dashed border-border px-2 py-1 text-xs text-muted-foreground" data-testid="not-translated" data-what={what}>
      {t(`notTranslated.${what}`)}
    </p>
  );
}
