import type { Locale } from "@/shared/i18n/config";
import { getT } from "@/shared/i18n/translate";
import { getContent } from "@/shared/content/server/load";
import { buildQuestionRefs } from "@/shared/content/server/course-index";
import { InterviewBank } from "@/widgets/interview-bank";

export function InterviewView({ locale }: { locale: Locale }) {
  const c = getContent(locale);
  const t = getT(locale, "interview");
  const questions = c.subjects.flatMap((s) => buildQuestionRefs(s.subject.id, locale));
  const modules = c.subjects.flatMap((s) =>
    s.modules.map((m) => ({ id: m.module.id, label: `${s.subject.title} · ${m.module.kind === "diagnostic" ? t("module0") : t("moduleNumber", { number: m.module.number })}` })),
  );
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </header>
      <InterviewBank questions={questions} modules={modules} />
    </div>
  );
}
