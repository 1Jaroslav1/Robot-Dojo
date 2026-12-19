import type { Metadata } from "next";
import { GlossaryView } from "@/views/glossary";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export async function generateMetadata({ params }: PageProps<"/[locale]/glossary">): Promise<Metadata> {
  return { title: getT(resolveLocale((await params).locale), "nav")("glossary") };
}

export default async function Page({ params }: PageProps<"/[locale]/glossary">) {
  const locale = resolveLocale((await params).locale);
  return <GlossaryView locale={locale} />;
}
