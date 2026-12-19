import type { Metadata } from "next";
import { CurriculumView } from "@/views/curriculum";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export async function generateMetadata({ params }: PageProps<"/[locale]/curriculum">): Promise<Metadata> {
  return { title: getT(resolveLocale((await params).locale), "nav")("curriculum") };
}

export default async function Page({ params }: PageProps<"/[locale]/curriculum">) {
  const locale = resolveLocale((await params).locale);
  return <CurriculumView locale={locale} />;
}
