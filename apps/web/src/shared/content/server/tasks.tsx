import type { ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/shared/i18n/config";
import { readAsset, readLocalizedAsset } from "./load";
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
  };
}
