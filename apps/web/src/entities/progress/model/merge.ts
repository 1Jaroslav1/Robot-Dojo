/**
 * Merge two progress records of one learner (this browser and the cloud, or two devices). Pure.
 * Passed stays passed; entries that can change or disappear follow the side that touched them last;
 * anything older than the latest reset is dropped. `local` wins ties.
 */
import { emptyProgress, type AssessmentRecord, type ProgressData } from "./types";

type Rec<T> = Record<string, T>;

function union<T>(local: Rec<T>, remote: Rec<T>, combine: (l: T, r: T) => T): Rec<T> {
  const out: Rec<T> = { ...remote, ...local };
  for (const key of Object.keys(local)) if (Object.hasOwn(remote, key)) out[key] = combine(local[key], remote[key]);
  return out;
}

function keep<T>(rec: Rec<T>, ok: (value: T, key: string) => boolean): Rec<T> {
  return Object.fromEntries(Object.entries(rec).filter(([key, value]) => ok(value, key)));
}

/** Drop what was recorded before `resetAt` from one side. */
function since(p: ProgressData, resetAt: number): ProgressData {
  if (!resetAt) return p;
  const edited = (key: string) => (p.editedAt[key] ?? 0) >= resetAt;
  const assessments: Rec<AssessmentRecord> = {};
  for (const [id, rec] of Object.entries(p.assessments)) {
    const attempts = rec.attempts.filter((a) => a.at >= resetAt);
    if (attempts.length === rec.attempts.length) assessments[id] = rec;
    else if (attempts.length)
      assessments[id] = { ...rec, attempts, best: Math.max(...attempts.map((a) => a.score)), passed: attempts.some((a) => a.passed) };
  }
  const quiz = keep(p.quiz, (q) => q.at >= resetAt);
  return {
    ...p,
    quiz,
    tasks: keep(p.tasks, (t) => t.at >= resetAt),
    projects: keep(p.projects, (x) => x.at >= resetAt),
    assessments,
    gradedTasks: keep(p.gradedTasks, (t) => t.at >= resetAt),
    widgets: keep(p.widgets, (at) => at >= resetAt),
    review: keep(p.review, (_, id) => Object.hasOwn(quiz, id)),
    drafts: keep(p.drafts, (_, key) => edited(`draft:${key}`)),
    answers: keep(p.answers, (_, id) => edited(`answer:${id}`)),
    attempts: keep(p.attempts, (_, id) => edited(`attempt:${id}`)),
    editedAt: keep(p.editedAt, (at) => at >= resetAt),
  };
}

/** Entries with their own "edited" time: the newer side wins, also when it removed the entry. */
function latest<T>(prefix: string, local: Rec<T>, remote: Rec<T>, l: ProgressData, r: ProgressData): Rec<T> {
  const out: Rec<T> = {};
  for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const lt = l.editedAt[prefix + key] ?? 0;
    const rt = r.editedAt[prefix + key] ?? 0;
    const side = lt > rt ? local : rt > lt ? remote : Object.hasOwn(local, key) ? local : remote;
    if (Object.hasOwn(side, key)) out[key] = side[key];
  }
  return out;
}

function mergeAssessment(l: AssessmentRecord, r: AssessmentRecord): AssessmentRecord {
  const byTime = new Map([...r.attempts, ...l.attempts].map((a) => [`${a.at}:${a.score}`, a]));
  const last = (x: AssessmentRecord) => Math.max(0, ...x.attempts.map((a) => a.at));
  return {
    attempts: [...byTime.values()].sort((a, b) => a.at - b.at),
    best: Math.max(l.best, r.best),
    passed: l.passed || r.passed,
    lockedUntil: last(r) > last(l) ? r.lockedUntil : l.lockedUntil,
  };
}

export function mergeProgress(local: ProgressData, remote: ProgressData): ProgressData {
  const resetAt = Math.max(local.resetAt, remote.resetAt);
  const l = since(local, resetAt);
  const r = since(remote, resetAt);

  // The review queue changes only when a question is answered, so it follows the later answer, removals too.
  const review: ProgressData["review"] = {};
  for (const id of new Set([...Object.keys(l.review), ...Object.keys(r.review)])) {
    const lt = l.quiz[id]?.at ?? 0;
    const rt = r.quiz[id]?.at ?? 0;
    const side = lt > rt ? l : rt > lt ? r : l.review[id] ? l : r;
    if (side.review[id]) review[id] = side.review[id];
  }

  return {
    ...emptyProgress(),
    ownerUid: local.ownerUid ?? remote.ownerUid,
    resetAt,
    quiz: union(l.quiz, r.quiz, (a, b) => ({ correct: a.correct || b.correct, attempts: Math.max(a.attempts, b.attempts), at: Math.max(a.at, b.at) })),
    tasks: union(l.tasks, r.tasks, (a, b) => ({ passed: a.passed || b.passed, failedSubmits: Math.max(a.failedSubmits, b.failedSubmits), at: Math.max(a.at, b.at) })),
    projects: union(l.projects, r.projects, (a, b) => ({ ...(b.at > a.at ? b : a), passed: a.passed || b.passed })),
    assessments: union(l.assessments, r.assessments, mergeAssessment),
    gradedTasks: union(l.gradedTasks, r.gradedTasks, (a, b) => ({ passed: a.passed || b.passed, at: Math.max(a.at, b.at) })),
    widgets: union(l.widgets, r.widgets, Math.min),
    review,
    drafts: latest("draft:", l.drafts, r.drafts, l, r),
    answers: latest("answer:", l.answers, r.answers, l, r),
    attempts: latest("attempt:", l.attempts, r.attempts, l, r),
    editedAt: union(l.editedAt, r.editedAt, Math.max),
  };
}

/**
 * What a sign-in starts from. Progress of nobody, or of this account, is merged; progress another account
 * left in this browser is not carried over.
 */
export function reconcile(local: ProgressData, remote: ProgressData | null, uid: string): ProgressData {
  const mine = !local.ownerUid || local.ownerUid === uid;
  const base = remote ?? emptyProgress();
  return { ...(mine ? mergeProgress(local, base) : base), ownerUid: uid };
}

/** Read a stored record. Anything that is not the expected shape is left empty. */
export function parseProgress(json: string): ProgressData {
  const out = emptyProgress();
  const raw: unknown = JSON.parse(json);
  if (!isObject(raw)) return out;
  const fields = out as unknown as Record<string, unknown>;
  for (const key of Object.keys(out)) {
    const value = raw[key];
    if (isObject(fields[key]) && isObject(value)) fields[key] = value;
  }
  if (typeof raw.ownerUid === "string") out.ownerUid = raw.ownerUid;
  if (typeof raw.resetAt === "number") out.resetAt = raw.resetAt;
  return out;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
