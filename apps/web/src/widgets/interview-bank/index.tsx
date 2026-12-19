"use client";
import { useMemo, useState } from "react";
import type { QuestionRef } from "@/shared/content/types";
import { isAnswerable } from "@/shared/content/types";
import { QuestionCard } from "@/features/answer-quick-check";
import { LabHost } from "@/widgets/lab-host";
import type { WidgetId } from "@/shared/lab/contract";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { mulberry32, shuffle } from "@/shared/lib/rng";
import { useT } from "@/shared/i18n";

type Level = "all" | "junior" | "mid" | "senior";

export function InterviewBank({ questions, modules }: { questions: QuestionRef[]; modules: { id: string; label: string }[] }) {
  const t = useT("interview");
  const [moduleId, setModuleId] = useState("all");
  const [level, setLevel] = useState<Level>("all");
  const [practice, setPractice] = useState<{ order: QuestionRef[]; i: number } | null>(null);
  const [firstTry, setFirstTry] = useState<Record<string, boolean>>({});
  const [showPending, setShowPending] = useState(false);

  const filtered = useMemo(
    () =>
      questions.filter(
        (q) => (moduleId === "all" || q.moduleId === moduleId) && (level === "all" || q.difficulty === level) && (showPending || isAnswerable(q.question)),
      ),
    [questions, moduleId, level, showPending],
  );
  const answerable = filtered.filter((q) => isAnswerable(q.question));
  const renderWidget = (w: string, params: Record<string, unknown>, onOutput: (n: string, v: number) => void) => <LabHost id={w as WidgetId} params={params} variant="lesson" onOutput={onOutput} />;

  if (practice) {
    const q = practice.order[practice.i];
    const done = practice.i >= practice.order.length;
    return (
      <Card className="space-y-4" data-testid="interview-practice">
        {done ? (
          <>
            <p className="text-lg font-semibold">
              {t("practiceDone", { correct: Object.values(firstTry).filter(Boolean).length, total: practice.order.length })}
            </p>
            <Button onClick={() => setPractice(null)}>{t("backToBank")}</Button>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {t("questionOf", { n: practice.i + 1, total: practice.order.length })}
              </span>
              <span>{q.topicTitle}</span>
            </div>
            <QuestionCard
              key={q.question.id}
              question={q.question}
              renderWidget={renderWidget}
              onAnswered={(ok) => setFirstTry((f) => (q.question.id in f ? f : { ...f, [q.question.id]: ok }))}
            />
            <div className="flex gap-2">
              <Button onClick={() => setPractice((p) => p && { order: p.order, i: p.i + 1 })}>{t("next")}</Button>
              <Button variant="ghost" onClick={() => setPractice(null)}>
                {t("stop")}
              </Button>
            </div>
          </>
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col text-sm">
          {t("filterModule")}
          <select className="mt-1 h-9 rounded-md border border-border bg-background px-2" value={moduleId} onChange={(e) => setModuleId(e.target.value)} data-testid="filter-module">
            <option value="all">{t("allModules")}</option>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="flex flex-col text-sm">
          <legend>{t("level")}</legend>
          <div className="mt-1 flex gap-1" role="radiogroup">
            {(["all", "junior", "mid", "senior"] as Level[]).map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={level === l}
                onClick={() => setLevel(l)}
                className={`h-9 rounded-md border px-3 ${level === l ? "border-primary bg-accent font-medium" : "border-border"}`}
              >
                {t(`levels.${l}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showPending} onChange={(e) => setShowPending(e.target.checked)} />
          {t("showPending")}
        </label>
        <Button
          onClick={() => {
            const rand = mulberry32((Date.now() >>> 0) || 1);
            setFirstTry({});
            setPractice({ order: shuffle(answerable, rand).slice(0, 10), i: 0 });
          }}
          disabled={!answerable.length}
          data-testid="start-practice"
        >
          {t("practice")}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground" role="status">
        {t("summary", { count: filtered.length, ready: answerable.length })}
      </p>
      <ul className="space-y-3">
        {filtered.map((q) => (
          <li key={q.question.id}>
            <Card className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge>{q.topicId === null ? t("diagnostic") : q.moduleNumber === 0 ? t("module0") : t("moduleNumber", { number: q.moduleNumber })}</Badge>
                {q.difficulty ? <Badge tone="primary">{t(`levels.${q.difficulty}`)}</Badge> : <Badge>{t("unrated")}</Badge>}
                <a href={q.href} className="text-muted-foreground hover:underline">
                  {q.topicTitle}
                </a>
              </div>
              <QuestionCard question={q.question} renderWidget={renderWidget} />
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
