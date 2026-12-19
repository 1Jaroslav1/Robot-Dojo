import type { Metadata } from "next";
import { InterviewView } from "@/views/interview";
import { resolveLocale } from "@/shared/i18n/server";
import { getT } from "@/shared/i18n/translate";

export async function generateMetadata({ params }: PageProps<"/[locale]/interview">): Promise<Metadata> {
  return { title: getT(resolveLocale((await params).locale), "nav")("interview") };
}

export default async function Page({ params }: PageProps<"/[locale]/interview">) {
  const locale = resolveLocale((await params).locale);
  return <InterviewView locale={locale} />;
}
