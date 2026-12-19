import type { Metadata } from "next";
import { LabView } from "@/views/playground";
import { labParams } from "@/shared/content/server/params";
import { getContent } from "@/shared/content/server/load";
import { resolveLocale } from "@/shared/i18n/server";

export const dynamicParams = false;
export const generateStaticParams = labParams;

export async function generateMetadata({ params }: PageProps<"/[locale]/playground/[lab]">): Promise<Metadata> {
  const { locale, lab } = await params;
  return { title: getContent(resolveLocale(locale)).labs.labs.find((l) => l.id === lab)?.title ?? "Lab" };
}

export default async function Page({ params }: PageProps<"/[locale]/playground/[lab]">) {
  const { locale, lab } = await params;
  return <LabView locale={resolveLocale(locale)} labId={lab} />;
}
