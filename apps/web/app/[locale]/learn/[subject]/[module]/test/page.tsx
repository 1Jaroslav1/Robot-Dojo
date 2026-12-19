import type { Metadata } from "next";
import { ModuleTestView } from "@/views/assessment";
import { testParams } from "@/shared/content/server/params";
import { getModule } from "@/shared/content/server/load";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export const dynamicParams = false;
export const generateStaticParams = testParams;

export async function generateMetadata({ params }: PageProps<"/[locale]/learn/[subject]/[module]/test">): Promise<Metadata> {
  const { locale: l, subject, module } = await params;
  const locale = resolveLocale(l);
  return { title: getT(locale, "assessment")("moduleTestTitle", { number: getModule(subject, module, locale).module.number }) };
}

export default async function Page({ params }: PageProps<"/[locale]/learn/[subject]/[module]/test">) {
  const { locale, subject, module } = await params;
  return <ModuleTestView locale={resolveLocale(locale)} subjectId={subject} moduleSlug={module} />;
}
