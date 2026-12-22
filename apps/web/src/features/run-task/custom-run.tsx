"use client";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { GradeResult } from "@robot-dojo/rd-grader";
import type { TaskExample } from "@/shared/content/types";
import { useT } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";
import { buildCustomTest, parseCustomOutput } from "./custom-input";
import { caseForFunction, composeInput, initialCases, parseSignatures, type TestCase } from "./test-cases";
import { TestResults } from "./test-results";

export interface CustomRunProps {
  code: string;
  starter: string;
  solution: string | null;
  examples: TaskExample[];
  busy: boolean;
  run: (learner: string[], tests: string[]) => Promise<GradeResult>;
}

type Entry = TestCase & { id: number };
/** the input is kept so that a result disappears once its case is edited */
type Runs = Record<number, { input: string; grade: GradeResult }>;

function read(grade: GradeResult) {
  const { printed, outcome } = parseCustomOutput(grade.stdout);
  // without a comparison the run itself failed (load error, time limit)
  const status = !outcome ? "failed" : outcome.match === false || (outcome.match === null && outcome.error) ? "failed" : outcome.match ? "passed" : "unknown";
  return { printed, outcome, status } as const;
}

const DOT = { passed: "bg-success", failed: "bg-danger", unknown: "bg-muted-foreground" } as const;

