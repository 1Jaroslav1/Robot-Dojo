import type { TaskExample } from "@/shared/content/types";
import { useT } from "@/shared/i18n";

/**
 * Worked examples of a coding task: for each function, a complete call (example input) and the value
 * the reference solution returns (example output).
 */
export function TaskExamples({ examples }: { examples: TaskExample[] }) {
  const t = useT("task");
  if (examples.length === 0) return null;
  return (
    <section className="space-y-3 rounded-lg border border-border bg-muted/40 p-3" aria-label={t("examples.title")} data-testid="task-examples">
      <div>
        <h4 className="text-sm font-semibold">{t("examples.title")}</h4>
        <p className="text-xs text-muted-foreground">{t("examples.intro")}</p>
      </div>
      <ol className="space-y-3">
        {examples.map((e) => (
          <li key={e.function} className="space-y-1.5" data-testid="task-example" data-function={e.function}>
            <p className="text-xs font-medium text-muted-foreground">
              <code className="font-mono">{e.function}</code>
            </p>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{t("examples.input")}</p>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-card p-2 font-mono text-xs" data-testid="task-example-input">
                <code>{e.call}</code>
              </pre>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{t("examples.output")}</p>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-card p-2 font-mono text-xs" data-testid="task-example-output">
                <code>{e.result}</code>
              </pre>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
