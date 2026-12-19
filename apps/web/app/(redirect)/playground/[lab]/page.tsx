import { LocaleRedirect } from "@/views/locale-redirect";
import { labParams } from "@/shared/content/server/params";

export const dynamicParams = false;
export const generateStaticParams = labParams;

export default async function Page({ params }: PageProps<"/playground/[lab]">) {
  const { lab } = await params;
  return <LocaleRedirect path={`/playground/${lab}/`} />;
}
