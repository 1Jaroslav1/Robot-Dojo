import type { Metadata } from "next";
import { SubjectView } from "@/views/subject";
import { subjectParams } from "@/shared/content/server/params";
import { getSubject } from "@/shared/content/server/load";
import { resolveLocale } from "@/shared/i18n/server";

export const dynamicParams = false;
export const generateStaticParams = subjectParams;

export async function generateMetadata({ params }: PageProps<"/[locale]/learn/[subject]">): Promise<Metadata> {
  const { locale, subject } = await params;
  return { title: getSubject(subject, resolveLocale(locale)).subject.title };
}

export default async function Page({ params }: PageProps<"/[locale]/learn/[subject]">) {
  const { locale, subject } = await params;
  return <SubjectView locale={resolveLocale(locale)} subjectId={subject} />;
}
