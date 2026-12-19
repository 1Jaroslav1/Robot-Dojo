"use client";
import { useId, useState, type ReactNode } from "react";
import type { Question } from "@/shared/content/types";
import { isAnswerable } from "@/shared/content/types";
import { gradeResponse, answerText, useAnswerLabels, type GradeOutcome } from "@/entities/question";
import { useLocale, useT } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { ComingSoon } from "@/shared/ui/coming-soon";
import { cn } from "@/shared/lib/cn";
import { useGrader } from "@robot-dojo/rd-grader";
import { CodeEditor } from "@/shared/ui/code-editor";

export type RenderWidget = (widget: string, params: Record<string, unknown>, onOutput: (name: string, value: number) => void) => ReactNode;

export interface QuestionCardProps {
  question: Question;
  index?: number;
  /** called after each graded attempt */
  onAnswered?: (correct: boolean) => void;
  /** previously answered correctly (lesson state) */
  alreadyCorrect?: boolean;
  /** slider-target questions need a lab; supplied by the widget layer */
  renderWidget?: RenderWidget;
  /** "practice": allow retries and show explanation (default). "exam": one answer, no feedback until the end. */
  mode?: "practice" | "exam";
  /** exam mode: report the current outcome without revealing it */
  onChange?: (outcome: GradeOutcome) => void;
}

