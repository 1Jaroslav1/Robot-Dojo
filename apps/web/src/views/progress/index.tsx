import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getContent } from "@/shared/content/server/load";
import { buildQuestionRefs } from "@/shared/content/server/course-index";
import { ProgressDashboard } from "@/widgets/progress-dashboard";

export function ProgressView({ locale }: { locale: Locale }) {
  const c = getContent(locale);
  const t = getT(locale, "progress");
  const questions = c.subjects.flatMap((s) => buildQuestionRefs(s.subject.id, locale));
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("storedLocally")}</p>
      </header>
      <ProgressDashboard questions={questions} />
    </div>
  );
}
