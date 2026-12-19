import type { Metadata } from "next";
import { ModuleView } from "@/views/module";
import { moduleParams } from "@/shared/content/server/params";
import { getModule } from "@/shared/content/server/load";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export const dynamicParams = false;
export const generateStaticParams = () => moduleParams();

export async function generateMetadata({ params }: PageProps<"/[locale]/learn/[subject]/[module]">): Promise<Metadata> {
  const { locale: l, subject, module } = await params;
  const locale = resolveLocale(l);
  const m = getModule(subject, module, locale).module;
  return { title: getT(locale, "learn")("moduleName", { number: m.number, title: m.title }) };
}

export default async function Page({ params }: PageProps<"/[locale]/learn/[subject]/[module]">) {
  const { locale, subject, module } = await params;
  return <ModuleView locale={resolveLocale(locale)} subjectId={subject} moduleSlug={module} />;
}
