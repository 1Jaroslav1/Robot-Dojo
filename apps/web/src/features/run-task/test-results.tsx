"use client";
import type { GradeResult } from "@robot-dojo/rd-grader";
import { cn } from "@/shared/lib/cn";
import { useT } from "@/shared/i18n";

/** Per-test pass/fail list. Names in `hiddenNames` are not in visible test files and are shown generically. */
export function TestResults({ result, visibleNames }: { result: GradeResult; visibleNames?: Set<string> }) {
  const t = useT("task");
  let hiddenN = 0;
  const passed = result.results.filter((r) => r.status === "pass").length;
  return (
    <div className="space-y-2" data-testid="test-results" data-ok={result.ok ? "true" : "false"}>
      <p role="status" className={cn("text-sm font-semibold", result.ok ? "text-success" : "text-danger")}>
        {result.timedOut
          ? t("results.timeout")
          : result.infraError
            ? t("results.infra", { error: result.infraError })
            : result.load_error
              ? t("results.loadError")
              : result.results.length === 0
                ? t("results.none")
                : t("results.passed", { passed, count: result.results.length })}
      </p>
      {result.load_error && <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded bg-muted p-2 text-xs">{result.load_error}</pre>}
      <ul className="space-y-1">
        {result.results.map((r, i) => {
          const hidden = visibleNames && !visibleNames.has(r.name);
          const name = hidden ? t("results.hidden", { n: ++hiddenN }) : r.name;
          return (
            <li key={`${r.name}-${i}`} data-testid="test-result" data-status={r.status} className="rounded border border-border p-2 text-sm">
              <span className={cn("mr-2 font-mono text-xs font-bold", r.status === "pass" ? "text-success" : "text-danger")}>
                {r.status === "pass" ? "PASS" : r.status === "fail" ? "FAIL" : "ERROR"}
              </span>
              <span className="font-mono">{name}</span>
              {r.message && <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap text-xs text-muted-foreground">{r.message}</pre>}
            </li>
          );
        })}
      </ul>
      {result.stdout && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground">{t("results.output")}</summary>
          <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-muted p-2">{result.stdout}</pre>
        </details>
      )}
    </div>
  );
}

export function testNames(src: string | null | undefined): Set<string> {
  const s = new Set<string>();
  if (src) for (const m of src.matchAll(/^def\s+(test_\w+)\s*\(/gm)) s.add(m[1]);
  return s;
}
