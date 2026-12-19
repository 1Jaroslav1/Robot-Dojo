import type { Metadata } from "next";
import { BareLayout } from "@/app/root-layout";
import { LOCALES, LOCALE_NAMES } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";

export const metadata: Metadata = { title: "404 · Robot Dojo" };

/** Unmatched URLs (static 404.html): no locale is known, so the page is bilingual. */
export default function GlobalNotFound() {
  return (
    <BareLayout>
      <main className="mx-auto max-w-md space-y-6 px-4 py-16 text-center">
        {LOCALES.map((l) => {
          const t = getT(l, "common");
          return (
            <div key={l} lang={l} className="space-y-2">
              <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
              <a href={`/${l}/`} hrefLang={l} className="text-primary underline">
                {t("notFound.home")} ({LOCALE_NAMES[l]})
              </a>
            </div>
          );
        })}
      </main>
    </BareLayout>
  );
}
