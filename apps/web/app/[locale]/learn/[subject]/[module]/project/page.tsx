import type { Metadata } from "next";
import { ProjectView } from "@/views/project";
import { projectParams } from "@/shared/content/server/params";
import { getModule } from "@/shared/content/server/load";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export const dynamicParams = false;
export const generateStaticParams = projectParams;

export async function generateMetadata({ params }: PageProps<"/[locale]/learn/[subject]/[module]/project">): Promise<Metadata> {
  const { locale: l, subject, module } = await params;
  const locale = resolveLocale(l);
  return { title: getModule(subject, module, locale).module.project?.title ?? getT(locale, "project")("title") };
}

export default async function Page({ params }: PageProps<"/[locale]/learn/[subject]/[module]/project">) {
  const { locale, subject, module } = await params;
  return <ProjectView locale={resolveLocale(locale)} subjectId={subject} moduleSlug={module} />;
}
