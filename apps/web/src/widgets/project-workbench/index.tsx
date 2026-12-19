"use client";
import { useMemo, useState } from "react";
import { useGrader, type GradeResult } from "@robot-dojo/rd-grader";
import { useProgress, useHydrated } from "@/entities/progress";
import { GraderStatusLine, TestResults } from "@/features/run-task";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { CodeEditor } from "@/shared/ui/code-editor";
import { ComingSoon } from "@/shared/ui/coming-soon";
import { Plot, SeriesBuffer } from "@/shared/lab";
import { cn } from "@/shared/lib/cn";
import { useT } from "@/shared/i18n";

export interface ProjectFile {
  name: string;
  source: string;
}

/**
 * Criterion status from test names: a test named test_<pcid>_... (e.g. test_pc1_fk_matches) counts for that
 * criterion. Criteria without a matching test follow the overall result.
 */
export function criteriaFromResult(criteria: { id: string }[], r: GradeResult): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const c of criteria) {
    const mine = r.results.filter((t) => t.name.toLowerCase().startsWith(`test_${c.id.toLowerCase()}_`) || t.name.toLowerCase() === `test_${c.id.toLowerCase()}`);
    out[c.id] = mine.length ? mine.every((t) => t.status === "pass") : r.ok;
  }
  return out;
}

const X_KEYS = ["t", "time", "x", "s"];

export function ProjectWorkbench({ projectId, files, hiddenTests, solution, criteria }: { projectId: string; files: ProjectFile[]; hiddenTests: string | null; solution: string | null; criteria: { id: string; text: string }[] }) {
  const hydrated = useHydrated();
  const t = useT("project");
  const drafts = useProgress((s) => s.drafts);
  const saveDraft = useProgress((s) => s.saveDraft);
  const record = useProgress((s) => s.projects[projectId]);
  const recordProject = useProgress((s) => s.recordProject);
  const grader = useGrader();
  const [active, setActive] = useState(0);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [result, setResult] = useState<GradeResult | null>(null);
  const [showSolution, setShowSolution] = useState(false);

  const key = (f: ProjectFile) => `${projectId}:${f.name}`;
  const source = (f: ProjectFile) => edits[f.name] ?? (hydrated ? (drafts[key(f)] ?? f.source) : f.source);

  const viz = useMemo(() => {
    if (!result || !Object.keys(result.viz).length) return null;
    const xKey = X_KEYS.find((k) => k in result.viz);
    const series = Object.entries(result.viz)
      .filter(([k]) => k !== xKey)
      .map(([label, values]) => ({ label, values }));
    if (!series.length) return null;
    const n = Math.max(...series.map((s) => s.values.length));
    const x = xKey ? result.viz[xKey] : undefined;
    const xs = x && x.length === n ? x : Array.from({ length: n }, (_, i) => i);
    const xLabel = xKey === "t" || xKey === "time" ? t("time") : (xKey ?? t("sample"));
    // Buffer names are the CSV column ids: the raw viz keys.
    const buffer = new SeriesBuffer([xKey ?? "sample", ...series.map((s) => s.label)], Math.max(2, n));
    buffer.set([xs, ...series.map((s) => s.values)]);
    return { buffer, xLabel };
  }, [result, t]);

  if (!files.length || !hiddenTests) return <ComingSoon>{t("filesComingSoon")}</ComingSoon>;

  const run = async () => {
    setResult(null);
    const r = await grader.run(
      files.map((f) => source(f)),
      [hiddenTests],
    );
    setResult(r);
    if (!r.infraError) recordProject(projectId, r.ok, criteriaFromResult(criteria, r));
  };

  const status = hydrated ? record?.criteria : undefined;
  const busy = grader.status === "loading" || grader.status === "running";

  return (
    <div className="space-y-4" data-testid="project-workbench">
      <div role="tablist" aria-label={t("tabs")} className="flex flex-wrap gap-1 border-b border-border">
        {files.map((f, i) => (
          <button
            key={f.name}
            role="tab"
            id={`tab-${i}`}
            aria-selected={i === active}
            aria-controls={`panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            className={cn("rounded-t-md px-3 py-1.5 font-mono text-sm", i === active ? "border border-b-0 border-border bg-card font-semibold" : "text-muted-foreground hover:bg-muted")}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") setActive((a) => (a + 1) % files.length);
              if (e.key === "ArrowLeft") setActive((a) => (a - 1 + files.length) % files.length);
            }}
          >
            {f.name}
          </button>
        ))}
      </div>
      {files.map((f, i) => (
        <div key={f.name} role="tabpanel" id={`panel-${i}`} aria-labelledby={`tab-${i}`} hidden={i !== active}>
          {i === active && (
            <CodeEditor
              label={t("editorFor", { name: f.name })}
              value={source(f)}
              minHeight="20rem"
              onChange={(v) => {
                setEdits((e) => ({ ...e, [f.name]: v }));
                saveDraft(key(f), v);
              }}
            />
          )}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => void run()} disabled={busy} data-testid="project-run">
          {t("run")}
        </Button>
        {hydrated && record?.passed && <Badge tone="success">{t("passed")}</Badge>}
        <span className="text-xs text-muted-foreground">{t("runOrder")}</span>
      </div>
      <GraderStatusLine status={grader.status} error={grader.error} />
      <section aria-labelledby="pc-h" className="space-y-2">
        <h3 id="pc-h" className="font-semibold">
          {t("passCriteria")}
        </h3>
        <ul className="space-y-1">
          {criteria.map((c) => {
            const ok = status?.[c.id];
            return (
              <li key={c.id} className="flex items-start gap-2 text-sm" data-testid="pass-criterion" data-met={ok ? "true" : "false"}>
                <span aria-hidden className={cn("font-bold", ok ? "text-success" : ok === false ? "text-danger" : "text-muted-foreground")}>
                  {ok ? "✓" : ok === false ? "✗" : "○"}
                </span>
                <span>
                  <span className="sr-only">{ok ? t("met") : t("notMet")}</span>
                  {c.text}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      {result && <TestResults result={result} />}
      {viz && (
        <section aria-label={t("simulation")} className="rounded-lg border border-border p-3">
          <Plot buffer={viz.buffer} xLabel={viz.xLabel} yLabel={t("value")} title={t("yourRun")} height={240} exportCsv={false} />
        </section>
      )}
      {solution && hydrated && record?.passed && (
        <div>
          {showSolution ? (
            <CodeEditor label={t("solution")} value={solution} readOnly />
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setShowSolution(true)}>
              {t("compare")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
