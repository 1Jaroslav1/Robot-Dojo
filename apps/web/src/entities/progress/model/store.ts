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
  saveDraft: (key: string, code: string) => void;
  /** remember the last lesson response to a question, so a reload shows it again */
  saveAnswer: (qid: string, response: unknown) => void;
  /** start, replace or update an assessment attempt */
  saveAttempt: (id: string, attempt: AttemptDraft) => void;
  updateAttempt: (id: string, patch: Partial<AttemptDraft>) => void;
  clearAttempt: (id: string) => void;
  reset: () => void;
}

export type ProgressStore = ProgressData & ProgressActions;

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
  saveAnswer(s: ProgressData, qid: string, response: unknown): Partial<ProgressData> {
    return { answers: { ...s.answers, [qid]: response } };
  },
  saveAttempt(s: ProgressData, id: string, attempt: AttemptDraft): Partial<ProgressData> {
    return { attempts: { ...s.attempts, [id]: attempt } };
  },
  clearAttempt(s: ProgressData, id: string): Partial<ProgressData> {
    if (!s.attempts[id]) return {};
    const attempts = { ...s.attempts };
    delete attempts[id];
    return { attempts };
  },
  /** Patch an attempt; a missing attempt stays missing (the learner left the test). */
  updateAttempt(s: ProgressData, id: string, patch: Partial<AttemptDraft>): Partial<ProgressData> {
    const prev = s.attempts[id];
    return prev ? { attempts: { ...s.attempts, [id]: { ...prev, ...patch } } } : {};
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
      saveDraft: (key, code) => set((s) => ({ drafts: { ...s.drafts, [key]: code } })),
      saveAnswer: (qid, response) => set((s) => reducers.saveAnswer(s, qid, response)),
      saveAttempt: (id, attempt) => set((s) => reducers.saveAttempt(s, id, attempt)),
      updateAttempt: (id, patch) => set((s) => reducers.updateAttempt(s, id, patch)),
      clearAttempt: (id) => set((s) => reducers.clearAttempt(s, id)),
      reset: () => set(emptyProgress()),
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
function pickData(s: ProgressStore): ProgressData {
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
