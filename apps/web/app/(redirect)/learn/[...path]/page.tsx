import { LocaleRedirect } from "@/views/locale-redirect";
import { legacyLearnParams } from "@/shared/content/server/params";

/** Old unprefixed /learn/… URLs (bookmarks, shared links) redirect to the same page in the learner's locale. */
export const dynamicParams = false;
export const generateStaticParams = legacyLearnParams;

export default async function Page({ params }: PageProps<"/learn/[...path]">) {
  const { path } = await params;
  return <LocaleRedirect path={`/learn/${path.join("/")}/`} />;
}
