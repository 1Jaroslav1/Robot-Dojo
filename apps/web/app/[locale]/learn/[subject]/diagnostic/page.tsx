import type { Metadata } from "next";
import { DiagnosticView } from "@/views/assessment";
import { diagnosticParams } from "@/shared/content/server/params";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export const dynamicParams = false;
export const generateStaticParams = diagnosticParams;

export async function generateMetadata({ params }: PageProps<"/[locale]/learn/[subject]/diagnostic">): Promise<Metadata> {
  return { title: getT(resolveLocale((await params).locale), "assessment")("diagnosticShort") };
}

export default async function Page({ params }: PageProps<"/[locale]/learn/[subject]/diagnostic">) {
  const { locale, subject } = await params;
  return <DiagnosticView locale={resolveLocale(locale)} subjectId={subject} />;
}
