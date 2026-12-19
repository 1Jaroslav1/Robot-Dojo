import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { glossaryRows } from "@/shared/content/server/glossary";
import { ComingSoon } from "@/shared/ui/coming-soon";
import { GlossaryTable } from "@/widgets/glossary-table";

/** /[locale]/glossary: every term in EN | PL | UK with symbol, definition in the page language and topic links. */
export function GlossaryView({ locale }: { locale: Locale }) {
  const t = getT(locale, "glossary");
  const rows = glossaryRows(locale);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="max-w-3xl text-muted-foreground">{t("intro")}</p>
      </header>
      {rows.length ? <GlossaryTable rows={rows} /> : <ComingSoon>{t("empty")}</ComingSoon>}
    </div>
  );
}
