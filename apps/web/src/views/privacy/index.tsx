import { getT } from "@/shared/i18n/translate";
import type { Locale } from "@/shared/i18n/config";

const sections = ["data", "why", "where", "delete"] as const;

export function PrivacyView({ locale }: { locale: Locale }) {
  const t = getT(locale, "privacy");
  // optional: the address shown for questions about the data
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <article className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p>{t("intro")}</p>
      {sections.map((s) => (
        <section key={s} className="flex flex-col gap-1">
          <h2 className="font-semibold">{t(`${s}Heading`)}</h2>
          <p className="text-muted-foreground">{t(s)}</p>
        </section>
      ))}
      {email && <p className="text-sm">{t("contact", { email })}</p>}
    </article>
  );
}
