import type { Metadata } from "next";
import { PlaygroundView } from "@/views/playground";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export async function generateMetadata({ params }: PageProps<"/[locale]/playground">): Promise<Metadata> {
  return { title: getT(resolveLocale((await params).locale), "nav")("playground") };
}

export default async function Page({ params }: PageProps<"/[locale]/playground">) {
  const locale = resolveLocale((await params).locale);
  return <PlaygroundView locale={locale} />;
}
