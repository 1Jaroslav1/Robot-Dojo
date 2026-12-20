"use client";
import { useState, type ReactNode } from "react";
import { useGrader, type GradeResult } from "@robot-dojo/rd-grader";
import { useProgress, useHydrated } from "@/entities/progress";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { CodeEditor } from "@/shared/ui/code-editor";
import { ComingSoon } from "@/shared/ui/coming-soon";
import { GraderStatusLine } from "./grader-status";
import { TestResults, testNames } from "./test-results";
import { TaskExamples } from "./task-examples";
import { CustomRun } from "./custom-run";
import type { TaskExample } from "@/shared/content/types";
import { useT } from "@/shared/i18n";

export const SOLUTION_UNLOCK_FAILS = 3;

export interface TaskCardProps {
  task: { id: string; level_code: string; level: string; title: string; optional: boolean; hints: string[] };
  statement: ReactNode;
  /** the statement is the English .mdx (no translation yet) */
  statementFallback?: boolean;
  files: { starter: string | null; visible: string | null; hidden: string | null; solution: string | null };
  /** example input and output per function, shown under the statement */
  examples?: TaskExample[];
}

export function TaskCard({ task, statement, statementFallback, files, examples = [] }: TaskCardProps) {
  const t = useT("task");
  const hydrated = useHydrated();
  const record = useProgress((s) => s.tasks[task.id]);
  const draft = useProgress((s) => s.drafts[task.id]);
  const saveDraft = useProgress((s) => s.saveDraft);
  const recordTaskSubmit = useProgress((s) => s.recordTaskSubmit);
  const grader = useGrader();
  const [code, setCode] = useState<string | null>(null);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [kind, setKind] = useState<"run" | "submit" | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [solutionShown, setSolutionShown] = useState(false);

  const available = Boolean(files.starter && files.hidden);
  const current = code ?? (hydrated ? (draft ?? files.starter ?? "") : (files.starter ?? ""));
  const passed = Boolean(record?.passed);
  const fails = record?.failedSubmits ?? 0;
  const visibleNames = testNames(files.visible);
  const busy = grader.status === "loading" || grader.status === "running";

  const run = async (mode: "run" | "submit") => {
    setKind(mode);
    setResult(null);
    const tests = mode === "run" ? [files.visible ?? ""] : [files.visible ?? "", files.hidden ?? ""];
    const r = await grader.run([current], tests.filter(Boolean));
    setResult(r);
    if (mode === "submit" && !r.infraError) recordTaskSubmit(task.id, r.ok);
  };

  const canSeeSolution = Boolean(files.solution) && (passed || fails >= SOLUTION_UNLOCK_FAILS);

  return (
    <article className="space-y-4 rounded-xl border border-border bg-card p-5" data-testid="task" data-task-id={task.id} data-available={available ? "true" : "false"} aria-labelledby={`${task.id}-title`}>
      <header className="flex flex-wrap items-center gap-2">
        <Badge tone="primary">{task.level_code}</Badge>
        <h3 id={`${task.id}-title`} className="text-lg font-semibold">
          {task.title}
        </h3>
        <Badge>{t(`levels.${task.level}`)}</Badge>
        {task.optional && <Badge tone="warning">{t("optionalBlackBelt")}</Badge>}
        {passed && (
          <Badge tone="success" data-testid="task-passed">
            {t("passed")}
          </Badge>
        )}
      </header>
      {statementFallback && (
        <p className="text-xs text-muted-foreground" data-testid="not-translated" data-what="statement">
          {t("statementNotTranslated")}
        </p>
      )}
      <div className="prose-rd" lang={statementFallback ? "en" : undefined}>
        {statement}
      </div>
      {available && <TaskExamples examples={examples} />}

      {!available ? (
        <ComingSoon>{t("comingSoon")}</ComingSoon>
      ) : (
        <>
          <CodeEditor
            label={t("editorLabel", { code: task.level_code, title: task.title })}
            value={current}
            onChange={(v) => {
              setCode(v);
              saveDraft(task.id, v);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => void run("run")} disabled={busy || !files.visible} data-testid="task-run" title={files.visible ? t("runTitle") : t("noVisibleTests")}>
              {t("run")}
            </Button>
            <Button onClick={() => void run("submit")} disabled={busy} data-testid="task-submit">
              {t("submit")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCode(files.starter ?? "");
                saveDraft(task.id, files.starter ?? "");
              }}
            >
              {t("resetCode")}
            </Button>
            <span className="text-xs text-muted-foreground">{t("runHelp")}</span>
          </div>
          <GraderStatusLine status={grader.status} error={grader.error} />
          {result && (
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">{kind === "submit" ? t("submission") : t("run")}</p>
              <TestResults result={result} visibleNames={visibleNames} />
            </div>
          )}
          <CustomRun code={current} starter={files.starter ?? ""} solution={files.solution} examples={examples} busy={busy} run={(learner, tests) => grader.run(learner, tests)} />
        </>
      )}

      {task.hints.length > 0 && (
        <div className="space-y-2">
          {task.hints.slice(0, hintsShown).map((h, i) => (
            <p key={i} className="rounded-md bg-accent p-2 text-sm">
              <span className="font-medium">{t("hint", { n: i + 1 })}</span> {h}
            </p>
          ))}
          {hintsShown < task.hints.length && (
            <Button variant="ghost" size="sm" onClick={() => setHintsShown((n) => n + 1)}>
              {t("showHint", { n: hintsShown + 1, total: task.hints.length })}
            </Button>
          )}
        </div>
      )}

      {available && files.solution && (
        <div className="space-y-2 text-sm">
          {solutionShown ? (
            <>
              <p className="font-medium">{t("referenceSolution")}</p>
              <CodeEditor label={t("solutionReadOnly")} value={files.solution} readOnly />
            </>
          ) : canSeeSolution ? (
            confirmSolution || passed ? (
              <div className="flex flex-wrap items-center gap-2">
                {!passed && <span>{t("solutionWarning")}</span>}
                <Button size="sm" variant="secondary" onClick={() => setSolutionShown(true)}>
                  {t("showSolution")}
                </Button>
                {!passed && (
                  <Button size="sm" variant="ghost" onClick={() => setConfirmSolution(false)}>
                    {t("keepTrying")}
                  </Button>
                )}
              </div>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setConfirmSolution(true)}>
                {t("showSolutionConfirm")}
              </Button>
            )
          ) : (
            <p className="text-muted-foreground">
              {t("solutionUnlock", { count: SOLUTION_UNLOCK_FAILS, fails: Math.min(fails, SOLUTION_UNLOCK_FAILS) })}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
