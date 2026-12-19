import { HomeView } from "@/views/home";
import { resolveLocale } from "@/shared/i18n/server";

export default async function Page({ params }: PageProps<"/[locale]">) {
  const locale = resolveLocale((await params).locale);
  return <HomeView locale={locale} />;
}
