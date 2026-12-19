import type { Metadata } from "next";
import { FinalExamView } from "@/views/assessment";
import { subjectParams } from "@/shared/content/server/params";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export const dynamicParams = false;
export const generateStaticParams = subjectParams;

export async function generateMetadata({ params }: PageProps<"/[locale]/learn/[subject]/final-exam">): Promise<Metadata> {
  return { title: getT(resolveLocale((await params).locale), "assessment")("finalExam") };
}

export default async function Page({ params }: PageProps<"/[locale]/learn/[subject]/final-exam">) {
  const { locale, subject } = await params;
  return <FinalExamView locale={resolveLocale(locale)} subjectId={subject} />;
}
