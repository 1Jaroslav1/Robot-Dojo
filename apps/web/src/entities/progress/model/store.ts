"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { emptyProgress, PROGRESS_VERSION, type AttemptDraft, type ProgressData } from "./types";
import { answerReview, scheduleMiss, DAY_MS } from "./review";

export const PROGRESS_STORAGE_KEY = "robot-dojo-progress";

export interface ProgressActions {
  /** context "lesson" | "test": record the answer and queue a miss for review; "review": advance the review queue */
  answerQuestion: (qid: string, correct: boolean, context: "lesson" | "test" | "review", reviewDays: number[], now?: number) => void;
  recordTaskSubmit: (taskId: string, passed: boolean, now?: number) => void;
  recordProject: (projectId: string, passed: boolean, criteria: Record<string, boolean>, now?: number) => void;
  recordAssessment: (
    id: string,
    score: number,
    passThreshold: number,
    retryAfterHours: number,
    gradedTasks: Record<string, boolean>,
    now?: number,
  ) => void;
  markWidget: (topicId: string, now?: number) => void;
  saveDraft: (key: string, code: string, now?: number) => void;
  /** remember the last lesson response to a question, so a reload shows it again */
  saveAnswer: (qid: string, response: unknown, now?: number) => void;
  /** start, replace or update an assessment attempt */
  saveAttempt: (id: string, attempt: AttemptDraft, now?: number) => void;
  updateAttempt: (id: string, patch: Partial<AttemptDraft>, now?: number) => void;
  clearAttempt: (id: string, now?: number) => void;
  reset: (now?: number) => void;
}

export type ProgressStore = ProgressData & ProgressActions;

const stamp = (s: ProgressData, key: string, now: number) => ({ ...s.editedAt, [key]: now });

/** Pure reducers, exported for unit tests. */
export const reducers = {
  answerQuestion(s: ProgressData, qid: string, correct: boolean, context: "lesson" | "test" | "review", days: number[], now: number): Partial<ProgressData> {
    const prev = s.quiz[qid];
    const quiz = {
      ...s.quiz,
      [qid]: { correct: Boolean(prev?.correct) || correct, attempts: (prev?.attempts ?? 0) + 1, at: now },
    };
    if (context === "review") return { quiz, review: answerReview(s.review, qid, correct, now, days) };
    return { quiz, review: correct ? s.review : scheduleMiss(s.review, qid, now, days) };
  },
  recordTaskSubmit(s: ProgressData, taskId: string, passed: boolean, now: number): Partial<ProgressData> {
    const prev = s.tasks[taskId];
    return {
      tasks: {
        ...s.tasks,
        [taskId]: { passed: Boolean(prev?.passed) || passed, failedSubmits: (prev?.failedSubmits ?? 0) + (passed ? 0 : 1), at: now },
      },
    };
  },
  saveDraft(s: ProgressData, key: string, code: string, now: number): Partial<ProgressData> {
    if (s.drafts[key] === code) return {};
    return { drafts: { ...s.drafts, [key]: code }, editedAt: stamp(s, `draft:${key}`, now) };
  },
  saveAnswer(s: ProgressData, qid: string, response: unknown, now: number): Partial<ProgressData> {
    return { answers: { ...s.answers, [qid]: response }, editedAt: stamp(s, `answer:${qid}`, now) };
  },
  saveAttempt(s: ProgressData, id: string, attempt: AttemptDraft, now: number): Partial<ProgressData> {
    return { attempts: { ...s.attempts, [id]: attempt }, editedAt: stamp(s, `attempt:${id}`, now) };
  },
  clearAttempt(s: ProgressData, id: string, now: number): Partial<ProgressData> {
    if (!s.attempts[id]) return {};
    const attempts = { ...s.attempts };
    delete attempts[id];
    return { attempts, editedAt: stamp(s, `attempt:${id}`, now) };
  },
  /** Patch an attempt; a missing attempt stays missing (the learner left the test). */
  updateAttempt(s: ProgressData, id: string, patch: Partial<AttemptDraft>, now: number): Partial<ProgressData> {
    const prev = s.attempts[id];
    return prev ? { attempts: { ...s.attempts, [id]: { ...prev, ...patch } }, editedAt: stamp(s, `attempt:${id}`, now) } : {};
  },
  /** Delete everything. A synced record remembers when, so the merge drops older entries from the cloud. */
  reset(s: ProgressData, now: number): ProgressData {
    return { ...emptyProgress(), ownerUid: s.ownerUid, resetAt: s.ownerUid ? now : 0 };
  },
  recordAssessment(s: ProgressData, id: string, score: number, threshold: number, retryHours: number, graded: Record<string, boolean>, now: number): Partial<ProgressData> {
    const prev = s.assessments[id];
    const passed = score >= threshold;
    const attempts = [...(prev?.attempts ?? []), { score, passed, at: now }];
    const gradedTasks = { ...s.gradedTasks };
    for (const [gid, ok] of Object.entries(graded)) gradedTasks[gid] = { passed: Boolean(gradedTasks[gid]?.passed) || ok, at: now };
    return {
      assessments: {
        ...s.assessments,
        [id]: {
          attempts,
          best: Math.max(prev?.best ?? 0, score),
          passed: Boolean(prev?.passed) || passed,
          lockedUntil: passed ? null : now + retryHours * 60 * 60 * 1000,
        },
      },
      gradedTasks,
    };
  },
};

