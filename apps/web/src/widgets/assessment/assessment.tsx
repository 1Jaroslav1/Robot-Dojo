"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useGrader, type GradeResult } from "@robot-dojo/rd-grader";
import type { QuestionRef, TaskExample } from "@/shared/content/types";
import { useCourse } from "@/entities/course";
import { useProgress, useHydrated, lockRemaining, type AttemptDraft } from "@/entities/progress";
import { answerText, gradeResponse, parseResponse, useAnswerLabels, type GradeOutcome, type Response } from "@/entities/question";
import { QuestionCard } from "@/features/answer-quick-check";
import { drawQuestions, totalScore, scoreByTopic, scoreByCriterion, scoreAreas, type DrawSpec, type ScoredItem, type CriterionSource } from "@/features/take-test";
import { GraderStatusLine, TaskExamples, TestResults, testNames } from "@/features/run-task";
import { LabHost } from "@/widgets/lab-host";
import type { WidgetId } from "@/shared/lab/contract";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { CodeEditor } from "@/shared/ui/code-editor";
import { ComingSoon } from "@/shared/ui/coming-soon";
import { formatDuration, formatPercent } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { useLocale, useT } from "@/shared/i18n";

export interface AssessmentTask {
  id: string;
  label: string;
  statement: ReactNode;
  /** statement is the English .mdx (no translation yet) */
  statementFallback?: boolean;
  grading: "hidden-tests" | "auto-numeric" | "self-rubric" | "manual";
  rubric: string[];
  files: { starter: string | null; visible: string | null; hidden: string | null };
  /** example input and output per function */
  examples?: TaskExample[];
}

type LinkItem = { title: string; url?: string; note?: string };

/** A diagnostic refresher area (content: diagnostic.refreshers), with resolved internal topic links. */
export interface RefresherArea {
  id: string;
  title: string;
  questionIds: string[];
  topics: { id: string; label: string; href: string }[];
  links: LinkItem[];
}

export interface AssessmentProps {
  kind: "module-test" | "final-exam" | "diagnostic";
  id: string;
  title: string;
  durationMinutes: number;
  passThreshold: number;
  /** 0 = no lock after failing */
  retryAfterHours: number;
  pool: QuestionRef[];
  /** null = all pool questions in order (diagnostic) */
  draw: DrawSpec | null;
  tasks: AssessmentTask[];
  criteria: CriterionSource[];
  topicTitles: Record<string, string>;
  /**
   * diagnostic: refreshers. With `areas` (content) every area shows its score and weak areas list their
   * refresher topics, then external links; otherwise `links` are shown when the score is below the threshold.
   */
  onFail?: { text: string; links: LinkItem[]; areas?: RefresherArea[] };
  /** where to go after passing */
  next?: { label: string; href: string };
}

type Phase = "intro" | "running" | "grading" | "report";

const taskGradable = (t: AssessmentTask) =>
  t.grading === "self-rubric" || t.grading === "manual" ? true : Boolean(t.files.starter !== null && t.files.hidden);

/** The questions of an attempt: the seeded draw, or the whole pool in order (diagnostic). Empty before a start. */
function drawFor(pool: QuestionRef[], draw: DrawSpec | null, seed: number) {
  if (!seed) return [];
  const items = pool.map((r) => ({ ...r, id: r.question.id, moduleId: r.moduleId, topicId: r.topicId }));
  return draw ? drawQuestions(items, draw, seed) : items;
}

/** A grader result read back from storage; null when it does not look like one. */
function asGradeResult(x: unknown): GradeResult | null {
  return typeof x === "object" && x !== null && "results" in x && Array.isArray(x.results) && "ok" in x && typeof x.ok === "boolean" ? (x as GradeResult) : null;
}

/**
 * Module test, final exam or diagnostic. Every answer is saved to the progress store, so a reload resumes a
 * running attempt (the timer submits it at once if its time ran out meanwhile) and shows a submitted one's
 * report until the learner goes back to the start screen.
 */