/** LeetCode-style test cases: the learner edits the arguments, then runs one case or all of them. */
export function CustomRun({ code, starter, solution, examples, busy, run }: CustomRunProps) {
  const t = useT("task");
  const panelId = useId();
  const signatures = parseSignatures(starter);
  const [cases, setCases] = useState<Entry[]>(() => initialCases(starter, examples).map((c, i) => ({ ...c, id: i })));
  const nextId = useRef(cases.length);
  const [selected, setSelected] = useState(0);
  const [view, setView] = useState<"cases" | "result">("cases");
  const [runs, setRuns] = useState<Runs>({});
  const [running, setRunning] = useState(false);

  const index = Math.max(0, cases.findIndex((c) => c.id === selected));
  const current = cases[index];
  const disabled = busy || running;
  const fresh = (c: Entry) => (runs[c.id]?.input === composeInput(c) ? read(runs[c.id].grade) : null);
  const done = cases.map(fresh).filter((r) => r !== null);
  const shown = fresh(current);

  async function handleRun(targets: Entry[]) {
    const queue = targets.filter((c) => composeInput(c).trim());
    if (disabled || queue.length === 0) return;
    setRunning(true);
    setView("result");
    setRuns((r) => Object.fromEntries(Object.entries(r).filter(([id]) => !queue.some((c) => c.id === Number(id)))));
    try {
      for (const c of queue) {
        const input = composeInput(c);
        const grade = await run([code], [buildCustomTest(input, solution)]);
        setRuns((r) => ({ ...r, [c.id]: { input, grade } }));
      }
    } finally {
      setRunning(false);
    }
  }

  function update(next: TestCase) {
    setCases((all) => all.map((c) => (c.id === current.id ? { ...next, id: c.id } : c)));
  }

  /** as on LeetCode, a new case starts as a copy of the selected one */
  function addCase() {
    const id = nextId.current++;
    setCases((all) => [...all, { ...current, id }]);
    setSelected(id);
    setView("cases");
  }

  function removeCase() {
    const rest = cases.filter((c) => c.id !== current.id);
    setCases(rest);
    setSelected(rest[Math.min(index, rest.length - 1)].id);
  }

  function handleKeys(e: KeyboardEvent) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void handleRun([current]);
    }
  }

  function handleTabKeys(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + cases.length) % cases.length;
    setSelected(cases[next].id);
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  return (
    <section className="overflow-hidden rounded-lg border border-border" aria-label={t("custom.title")} data-testid="custom-run" onKeyDown={handleKeys}>
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted px-2 py-1">
        {(["cases", "result"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            className={cn("cursor-pointer rounded-md px-2 py-1 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring", view === v ? "bg-card" : "text-muted-foreground")}
            onClick={() => setView(v)}
            data-testid={`view-${v}`}
          >
            {t(`custom.${v}`)}
          </button>
        ))}
      </div>
      <div className="space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-1">
          <div role="tablist" aria-label={t("custom.title")} className="flex flex-wrap items-center gap-1" onKeyDown={handleTabKeys}>
            {cases.map((c, i) => {
              const status = view === "result" ? fresh(c)?.status : undefined;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  id={`${panelId}-tab-${c.id}`}
                  aria-selected={c.id === current.id}
                  aria-controls={panelId}
                  tabIndex={c.id === current.id ? 0 : -1}
                  className={cn("flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring", c.id === current.id ? "bg-muted" : "text-muted-foreground hover:bg-muted")}
                  onClick={() => setSelected(c.id)}
                  data-status={status}
                >
                  {status && <span aria-hidden className={cn("size-1.5 rounded-full", DOT[status])} />}
                  {t("custom.case", { n: i + 1 })}
                  {status && <span className="sr-only">{t(`custom.status.${status}`)}</span>}
                </button>
              );
            })}
          </div>
          <Button variant="ghost" size="sm" aria-label={t("custom.addCase")} title={t("custom.addCase")} onClick={addCase} data-testid="case-add">
            +
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="secondary" size="sm" disabled={disabled} onClick={() => void handleRun(cases)} data-testid="custom-run-all">
              {t("custom.runAll", { total: cases.length })}
            </Button>
            {cases.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                className="px-2 text-danger"
                aria-label={t("custom.removeCase", { n: index + 1 })}
                title={t("custom.removeCase", { n: index + 1 })}
                onClick={removeCase}
                data-testid="case-remove"
              >
                <TrashIcon />
              </Button>
            )}
          </div>
        </div>

        <div role="tabpanel" id={panelId} aria-labelledby={`${panelId}-tab-${current.id}`} className="space-y-2">
          {view === "cases" ? (
            <>
              <p className="text-xs text-muted-foreground">{t("custom.intro")}</p>
              {current.kind === "call" ? (
                <>
                  {signatures.length > 1 ? (
                    <label className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {t("custom.function")}
                      <select
                        className="rounded-md border border-border bg-card px-2 py-1 font-mono text-xs text-foreground"
                        value={current.fn}
                        onChange={(e) => {
                          const signature = signatures.find((s) => s.name === e.target.value);
                          if (signature) update(caseForFunction(signature, examples));
                        }}
                        data-testid="case-function"
                      >
                        {signatures.map((s) => (
                          <option key={s.name} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <p className="font-mono text-xs text-muted-foreground">{current.fn}</p>
                  )}
                  {current.setup && <Field label={t("custom.setup")} value={current.setup} onChange={(setup) => update({ ...current, setup })} />}
                  {current.args.map((a) => (
                    <Field
                      key={`${current.id}-${a.name}`}
                      label={`${a.name} =`}
                      value={a.value}
                      onChange={(value) => update({ ...current, args: current.args.map((x) => (x.name === a.name ? { ...x, value } : x)) })}
                    />
                  ))}
                </>
              ) : (
                <Field label={t("custom.code")} value={current.code} onChange={(next) => update({ kind: "code", code: next })} />
              )}
            </>
          ) : (
            <div aria-live="polite" className="space-y-2">
              {done.length > 1 && (
                <p className="text-sm font-medium" data-testid="custom-summary">
                  {t("custom.summary", { passed: done.filter((r) => r.status === "passed").length, total: done.length })}
                </p>
              )}
              {!shown ? (
                <p className="text-sm text-muted-foreground">{running ? t("custom.running") : t("custom.notRun")}</p>
              ) : !shown.outcome ? (
                <TestResults result={runs[current.id].grade} visibleNames={new Set()} />
              ) : (
                <div className="space-y-2" data-testid="custom-result">
                  {shown.outcome.match !== null && (
                    <p className={cn("text-base font-semibold", shown.outcome.match ? "text-success" : "text-danger")} data-testid="custom-verdict" data-match={shown.outcome.match}>
                      {shown.outcome.match ? (shown.outcome.error ? t("custom.sameError") : t("custom.match")) : t("custom.differ")}
                    </p>
                  )}
                  <Output title={t("custom.input")} text={runs[current.id].input} />
                  {shown.printed.trim() && <Output title={t("results.output")} text={shown.printed} />}
                  <Output title={t("custom.yours")} text={shown.outcome.error ?? shown.outcome.yours ?? t("custom.noValue")} failed={shown.outcome.error !== null} testId="custom-yours" />
                  {(shown.outcome.expected !== null || shown.outcome.expectedError !== null) && (
                    <Output title={t("custom.expected")} text={shown.outcome.expectedError ?? shown.outcome.expected ?? ""} testId="custom-expected" />
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={disabled} onClick={() => void handleRun([current])} data-testid="custom-submit">
            {t("custom.runCase", { n: index + 1 })}
          </Button>
        </div>
      </div>
    </section>
  );
}

function TrashIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1">
      <span className="font-mono text-xs text-muted-foreground">{label}</span>
      <textarea
        className="w-full rounded-lg border border-border bg-muted px-3 py-2 font-mono text-sm"
        rows={Math.min(10, value.split("\n").length)}
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function Output({ title, text, failed, testId }: { title: string; text: string; failed?: boolean; testId?: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{title}</p>
      <pre className={cn("overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-2 font-mono text-xs", failed && "text-danger")} data-testid={testId}>
        <code>{text}</code>
      </pre>
    </div>
  );
}
