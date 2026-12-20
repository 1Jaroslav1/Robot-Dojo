import type { ReactNode } from "react";
import type { TaskExample } from "@/shared/content/types";
import { DEFAULT_LOCALE, type Locale } from "@/shared/i18n/config";
import { readAsset, readLocalizedAsset, readOptionalAsset } from "./load";
import { renderMdx } from "./mdx";

interface FileSet {
  statement_mdx: string | null;
  starter: string | null;
  tests_visible: string | null;
  tests_hidden: string | null;
  solution: string | null;
}

export interface PreparedTask {
  statement: ReactNode;
  /** the statement is the English .mdx because no translation exists yet */
  statementFallback: boolean;
  files: { starter: string | null; visible: string | null; hidden: string | null; solution: string | null };
  /** example input and output per function (empty when the task has none) */
  examples: TaskExample[];
}

const isExample = (x: unknown): x is TaskExample =>
  typeof x === "object" && x !== null && ["function", "call", "result"].every((k) => typeof (x as Record<string, unknown>)[k] === "string");

/**
 * The generated examples next to a starter (`tasks/L1_starter.py` -> `tasks/L1_examples.json`).
 * A missing file means no examples; a malformed one is reported and ignored rather than failing the page.
 */
export function readExamples(baseDir: string, starter: string | null): TaskExample[] {
  if (!starter?.endsWith("_starter.py")) return [];
  const rel = starter.replace(/_starter\.py$/, "_examples.json");
  const raw = readOptionalAsset(baseDir, rel);
  if (raw === null) return [];
  try {
    const data: unknown = JSON.parse(raw);
    const list = typeof data === "object" && data !== null ? (data as { examples?: unknown }).examples : undefined;
    if (Array.isArray(list) && list.every(isExample)) return list;
  } catch {
    // fall through to the warning
  }
  console.warn(`[content] malformed task examples: ${rel}`);
  return [];
}

/**
 * Read a task's authored files (paths relative to `baseDir`) and compile its statement:
 * `<statement>.<locale>.mdx`, else the English .mdx (fallback), else the (localized) JSON statement.
 * Python files are never translated.
 */
export async function prepareTask(baseDir: string, statementText: string, files: FileSet, locale: Locale = DEFAULT_LOCALE): Promise<PreparedTask> {
  const mdx = readLocalizedAsset(baseDir, files.statement_mdx, locale);
  const statement = mdx ? await renderMdx(mdx.source, "mdx") : await renderMdx(statementText, "md");
  return {
    statement,
    statementFallback: Boolean(mdx?.fallback),
    files: {
      starter: readAsset(baseDir, files.starter),
      visible: readAsset(baseDir, files.tests_visible),
      hidden: readAsset(baseDir, files.tests_hidden),
      solution: readAsset(baseDir, files.solution),
    },
    examples: readExamples(baseDir, files.starter),
  };
}
