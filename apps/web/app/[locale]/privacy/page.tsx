import type { Metadata } from "next";
import { PrivacyView } from "@/views/privacy";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export async function generateMetadata({ params }: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  return { title: getT(resolveLocale((await params).locale), "privacy")("title") };
}

export default async function Page({ params }: PageProps<"/[locale]/privacy">) {
  const locale = resolveLocale((await params).locale);
  return <PrivacyView locale={locale} />;
}
