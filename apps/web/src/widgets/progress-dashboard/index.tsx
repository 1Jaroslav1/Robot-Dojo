"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { QuestionRef } from "@/shared/content/types";
import { useCourse } from "@/entities/course";
import { useProgress, useHydrated, beltsFor, badgesFor, moduleProgress, moduleSteps, moduleDone, standardModules, dueReviews, diagnosticPassed, moduleZero, foundationsPassed, DAY_MS, useProgressData } from "@/entities/progress";
import { QuestionCard } from "@/features/answer-quick-check";
import { LabHost } from "@/widgets/lab-host";
import type { WidgetId } from "@/shared/lab/contract";
import { useRoutes } from "@/shared/config/use-routes";
import { useLocale, useT } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { formatInDays, formatPercent } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";

/** Literal class names, so Tailwind sees every belt colour token. */
const BELT_CLASS: Record<string, string> = {
  white: "bg-belt-white",
  yellow: "bg-belt-yellow",
  orange: "bg-belt-orange",
  green: "bg-belt-green",
  blue: "bg-belt-blue",
  brown: "bg-belt-brown",
  black: "bg-belt-black",
};

export function ProgressDashboard({ questions }: { questions: QuestionRef[] }) {
  const idx = useCourse();
  const hydrated = useHydrated();
  const p = useProgressData();
  const answerQuestion = useProgress((s) => s.answerQuestion);
  const resetProgress = useProgress((s) => s.reset);
  const synced = useProgress((s) => s.ownerUid !== null);
  const t = useT("progress");
  const tc = useT("common");
  const locale = useLocale();
  const routes = useRoutes();
  const pct = (x: number) => formatPercent(x, locale);
  const [now] = useState(() => Date.now());
  const [session, setSession] = useState<{ ids: string[]; i: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const byId = useMemo(() => new Map(questions.map((q) => [q.question.id, q])), [questions]);

  if (!hydrated) return <p className="text-sm text-muted-foreground">{t("loading")}</p>;

  const due = dueReviews(p.review, now).filter((id) => byId.has(id));
  const upcoming = Object.entries(p.review)
    .filter(([id, r]) => r.due > now && byId.has(id))
    .sort((a, b) => a[1].due - b[1].due);

  const renderWidget = (w: string, params: Record<string, unknown>, onOutput: (n: string, v: number) => void) => <LabHost id={w as WidgetId} params={params} variant="lesson" onOutput={onOutput} />;

  return (
    <div className="space-y-10">
      {idx.subjects.map((s) => {
        const belts = beltsFor(p, s, idx.belts, idx.passRules);
        const badges = badgesFor(p, s, idx.passRules);
        const m0 = moduleZero(s);
        return (
          <div key={s.id} className="space-y-8">
            {belts.length > 0 ? (
              <section aria-labelledby={`belts-${s.id}`} className="space-y-3">
                <h2 id={`belts-${s.id}`} className="text-xl font-semibold">
                  {t("beltsHeading", { subject: s.title })}
                </h2>
                <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7" data-testid="belts">
                  {belts.map(({ belt, earned }) => (
                    <li key={belt.id} data-belt={belt.id} data-earned={earned ? "true" : "false"}>
                      <Card className={cn("flex flex-col items-center gap-2 p-3 text-center", earned ? "border-success" : "border-dashed")}>
                        <span aria-hidden className={cn("h-3 w-full rounded-full border border-border", BELT_CLASS[belt.id] ?? "bg-muted", !earned && "opacity-40")} />
                        <span className="text-sm font-semibold">{t(`belts.${belt.id}`)}</span>
                        <span className="text-xs text-muted-foreground">
                          {belt.requirement.kind === "diagnostic_passed"
                            ? t("requirements.diagnostic")
                            : belt.requirement.kind === "modules_done"
                              ? t("requirements.modules", { list: belt.requirement.modules.map((m) => `M${s.modules.find((x) => x.id === m)?.number ?? m}`).join(" + ") })
                              : t("requirements.final")}
                        </span>
                        <span className="sr-only">{earned ? t("earned") : t("notEarned")}</span>
                      </Card>
                    </li>
                  ))}
                </ol>
              </section>
            ) : (
              // belts are defined per subject; without them the title still has to name the subject
              <h2 className="text-xl font-semibold">{s.title}</h2>
            )}

            <section aria-labelledby={`badges-${s.id}`} className="space-y-3">
              <h2 id={`badges-${s.id}`} className="text-xl font-semibold">
                {t("badgesHeading")}
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-testid="badges">
                {badges.map((b) => (
                  <li key={b.id} data-badge={b.id} data-earned={b.earned ? "true" : "false"} className={cn("rounded-lg border p-3", b.earned ? "border-success" : "border-dashed border-border")}>
                    <p className="text-sm font-semibold">
                      {b.earned ? "★ " : "☆ "}
                      {t(`badges.${b.kind}.title`, b.vars)}
                    </p>
                    <p className="text-xs text-muted-foreground">{t(`badges.${b.kind}.description`, b.vars)}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby={`modules-${s.id}`} className="space-y-3">
              <h2 id={`modules-${s.id}`} className="text-xl font-semibold">
                {t("modulesHeading")}
              </h2>
              <p className="text-sm">
                {t("diagnosticLabel")}{" "}
                {diagnosticPassed(p, s) ? (
                  <Badge tone="success">{t("status.passed")}</Badge>
                ) : (
                  <Link className="text-primary underline" href={routes.diagnostic(s.id)}>
                    {t("status.notPassedYet")}
                  </Link>
                )}
                {m0?.testId && (
                  <>
                    {" · "}
                    {t("foundationsLabel")}{" "}
                    {foundationsPassed(p, s) ? (
                      <Badge tone="success">{t("status.passed")}</Badge>
                    ) : (
                      <Link className="text-primary underline" href={routes.moduleTest(s.id, m0.slug)}>
                        {t("status.notPassedYet")}
                      </Link>
                    )}
                  </>
                )}
              </p>
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="py-1 pr-2 font-medium">{t("table.module")}</th>
                    <th className="py-1 pr-2 font-medium">{t("table.topics")}</th>
                    <th className="py-1 pr-2 font-medium">{t("table.project")}</th>
                    <th className="py-1 pr-2 font-medium">{t("table.test")}</th>
                    <th className="py-1 font-medium">{t("table.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {standardModules(s).map((m) => {
                    const mp = moduleProgress(p, m, idx.passRules);
                    const steps = moduleSteps(p, m, idx.passRules);
                    const test = m.testId ? p.assessments[m.testId] : undefined;
                    return (
                      <tr key={m.id} className="border-t border-border" data-module={m.id}>
                        <td className="py-2 pr-2">
                          <Link className="hover:underline" href={routes.module(s.id, m.slug)}>
                            M{m.number} {m.title}
                          </Link>
                        </td>
                        <td className="w-60 py-2 pr-2">
                          <ProgressBar
                            value={steps.done}
                            max={steps.total}
                            text={tc("progressSummary", { percent: pct(steps.total ? steps.done / steps.total : 0), done: mp.done, total: mp.total })}
                            label={t("moduleProgress", { number: m.number })}
                          />
                        </td>
                        <td className="py-2 pr-2">{m.projectId && p.projects[m.projectId]?.passed ? t("status.passed") : "—"}</td>
                        <td className="py-2 pr-2 tabular-nums">{test ? pct(test.best) : "—"}</td>
                        <td className="py-2">{moduleDone(p, m, idx.passRules) ? <Badge tone="success">{t("status.done")}</Badge> : <Badge>{t("status.open")}</Badge>}</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t border-border">
                    <td className="py-2 pr-2">{t("finalExam")}</td>
                    <td />
                    <td />
                    <td className="py-2 pr-2 tabular-nums">{p.assessments[s.finalExam.id] ? pct(p.assessments[s.finalExam.id].best) : "—"}</td>
                    <td className="py-2">{p.assessments[s.finalExam.id]?.passed ? <Badge tone="success">{t("status.passed")}</Badge> : <Badge>{t("status.open")}</Badge>}</td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>
        );
      })}

      <section aria-labelledby="review-h" className="space-y-3" data-testid="review-queue">
        <h2 id="review-h" className="text-xl font-semibold">
          {t("review.heading")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("review.intro", { days: new Intl.ListFormat(locale, { type: "conjunction" }).format(idx.reviewDays.map(String)) })}</p>
        {session ? (
          session.i < session.ids.length ? (
            <Card className="space-y-3" data-testid="review-session">
              <p className="text-sm text-muted-foreground">
                {t("review.of", { n: session.i + 1, total: session.ids.length })} · {byId.get(session.ids[session.i])?.topicTitle}
              </p>
              <ReviewQuestion
                key={session.ids[session.i]}
                q={byId.get(session.ids[session.i])!}
                renderWidget={renderWidget}
                onFirstAnswer={(ok) => answerQuestion(session.ids[session.i], ok, "review", idx.reviewDays)}
              />
              <Button onClick={() => setSession({ ...session, i: session.i + 1 })}>{t("review.next")}</Button>
            </Card>
          ) : (
            <Card className="space-y-2">
              <p className="font-semibold">{t("review.done")}</p>
              <Button variant="secondary" onClick={() => setSession(null)}>
                {t("review.close")}
              </Button>
            </Card>
          )
        ) : (
          <div className="space-y-3">
            <p className="text-sm" role="status">
              {t("review.status", { due: due.length, count: upcoming.length })}
            </p>
            <Button onClick={() => setSession({ ids: due, i: 0 })} disabled={!due.length} data-testid="review-now">
              {t("review.now")}
            </Button>
            {upcoming.length > 0 && (
              <ul className="space-y-1 text-sm">
                {upcoming.slice(0, 20).map(([id, r]) => (
                  <li key={id} className="flex justify-between gap-2">
                    <span className="truncate">{byId.get(id)?.question.prompt}</span>
                    <span className="shrink-0 text-muted-foreground">{formatInDays(Math.max(1, Math.ceil((r.due - now) / DAY_MS)), locale)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="border-t border-border pt-6">
        {confirmReset ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>{t(synced ? "reset.confirmAccount" : "reset.confirm")}</span>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
              }}
            >
              {t("reset.delete")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
              {t("reset.cancel")}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
            {t("reset.button")}
          </Button>
        )}
      </section>
    </div>
  );
}

/** Only the first answer of a review counts for scheduling; retries are for learning. */
function ReviewQuestion({ q, onFirstAnswer, renderWidget }: { q: QuestionRef; onFirstAnswer: (ok: boolean) => void; renderWidget: (w: string, params: Record<string, unknown>, onOutput: (n: string, v: number) => void) => React.ReactNode }) {
  const [answered, setAnswered] = useState(false);
  return (
    <QuestionCard
      question={q.question}
      renderWidget={renderWidget}
      onAnswered={(ok) => {
        if (!answered) {
          setAnswered(true);
          onFirstAnswer(ok);
        }
      }}
    />
  );
}