export function QuestionCard({ question: q, index, onAnswered, alreadyCorrect, renderWidget, mode = "practice", onChange }: QuestionCardProps) {
  const id = useId();
  const [values, setValues] = useState<string[]>(() => {
    if (q.type !== "numeric") return [];
    return Array.from({ length: Array.isArray(q.answer) ? q.answer.length : (q.answer_labels?.length ?? 1) }, () => "");
  });
  const [selected, setSelected] = useState<number[]>([]);
  const [tf, setTf] = useState<boolean | null>(null);
  const [sliderValue, setSliderValue] = useState<number | null>(null);
  const [code, setCode] = useState(q.type === "code" ? q.starter : "");
  const [outcome, setOutcome] = useState<GradeOutcome | null>(null);
  const [codeMsg, setCodeMsg] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const grader = useGrader();
  const t = useT("quiz");
  const locale = useLocale();
  const answerLabels = useAnswerLabels();
  const exam = mode === "exam";

  const promptEl = (
    <p className="font-medium" id={`${id}-prompt`}>
      {index !== undefined && <span className="mr-2 text-muted-foreground">{index + 1}.</span>}
      {q.prompt}
    </p>
  );

  if (!isAnswerable(q)) {
    return (
      <div className="space-y-2" data-testid="question" data-qid={q.id} data-status="coming-soon">
        {promptEl}
        <ComingSoon>{t("beingWritten")}</ComingSoon>
      </div>
    );
  }

  const report = (o: GradeOutcome) => {
    setOutcome(o);
    if (exam) onChange?.(o);
    else onAnswered?.(o.correct);
  };

  const check = async () => {
    if (q.type === "code") {
      setCodeMsg(null);
      const r = await grader.run([code], [q.tests]);
      const failed = r.results.filter((x) => x.status !== "pass");
      setCodeMsg(r.infraError ?? r.load_error ?? (failed.length ? failed.map((f) => `${f.name}: ${f.message}`).join("\n") : t("allTestsPassed")));
      report(gradeResponse(q, { type: "code", passed: r.ok }));
      return;
    }
    const resp =
      q.type === "numeric"
        ? ({ type: "numeric", values } as const)
        : q.type === "mcq"
          ? ({ type: "mcq", selected } as const)
          : q.type === "truefalse"
            ? ({ type: "truefalse", value: tf } as const)
            : ({ type: "slider-target", value: sliderValue } as const);
    report(gradeResponse(q, resp));
  };

  const showFeedback = !exam && outcome;
  const labels = q.type === "numeric" ? (q.answer_labels ?? values.map((_, i) => (values.length > 1 ? `#${i + 1}` : t("answerField")))) : [];

  return (
    <fieldset className="space-y-3" data-testid="question" data-qid={q.id} data-type={q.type} aria-describedby={`${id}-prompt`}>
      <legend className="sr-only">{q.prompt}</legend>
      <div className="flex items-start justify-between gap-3">
        {promptEl}
        {alreadyCorrect && !exam && <Badge tone="success">{t("done")}</Badge>}
      </div>

      {q.type === "numeric" && (
        <div className="flex flex-wrap gap-3">
          {values.map((v, i) => (
            <label key={i} className="flex flex-col text-xs text-muted-foreground">
              {labels[i]}
              {i === values.length - 1 && q.unit ? ` [${q.unit}]` : ""}
              <input
                inputMode="decimal"
                className="mt-1 h-9 w-28 rounded-md border border-border bg-background px-2 text-sm text-foreground"
                value={v}
                onChange={(e) => {
                  const next = values.slice();
                  next[i] = e.target.value;
                  setValues(next);
                  if (exam) report(gradeResponse(q, { type: "numeric", values: next }));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !exam) void check();
                }}
              />
            </label>
          ))}
        </div>
      )}

      {q.type === "mcq" && (
        <div className="space-y-1.5" role={q.answer && q.answer.length > 1 ? "group" : "radiogroup"}>
          {q.options.map((opt, i) => {
            const multi = (q.answer?.length ?? 1) > 1;
            const checked = selected.includes(i);
            return (
              <label key={i} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type={multi ? "checkbox" : "radio"}
                  name={`${id}-mcq`}
                  checked={checked}
                  onChange={() => {
                    const next = multi ? (checked ? selected.filter((x) => x !== i) : [...selected, i]) : [i];
                    setSelected(next);
                    if (exam) report(gradeResponse(q, { type: "mcq", selected: next }));
                  }}
                />
                {opt}
              </label>
            );
          })}
        </div>
      )}

      {q.type === "truefalse" && (
        <div className="flex gap-4" role="radiogroup">
          {[true, false].map((b) => (
            <label key={String(b)} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name={`${id}-tf`}
                checked={tf === b}
                onChange={() => {
                  setTf(b);
                  if (exam) report(gradeResponse(q, { type: "truefalse", value: b }));
                }}
              />
              {b ? t("true") : t("false")}
            </label>
          ))}
        </div>
      )}

      {q.type === "slider-target" && (
        <div className="space-y-2">
          {renderWidget ? (
            renderWidget(q.widget, q.widget_params, (name, value) => {
              if (q.target && name === q.target.output) {
                setSliderValue(value);
                if (exam) report(gradeResponse(q, { type: "slider-target", value }));
              }
            })
          ) : (
            <ComingSoon>{t("widgetUnavailable")}</ComingSoon>
          )}
          <p className="text-xs text-muted-foreground">
            {t("current", { output: q.target?.output ?? "" })} <span className="tabular-nums">{sliderValue === null ? "—" : formatNumber(sliderValue, locale, 4)}</span>
          </p>
        </div>
      )}

      {q.type === "code" && (
        <CodeEditor
          label={t("codeFor", { prompt: q.prompt })}
          value={code}
          onChange={(v) => {
            setCode(v);
          }}
        />
      )}

      {(!exam || q.type === "code") && (
        <div className="flex items-center gap-3">
          <Button size="sm" onClick={() => void check()} disabled={q.type === "code" && (grader.status === "running" || grader.status === "loading")}>
            {q.type === "code" ? (grader.status === "loading" ? t("loadingPython") : grader.status === "running" ? t("running") : t("runTests")) : outcome ? t("checkAgain") : t("check")}
          </Button>
          {showFeedback && (
            <span role="status" className={cn("text-sm font-medium", outcome.correct ? "text-success" : "text-danger")}>
              {outcome.correct ? t("correct") : t("notQuite")}
            </span>
          )}
          {showFeedback && !outcome.correct && !revealed && (
            <Button size="sm" variant="ghost" onClick={() => setRevealed(true)}>
              {t("showAnswer")}
            </Button>
          )}
        </div>
      )}
      {outcome?.feedback && !exam && <p className="text-xs text-muted-foreground">{t(`feedback.${outcome.feedback}`, outcome.feedbackVars)}</p>}
      {codeMsg && <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-xs">{codeMsg}</pre>}
      {showFeedback && (outcome.correct || revealed) && (
        <div className="rounded-md bg-muted p-3 text-sm" data-testid="explanation">
          {answerText(q, answerLabels) && (
            <p>
              <span className="font-medium">{t("answerLabel")}</span> {answerText(q, answerLabels)}
            </p>
          )}
          {q.explanation && <p className="mt-1 text-muted-foreground">{q.explanation}</p>}
        </div>
      )}
    </fieldset>
  );
}
