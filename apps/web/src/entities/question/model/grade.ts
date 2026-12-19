import type { Question } from "@/shared/content/types";
import { parseNumber } from "@/shared/lib/expr";

/** Learner response per question type. */
export type Response =
  | { type: "numeric"; values: string[] }
  | { type: "mcq"; selected: number[] }
  | { type: "truefalse"; value: boolean | null }
  | { type: "slider-target"; value: number | null }
  | { type: "code"; passed: boolean };

/** Why an answer could not be graded; the UI turns it into a message (namespace "quiz", key `feedback.<code>`). */
export type FeedbackCode = "no-answer" | "enter-number" | "publish-output";

export interface GradeOutcome {
  correct: boolean;
  /** shown under the input (translated by the UI) */
  feedback?: FeedbackCode;
  /** variables for the feedback message, e.g. { output: "theta" } */
  feedbackVars?: Record<string, string>;
}

/** Numeric tolerance: absolute, with a tiny float epsilon so tolerance 0 still accepts 1 == 1.0 */
const EPS = 1e-9;

function within(got: number[], want: number | number[], tol: number): boolean {
  const w = Array.isArray(want) ? want : [want];
  if (w.length !== got.length) return false;
  return w.every((x, i) => Math.abs(got[i] - x) <= tol + EPS * Math.max(1, Math.abs(x)));
}

export function gradeNumeric(q: Extract<Question, { type: "numeric" }>, raw: string[]): GradeOutcome {
  if (q.answer === null) return { correct: false, feedback: "no-answer" };
  const n = Array.isArray(q.answer) ? q.answer.length : 1;
  const values = raw.slice(0, n).map(parseNumber);
  if (values.length < n || values.some((v) => v === null)) return { correct: false, feedback: "enter-number" };
  const got = values as number[];
  const candidates = [q.answer, ...(q.alternatives ?? [])];
  const correct = candidates.some((c) => within(got, c, q.tolerance));
  return { correct };
}

export function gradeMcq(q: Extract<Question, { type: "mcq" }>, selected: number[]): GradeOutcome {
  if (q.answer === null) return { correct: false };
  const a = new Set(q.answer);
  const s = new Set(selected);
  return { correct: a.size === s.size && [...a].every((x) => s.has(x)) };
}

export function gradeTrueFalse(q: Extract<Question, { type: "truefalse" }>, value: boolean | null): GradeOutcome {
  return { correct: q.answer !== null && value === q.answer };
}

export function gradeSliderTarget(q: Extract<Question, { type: "slider-target" }>, value: number | null): GradeOutcome {
  if (!q.target) return { correct: false };
  if (value === null) return { correct: false, feedback: "publish-output", feedbackVars: { output: q.target.output } };
  return { correct: Math.abs(value - q.target.value) <= q.target.tolerance + EPS };
}

/** Grade a non-code response. Code questions are graded by the Python grader (`passed`). */
export function gradeResponse(q: Question, r: Response): GradeOutcome {
  if (q.type === "numeric" && r.type === "numeric") return gradeNumeric(q, r.values);
  if (q.type === "mcq" && r.type === "mcq") return gradeMcq(q, r.selected);
  if (q.type === "truefalse" && r.type === "truefalse") return gradeTrueFalse(q, r.value);
  if (q.type === "slider-target" && r.type === "slider-target") return gradeSliderTarget(q, r.value);
  if (q.type === "code" && r.type === "code") return { correct: r.passed };
  return { correct: false };
}

const isNumberOrNull = (x: unknown): x is number | null => x === null || (typeof x === "number" && Number.isFinite(x));

/**
 * Read a saved response back from storage. Returns null when the stored value does not fit the question
 * (old data, or the question changed type), so the card starts empty instead of breaking.
 */
export function parseResponse(q: Question, raw: unknown): Response | null {
  if (typeof raw !== "object" || raw === null || !("type" in raw) || raw.type !== q.type) return null;
  const r = raw as Record<string, unknown>;
  switch (q.type) {
    case "numeric":
      return Array.isArray(r.values) && r.values.every((v) => typeof v === "string") ? { type: "numeric", values: r.values as string[] } : null;
    case "mcq":
      return Array.isArray(r.selected) && r.selected.every((v) => Number.isInteger(v) && v >= 0 && v < q.options.length)
        ? { type: "mcq", selected: r.selected as number[] }
        : null;
    case "truefalse":
      return r.value === null || typeof r.value === "boolean" ? { type: "truefalse", value: r.value } : null;
    case "slider-target":
      return isNumberOrNull(r.value) ? { type: "slider-target", value: r.value } : null;
    case "code":
      return typeof r.passed === "boolean" ? { type: "code", passed: r.passed } : null;
    default:
      return null;
  }
}

/** Words used in answer texts; the UI passes translated ones (useAnswerLabels). */
export interface AnswerLabels {
  true: string;
  false: string;
  /** "also accepted: {list}" */
  alsoAccepted: (list: string) => string;
  /** number formatting (decimal comma in Polish) */
  num?: (x: number) => string;
  /** separator between vector entries (", " in English; "; " where the decimal mark is a comma) */
  sep?: string;
}

export const ENGLISH_ANSWER_LABELS: AnswerLabels = { true: "True", false: "False", alsoAccepted: (l) => `also accepted: ${l}` };

/** Human-readable correct answer (shown after answering). */
export function answerText(q: Question, labels: AnswerLabels = ENGLISH_ANSWER_LABELS): string | null {
  const one = (x: number) => (labels.num ? labels.num(+x.toFixed(6)) : String(+x.toFixed(6)));
  const fmt = (v: number | number[]) => (Array.isArray(v) ? `(${v.map(one).join(labels.sep ?? ", ")})` : one(v));
  switch (q.type) {
    case "numeric":
      if (q.answer === null) return null;
      return `${q.answer_labels && Array.isArray(q.answer) ? `(${q.answer_labels.join(", ")}) = ` : ""}${fmt(q.answer)}${q.unit ? ` ${q.unit}` : ""}${q.alternatives?.length ? ` (${labels.alsoAccepted(q.alternatives.map(fmt).join("; "))})` : ""}`;
    case "mcq":
      return q.answer ? q.answer.map((i) => q.options[i]).join("; ") : null;
    case "truefalse":
      return q.answer === null ? null : q.answer ? labels.true : labels.false;
    case "slider-target":
      return q.target ? `${q.target.output} = ${one(q.target.value)} ± ${one(q.target.tolerance)}` : null;
    default:
      return null;
  }
}
