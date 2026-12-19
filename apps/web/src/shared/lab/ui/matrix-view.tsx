"use client";
import { useMemo } from "react";
import katex from "katex";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { matrixToLatex, matrixToText } from "../latex";

/** Render LaTeX with KaTeX (HTML + MathML for screen readers). Errors render as red source text. */
export function Tex({ children, display = false, className }: { children: string; display?: boolean; className?: string }) {
  const html = useMemo(() => katex.renderToString(children, { displayMode: display, throwOnError: false, strict: "ignore", output: "htmlAndMathml" }), [children, display]);
  return <span className={cn(display ? "block overflow-x-auto" : "", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export interface MatrixViewProps {
  /** Rows (or a flat column vector). */
  M: ArrayLike<number>[] | ArrayLike<number>;
  /** LaTeX for the left-hand side, e.g. "C_{IB}". */
  label?: string;
  precision?: number;
  /** Extra LaTeX after the matrix, e.g. "\;\\mathrm{m}". */
  suffix?: string;
  className?: string;
  /** Caption below (plain text). */
  caption?: string;
}

/** Live matrix rendered by KaTeX with fixed precision. */
export function MatrixView({ M, label, precision = 3, suffix = "", className, caption }: MatrixViewProps) {
  const t = useT("labkit");
  const rows: ArrayLike<number>[] = typeof (M as ArrayLike<number>[])[0] === "number" ? Array.from(M as ArrayLike<number>, (v) => [v]) : (M as ArrayLike<number>[]);
  const tex = `${label ? `${label} = ` : ""}${matrixToLatex(rows, precision)}${suffix}`;
  return (
    <figure className={cn("min-w-0", className)}>
      <div className="overflow-x-auto py-1" aria-label={`${label ?? t("matrix")}: ${matrixToText(rows, precision)}`}>
        <Tex display>{tex}</Tex>
      </div>
      {caption && <figcaption className="text-xs text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}
