export interface ScoredItem {
  id: string;
  kind: "question" | "task";
  /** 0..1 */
  points: number;
  topicId: string | null;
  label: string;
}

export interface CriterionSource {
  topicId: string;
  topicTitle: string;
  acceptance: { id: string; text: string; verified_by: string[] }[];
}

export interface CriterionReport {
  topicId: string;
  topicTitle: string;
  acId: string;
  text: string;
  score: number;
  items: number;
}

export function totalScore(items: ScoredItem[]): number {
  return items.length ? items.reduce((a, i) => a + i.points, 0) / items.length : 0;
}

export function scoreByTopic(items: ScoredItem[], titles: Record<string, string>): { topicId: string; title: string; score: number; items: number }[] {
  const g = new Map<string, ScoredItem[]>();
  for (const it of items) if (it.topicId) g.set(it.topicId, [...(g.get(it.topicId) ?? []), it]);
  return [...g].map(([topicId, its]) => ({ topicId, title: titles[topicId] ?? topicId, score: totalScore(its), items: its.length }));
}

/**
 * Score per acceptance criterion: an item counts for a criterion when the criterion is verified by
 * quiz:<question id>, quiz:<topic id> (any question of that topic), or test:/exam:<graded task id>.
 * A criterion verified by test:/exam:<assessment id> gets the overall score.
 */
export function scoreByCriterion(items: ScoredItem[], sources: CriterionSource[], assessmentId: string): CriterionReport[] {
  const out: CriterionReport[] = [];
  const overall = totalScore(items);
  for (const s of sources)
    for (const ac of s.acceptance) {
      const refs = new Set(ac.verified_by);
      const matched = items.filter(
        (it) =>
          (it.kind === "question" && (refs.has(`quiz:${it.id}`) || (it.topicId === s.topicId && refs.has(`quiz:${s.topicId}`)))) ||
          (it.kind === "task" && (refs.has(`test:${it.id}`) || refs.has(`exam:${it.id}`))),
      );
      const whole = refs.has(`test:${assessmentId}`) || refs.has(`exam:${assessmentId}`);
      if (matched.length) out.push({ topicId: s.topicId, topicTitle: s.topicTitle, acId: ac.id, text: ac.text, score: totalScore(matched), items: matched.length });
      else if (whole && items.length) out.push({ topicId: s.topicId, topicTitle: s.topicTitle, acId: ac.id, text: ac.text, score: overall, items: items.length });
    }
  return out;
}