export function Assessment(props: AssessmentProps) {
  const hydrated = useHydrated();
  const saved = useProgress((s) => s.attempts[props.id]);
  // remount once progress is read from localStorage, so the saved attempt seeds the initial state
  return <AssessmentRun key={hydrated ? "saved" : "initial"} {...props} saved={hydrated ? (saved ?? null) : null} />;
}

function AssessmentRun(props: AssessmentProps & { saved: AttemptDraft | null }) {
  const { kind, id, durationMinutes, passThreshold, retryAfterHours, pool: answerable, draw, saved } = props;
  const course = useCourse();
  const hydrated = useHydrated();
  const record = useProgress((s) => s.assessments[id]);
  const recordAssessment = useProgress((s) => s.recordAssessment);
  const answerQuestion = useProgress((s) => s.answerQuestion);
  const saveAttempt = useProgress((s) => s.saveAttempt);
  const updateAttempt = useProgress((s) => s.updateAttempt);
  const clearAttempt = useProgress((s) => s.clearAttempt);
  const grader = useGrader();
  const t = useT("assessment");
  const answerLabels = useAnswerLabels();
  const locale = useLocale();
  const pct = (x: number) => formatPercent(x, locale);
  const manualCheck = t("manualCheck");

  const gradableTasks = props.tasks.filter(taskGradable);

  /** Report rows: one per drawn question (1 point if correct), then one per graded task. */
  const scoreItems = (qs: ReturnType<typeof drawFor>, outs: Record<string, GradeOutcome>, taskPoints: Record<string, number>): ScoredItem[] => [
    ...qs.map((q, i): ScoredItem => ({
      id: q.question.id,
      kind: "question",
      points: outs[q.question.id]?.correct ? 1 : 0,
      topicId: q.topicId,
      label: t("questionLabel", { n: i + 1 }),
    })),
    ...gradableTasks.map((task): ScoredItem => ({ id: task.id, kind: "task", points: taskPoints[task.id] ?? 0, topicId: null, label: t("taskLabel", { label: task.label }) })),
  ];

  /** The saved attempt, read once: responses re-graded, grader results checked. */
  const [restored] = useState(() => {
    if (!saved) return null;
    const qs = drawFor(answerable, draw, saved.seed);
    const responses: Record<string, Response> = {};
    const outcomes: Record<string, GradeOutcome> = {};
    for (const q of qs) {
      const r = parseResponse(q.question, saved.responses[q.question.id]);
      if (!r) continue;
      responses[q.question.id] = r;
      outcomes[q.question.id] = gradeResponse(q.question, r);
    }
    const taskResults: Record<string, GradeResult> = {};
    for (const [tid, raw] of Object.entries(saved.taskResults)) {
      const r = asGradeResult(raw);
      if (r) taskResults[tid] = r;
    }
    const submitted = saved.status === "submitted";
    return { phase: submitted ? "report" : "running", responses, outcomes, taskResults, items: submitted ? scoreItems(qs, outcomes, saved.taskPoints) : [] } as const;
  });

  const [phase, setPhase] = useState<Phase>(restored?.phase ?? "intro");
  const [seed, setSeed] = useState(saved?.seed ?? 0);
  const [deadline, setDeadline] = useState(saved?.deadline ?? 0);
  const [now, setNow] = useState(() => Date.now());
  const outcomes = useRef<Record<string, GradeOutcome>>(restored?.outcomes ?? {});
  const responses = useRef<Record<string, Response>>(restored?.responses ?? {});
  /** responses the question cards start from (a resumed attempt); empty for a fresh start */
  const [initialResponses, setInitialResponses] = useState<Record<string, Response>>(restored?.responses ?? {});
  const [code, setCode] = useState<Record<string, string>>(saved?.code ?? {});
  const [rubric, setRubric] = useState<Record<string, boolean[]>>(saved?.rubric ?? {});
  const [taskResults, setTaskResults] = useState<Record<string, GradeResult>>(restored?.taskResults ?? {});
  const [items, setItems] = useState<ScoredItem[]>(restored?.items ?? []);
  const [final, setFinal] = useState<Record<string, GradeOutcome>>(restored?.outcomes ?? {});
  const questions = useMemo(() => drawFor(answerable, draw, seed), [answerable, draw, seed]);

  const submitRef = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= deadline) void submitRef.current();
    }, 1000);
    return () => clearInterval(t);
  }, [phase, deadline]);

  const locked = hydrated ? lockRemaining(record?.lockedUntil, now) : 0;

  const start = () => {
    const s = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0 || 1;
    const startCode = Object.fromEntries(props.tasks.map((t) => [t.id, t.files.starter ?? ""]));
    const startRubric = Object.fromEntries(props.tasks.map((t) => [t.id, (t.grading === "manual" ? [manualCheck] : t.rubric).map(() => false)]));
    const end = Date.now() + durationMinutes * 60_000;
    outcomes.current = {};
    responses.current = {};
    setInitialResponses({});
    setSeed(s);
    setCode(startCode);
    setRubric(startRubric);
    setTaskResults({});
    setDeadline(end);
    setNow(Date.now());
    setPhase("running");
    saveAttempt(id, { status: "running", seed: s, deadline: end, responses: {}, code: startCode, rubric: startRubric, taskPoints: {}, taskResults: {} } satisfies AttemptDraft);
  };

  const changeCode = (key: string, value: string) => {
    const next = { ...code, [key]: value };
    setCode(next);
    updateAttempt(id, { code: next });
  };

  const toggleRubric = (taskId: string, i: number) => {
    const next = { ...rubric, [taskId]: (rubric[taskId] ?? []).map((x, j) => (j === i ? !x : x)) };
    setRubric(next);
    updateAttempt(id, { rubric: next });
  };

  const backToStart = () => {
    clearAttempt(id);
    setPhase("intro");
  };

  const submit = useCallback(async () => {
    if (phase !== "running") return;
    setPhase("grading");
    const results: typeof taskResults = {};
    const taskPoints: Record<string, number> = {};
    const gradedOk: Record<string, boolean> = {};
    for (const t of gradableTasks) {
      let pts = 0;
      if (t.grading === "self-rubric" || t.grading === "manual") {
        const r = rubric[t.id] ?? [];
        pts = r.length ? r.filter(Boolean).length / r.length : 0;
      } else {
        const res = await grader.run([code[t.id] ?? ""], [t.files.visible, t.files.hidden].filter((x): x is string => Boolean(x)));
        results[t.id] = res;
        const n = res.results.length;
        pts = res.load_error || !n ? 0 : res.results.filter((r) => r.status === "pass").length / n;
      }
      gradedOk[t.id] = pts >= 1;
      taskPoints[t.id] = pts;
    }
    const scored = scoreItems(questions, outcomes.current, taskPoints);
    updateAttempt(id, { status: "submitted", taskPoints, taskResults: results });
    setTaskResults(results);
    setItems(scored);
    setFinal({ ...outcomes.current });
    const score = totalScore(scored);
    recordAssessment(id, score, passThreshold, retryAfterHours, gradedOk);
    for (const q of questions) answerQuestion(q.question.id, Boolean(outcomes.current[q.question.id]?.correct), "test", course.reviewDays);
    setPhase("report");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scoreItems is rebuilt each render from gradableTasks and t, both listed
  }, [phase, questions, gradableTasks, rubric, code, grader, recordAssessment, updateAttempt, id, passThreshold, retryAfterHours, answerQuestion, course.reviewDays, t]);

  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);
  const remaining = deadline - now;

  const renderWidget = (w: string, params: Record<string, unknown>, onOutput: (n: string, v: number) => void) => <LabHost id={w as WidgetId} params={params} variant="lesson" onOutput={onOutput} />;

  const startLabel = kind === "diagnostic" ? t("start.diagnostic") : kind === "final-exam" ? t("start.exam") : t("start.test");

  if (phase === "intro") {
    const count = props.draw ? Math.min(props.draw.count, answerable.length) : answerable.length;
    return (
      <Card className="space-y-4" data-testid="assessment-intro">
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          <li>
            <span className="text-muted-foreground">{t("intro.timeLimit")}</span> {t("minutes", { count: durationMinutes })}
          </li>
          <li>
            <span className="text-muted-foreground">{t("intro.passMark")}</span> {pct(passThreshold)}
          </li>
          <li>
            <span className="text-muted-foreground">{t("intro.questions")}</span> {count}
            {props.draw && props.draw.count > answerable.length ? ` ${t("intro.ofPlanned", { count: props.draw.count })}` : ""}
            {props.draw?.randomised ? `, ${t("intro.randomlyDrawn")}` : ""}
          </li>
          <li>
            <span className="text-muted-foreground">{t("intro.gradedTasks")}</span> {gradableTasks.length}
            {props.tasks.length > gradableTasks.length ? ` ${t("intro.tasksComingSoon", { count: props.tasks.length - gradableTasks.length })}` : ""}
          </li>
        </ul>
        {hydrated && record && (
          <p className="text-sm">
            {t("intro.bestScore")} <strong>{pct(record.best)}</strong> {record.passed ? <Badge tone="success">{t("passedBadge")}</Badge> : <Badge tone="danger">{t("notPassedBadge")}</Badge>} ·{" "}
            {t("intro.attempts", { count: record.attempts.length })}
          </p>
        )}
        {locked > 0 ? (
          <p role="status" className="text-sm text-warning" data-testid="retry-lock">
            {t("intro.locked", { time: formatDuration(locked), hours: retryAfterHours })}
          </p>
        ) : count + gradableTasks.length === 0 ? (
          <ComingSoon>{t("intro.noQuestions")}</ComingSoon>
        ) : (
          <Button onClick={start} data-testid="assessment-start">
            {startLabel}
          </Button>
        )}
      </Card>
    );
  }

  if (phase === "running" || phase === "grading") {
    return (
      <div className="space-y-6" data-testid="assessment-running">
        <div className="sticky top-14 z-10 flex items-center justify-between rounded-lg border border-border bg-card/95 px-4 py-2 backdrop-blur">
          <span className="text-sm text-muted-foreground">{t("seed", { seed })}</span>
          <span role="timer" aria-live="off" aria-label={t("timeLeft")} className={cn("font-mono text-lg tabular-nums", remaining < 60_000 && "text-danger")} data-testid="assessment-timer">
            {formatDuration(remaining)}
          </span>
          <Button onClick={() => void submit()} disabled={phase === "grading"} data-testid="assessment-submit">
            {phase === "grading" ? t("grading.running") : t("submit")}
          </Button>
        </div>
        {phase === "grading" && <GraderStatusLine status={grader.status} error={grader.error} />}
        <ol className="space-y-4">
          {questions.map((q, i) => (
            <li key={q.question.id}>
              <Card>
                <p className="mb-2 text-xs text-muted-foreground">{q.topicTitle}</p>
                <QuestionCard
                  question={q.question}
                  index={i}
                  mode="exam"
                  renderWidget={renderWidget}
                  initialResponse={initialResponses[q.question.id]}
                  initialCode={code[q.question.id]}
                  onCodeChange={(v) => changeCode(q.question.id, v)}
                  onChange={(o, r) => {
                    outcomes.current[q.question.id] = o;
                    responses.current = { ...responses.current, [q.question.id]: r };
                    updateAttempt(id, { responses: responses.current });
                  }}
                />
              </Card>
            </li>
          ))}
        </ol>
        {props.tasks.length > 0 && (
          <section className="space-y-4" aria-label={t("gradedTasks")}>
            <h2 className="text-lg font-semibold">{t("gradedTasks")}</h2>
            {props.tasks.map((task) => (
              <Card key={task.id} className="space-y-3" data-testid="graded-task">
                <div className="flex items-center gap-2">
                  <Badge tone="primary">{t("taskLabel", { label: task.label })}</Badge>
                  <Badge>{t(`grading.${task.grading}`)}</Badge>
                </div>
                {task.statementFallback && (
                  <p className="text-xs text-muted-foreground" data-testid="not-translated">
                    {t("statementNotTranslated")}
                  </p>
                )}
                <div className="prose-rd" lang={task.statementFallback ? "en" : undefined}>
                  {task.statement}
                </div>
                {taskGradable(task) && <TaskExamples examples={task.examples ?? []} />}
                {!taskGradable(task) ? (
                  <ComingSoon>{t("taskComingSoon")}</ComingSoon>
                ) : task.grading === "self-rubric" || task.grading === "manual" ? (
                  <fieldset className="space-y-1">
                    <legend className="mb-1 text-sm font-medium">{t("selfCheck")}</legend>
                    {(rubric[task.id] ?? []).map((v, i) => (
                      <label key={i} className="flex items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={v}
                          onChange={() => toggleRubric(task.id, i)}
                        />
                        {task.grading === "manual" ? manualCheck : task.rubric[i]}
                      </label>
                    ))}
                  </fieldset>
                ) : (
                  <CodeEditor label={t("editorFor", { label: task.label })} value={code[task.id] ?? ""} onChange={(v) => changeCode(task.id, v)} />
                )}
              </Card>
            ))}
          </section>
        )}
      </div>
    );
  }

  // report
  const score = totalScore(items);
  const passed = score >= passThreshold;
  const byTopic = scoreByTopic(items, props.topicTitles);
  const byAc = scoreByCriterion(items, props.criteria, id);
  const areas = props.onFail?.areas?.length ? scoreAreas(props.onFail.areas, new Set(questions.map((q) => q.question.id)), (qid) => Boolean(final[qid]?.correct)) : null;
  const linkList = (links: LinkItem[]) => (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {links.map((l) => (
        <li key={l.title}>
          {l.url ? (
            <a className="text-primary underline" href={l.url} target="_blank" rel="noreferrer">
              {l.title}
            </a>
          ) : (
            l.title
          )}
          {l.note && <span className="text-muted-foreground"> · {l.note}</span>}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="space-y-6" data-testid="assessment-report">
      <Card className="space-y-2">
        <p className="text-sm text-muted-foreground">{t("report.yourScore")}</p>
        <p className="text-4xl font-bold tabular-nums" data-testid="assessment-score">
          {pct(score)}
        </p>
        <p className={cn("font-semibold", passed ? "text-success" : "text-danger")} data-testid="assessment-verdict" data-passed={passed ? "true" : "false"}>
          {passed ? t("report.passed") : t("report.notPassed")} ({t("report.passMark", { percent: pct(passThreshold) })})
        </p>
        {!passed && retryAfterHours > 0 && <p className="text-sm text-muted-foreground">{t("report.retryIn", { count: retryAfterHours })}</p>}
        {passed && props.next && (
          <Link href={props.next.href} className="text-sm text-primary underline">
            {props.next.label} →
          </Link>
        )}
      </Card>

      {areas ? (
        <Card className="space-y-3" data-testid="refreshers">
          <h2 className="text-lg font-semibold">{t("refreshers.byArea")}</h2>
          {!passed && <p className="text-sm">{props.onFail!.text}</p>}
          <ul className="space-y-3">
            {areas.map((a) => (
              <li key={a.area.id} className="rounded-lg border border-border p-3" data-area={a.area.id} data-weak={a.weak ? "true" : "false"}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{a.area.title}</span>
                  <span className={cn("text-sm tabular-nums", a.score === null ? "text-muted-foreground" : a.weak ? "text-danger" : "text-success")}>
                    {a.score === null ? t("refreshers.notAsked") : `${pct(a.score)} (${a.correct}/${a.asked})`}
                  </span>
                </div>
                {a.weak && (
                  <div className="mt-2 space-y-2">
                    {a.area.topics.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">{t("refreshers.inCourse")}</p>
                        <ul className="list-disc space-y-1 pl-5 text-sm" data-testid="refresher-topics">
                          {a.area.topics.map((tp) => (
                            <li key={tp.id}>
                              <Link className="text-primary underline" href={tp.href}>
                                {tp.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {a.area.links.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">{t("refreshers.external")}</p>
                        {linkList(a.area.links)}
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        !passed &&
        props.onFail && (
          <Card className="space-y-2" data-testid="refreshers">
            <h2 className="text-lg font-semibold">{t("refreshers.title")}</h2>
            <p className="text-sm">{props.onFail.text}</p>
            {linkList(props.onFail.links)}
          </Card>
        )
      )}

      {byAc.length > 0 && (
        <Card>
          <h2 className="mb-3 text-lg font-semibold">{t("report.byCriterion")}</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted-foreground">
                <th className="py-1 pr-2 font-medium">{t("report.topic")}</th>
                <th className="py-1 pr-2 font-medium">{t("report.criterion")}</th>
                <th className="py-1 text-right font-medium">{t("report.score")}</th>
              </tr>
            </thead>
            <tbody>
              {byAc.map((r) => (
                <tr key={`${r.topicId}-${r.acId}`} className="border-t border-border align-top">
                  <td className="py-1.5 pr-2 whitespace-nowrap">{r.topicTitle}</td>
                  <td className="py-1.5 pr-2">{r.text}</td>
                  <td className={cn("py-1.5 text-right tabular-nums", r.score >= passThreshold ? "text-success" : "text-danger")}>{pct(r.score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {byTopic.length > 0 && (
        <Card>
          <h2 className="mb-3 text-lg font-semibold">{t("report.byTopic")}</h2>
          <ul className="space-y-1 text-sm">
            {byTopic.map((x) => (
              <li key={x.topicId} className="flex justify-between gap-2">
                <span>{x.title}</span>
                <span className="tabular-nums">
                  {pct(x.score)} <span className="text-muted-foreground">({t("report.items", { count: x.items })})</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 text-lg font-semibold">{t("report.answers")}</h2>
        <ol className="space-y-3 text-sm">
          {questions.map((q, i) => {
            const ok = final[q.question.id]?.correct;
            const ans = answerText(q.question, answerLabels);
            return (
              <li key={q.question.id} className="border-b border-border pb-2">
                <span className={cn("mr-2 font-bold", ok ? "text-success" : "text-danger")} aria-label={ok ? t("report.correct") : t("report.wrong")}>
                  {ok ? "✓" : "✗"}
                </span>
                {i + 1}. {q.question.prompt}
                {ans && <div className="text-muted-foreground">{t("report.answer", { answer: ans })}</div>}
                {q.question.explanation && <div className="text-muted-foreground">{q.question.explanation}</div>}
              </li>
            );
          })}
        </ol>
        {Object.entries(taskResults).map(([tid, r]) => {
          const task = props.tasks.find((x) => x.id === tid)!;
          return (
            <div key={tid} className="mt-4">
              <p className="mb-1 font-medium">{t("taskLabel", { label: task.label })}</p>
              <TestResults result={r} visibleNames={testNames(task.files.visible)} />
            </div>
          );
        })}
      </Card>
      <Button variant="secondary" onClick={backToStart}>
        {t("report.backToStart")}
      </Button>
    </div>
  );
}
