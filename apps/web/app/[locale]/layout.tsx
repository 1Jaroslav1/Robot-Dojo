import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RootLayout } from "@/app/root-layout";
import { isLocale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { localeParams } from "@/shared/content/server/params";

/** Root layout under the locale segment (Next i18n guide): every page is prerendered for en and pl. */
export const dynamicParams = false;
export const generateStaticParams = localeParams;

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getT(locale, "common");
  return {
    title: { default: "Robot Dojo", template: "%s · Robot Dojo" },
    description: t("siteDescription"),
  };
}

export default async function Layout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <RootLayout locale={locale}>{children}</RootLayout>;
}
