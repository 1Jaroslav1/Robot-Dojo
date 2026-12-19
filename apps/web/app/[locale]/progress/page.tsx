import type { Metadata } from "next";
import { ProgressView } from "@/views/progress";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export async function generateMetadata({ params }: PageProps<"/[locale]/progress">): Promise<Metadata> {
  return { title: getT(resolveLocale((await params).locale), "nav")("progress") };
}

export default async function Page({ params }: PageProps<"/[locale]/progress">) {
  const locale = resolveLocale((await params).locale);
  return <ProgressView locale={locale} />;
}