export const useProgress = create<ProgressStore>()(
  persist(
    (set) => ({
      ...emptyProgress(),
      answerQuestion: (qid, correct, context, days, now = Date.now()) => set((s) => reducers.answerQuestion(s, qid, correct, context, days, now)),
      recordTaskSubmit: (taskId, passed, now = Date.now()) => set((s) => reducers.recordTaskSubmit(s, taskId, passed, now)),
      recordProject: (projectId, passed, criteria, now = Date.now()) =>
        set((s) => ({
          projects: { ...s.projects, [projectId]: { passed: Boolean(s.projects[projectId]?.passed) || passed, at: now, criteria } },
        })),
      recordAssessment: (id, score, threshold, retryHours, graded, now = Date.now()) =>
        set((s) => reducers.recordAssessment(s, id, score, threshold, retryHours, graded, now)),
      markWidget: (topicId, now = Date.now()) => set((s) => (s.widgets[topicId] ? s : { widgets: { ...s.widgets, [topicId]: now } })),
      saveDraft: (key, code, now = Date.now()) => set((s) => reducers.saveDraft(s, key, code, now)),
      saveAnswer: (qid, response, now = Date.now()) => set((s) => reducers.saveAnswer(s, qid, response, now)),
      saveAttempt: (id, attempt, now = Date.now()) => set((s) => reducers.saveAttempt(s, id, attempt, now)),
      updateAttempt: (id, patch, now = Date.now()) => set((s) => reducers.updateAttempt(s, id, patch, now)),
      clearAttempt: (id, now = Date.now()) => set((s) => reducers.clearAttempt(s, id, now)),
      reset: (now = Date.now()) => set((s) => reducers.reset(s, now)),
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      version: PROGRESS_VERSION,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: pickData,
      // future versions: transform older shapes here; unknown/newer data falls back to empty fields
      migrate: (persisted) => ({ ...emptyProgress(), ...(persisted as Partial<ProgressData>), version: PROGRESS_VERSION }),
      merge: (persisted, current) => ({ ...current, ...emptyProgress(), ...(persisted as Partial<ProgressData>) }),
    },
  ),
);

/** The persisted fields of the store, without actions. */
export function pickData(s: ProgressStore): ProgressData {
  return {
    version: s.version,
    quiz: s.quiz,
    tasks: s.tasks,
    projects: s.projects,
    assessments: s.assessments,
    gradedTasks: s.gradedTasks,
    widgets: s.widgets,
    review: s.review,
    drafts: s.drafts,
    answers: s.answers,
    attempts: s.attempts,
    ownerUid: s.ownerUid,
    resetAt: s.resetAt,
    editedAt: s.editedAt,
  };
}

/**
 * Whole progress record for components that evaluate pass rules over it (topicDone, currentBelt, ...).
 * Shallow-compared, so a component re-renders only when a top-level field changes. Prefer a narrow
 * `useProgress(selector)` when a component reads one or two fields.
 */
export function useProgressData(): ProgressData {
  return useProgress(useShallow(pickData));
}

/** Lock state of an assessment ("retry in 24 h"). */
export function lockRemaining(lockedUntil: number | null | undefined, now = Date.now()): number {
  return lockedUntil && lockedUntil > now ? lockedUntil - now : 0;
}

export { DAY_MS };
