import type { Metadata } from "next";
import { LessonView } from "@/views/lesson";
import { topicParams } from "@/shared/content/server/params";
import { getTopic } from "@/shared/content/server/load";
import { resolveLocale } from "@/shared/i18n/server";

export const dynamicParams = false;
export const generateStaticParams = topicParams;

export async function generateMetadata({ params }: PageProps<"/[locale]/learn/[subject]/[module]/[topic]">): Promise<Metadata> {
  const { locale, subject, module, topic } = await params;
  const t = getTopic(subject, module, topic, resolveLocale(locale));
  return { title: `${t.code} ${t.title}` };
}

export default async function Page({ params }: PageProps<"/[locale]/learn/[subject]/[module]/[topic]">) {
  const { locale, subject, module, topic } = await params;
  return <LessonView locale={resolveLocale(locale)} subjectId={subject} moduleSlug={module} topicSlug={topic} />;
}
