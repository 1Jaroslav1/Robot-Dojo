/** Diagnostic refresher areas (content: diagnostic.refreshers): score per area and which areas need a refresher. */
export interface AreaInput {
  id: string;
  questionIds: string[];
}

export interface AreaScore<A extends AreaInput> {
  area: A;
  /** questions of the area that were actually asked (answerable ones) */
  asked: number;
  correct: number;
  /** correct / asked; null when none of its questions was asked */
  score: number | null;
  /** at least one question of the area was missed */
  weak: boolean;
}

/**
 * Score each area on its question_ids. An area is weak when any of its asked questions was missed.
 * Weak areas come first (lowest score first), then the rest in content order.
 */
export function scoreAreas<A extends AreaInput>(areas: A[], asked: ReadonlySet<string>, correct: (qid: string) => boolean): AreaScore<A>[] {
  const scored = areas.map((area, order) => {
    const qs = area.questionIds.filter((q) => asked.has(q));
    const ok = qs.filter(correct).length;
    return { area, asked: qs.length, correct: ok, score: qs.length ? ok / qs.length : null, weak: ok < qs.length, order };
  });
  scored.sort((a, b) => (a.weak === b.weak ? (a.weak ? (a.score ?? 1) - (b.score ?? 1) || a.order - b.order : a.order - b.order) : a.weak ? -1 : 1));
  return scored.map(({ order, ...rest }) => (void order, rest));
}
