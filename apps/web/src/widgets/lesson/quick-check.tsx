"use client";
import type { Question } from "@/shared/content/types";
import { QuestionCard } from "@/features/answer-quick-check";
import { useCourse } from "@/entities/course";
import { useProgress, useHydrated } from "@/entities/progress";
import { LabHost } from "@/widgets/lab-host";
import type { WidgetId } from "@/shared/lab/contract";
import { ComingSoon } from "@/shared/ui/coming-soon";
import { useT } from "@/shared/i18n";

export function QuickCheck({ questions }: { questions: Question[] }) {
  const { reviewDays } = useCourse();
  const t = useT("quiz");
  const hydrated = useHydrated();
  const quiz = useProgress((s) => s.quiz);
  const answerQuestion = useProgress((s) => s.answerQuestion);
  if (!questions.length) return <ComingSoon>{t("quickCheckComingSoon")}</ComingSoon>;
  return (
    <ol className="space-y-4" data-testid="quick-check">
      {questions.map((q, i) => (
        <li key={q.id} className="rounded-xl border border-border bg-card p-4">
          <QuestionCard
            question={q}
            index={i}
            alreadyCorrect={hydrated && Boolean(quiz[q.id]?.correct)}
            onAnswered={(ok) => answerQuestion(q.id, ok, "lesson", reviewDays)}
            renderWidget={(w, params, onOutput) => <LabHost id={w as WidgetId} params={params} variant="lesson" onOutput={onOutput} />}
          />
        </li>
      ))}
    </ol>
  );
}
