export const PROGRESS_VERSION = 1;

export interface QuizRecord {
  correct: boolean;
  attempts: number;
  at: number;
}
export interface TaskRecord {
  passed: boolean;
  failedSubmits: number;
  at: number;
}
export interface ProjectRecord {
  passed: boolean;
  at: number;
  criteria: Record<string, boolean>;
}
export interface AssessmentAttempt {
  score: number;
  passed: boolean;
  at: number;
}
/** Module test, final exam or diagnostic. */
export interface AssessmentRecord {
  attempts: AssessmentAttempt[];
  best: number;
  passed: boolean;
  lockedUntil: number | null;
}
/**
 * A module test, exam or diagnostic attempt, saved on every answer so a page reload resumes it.
 * "running": the learner is still answering. "submitted": graded; kept so the report survives a reload
 * until the learner goes back to the start screen.
 */
export interface AttemptDraft {
  status: "running" | "submitted";
  seed: number;
  deadline: number;
  /** question id -> learner response (shape checked by entities/question `parseResponse` when read) */
  responses: Record<string, unknown>;
  /** graded-task id and code-question id -> code */
  code: Record<string, string>;
  /** graded-task id -> ticked self-check boxes */
  rubric: Record<string, boolean[]>;
  /** submitted only: graded-task id -> points 0..1 */
  taskPoints: Record<string, number>;
  /** submitted only: graded-task id -> grader result, shown in the report */
  taskResults: Record<string, unknown>;
}
export interface ReviewItem {
  /** index into spaced_review_days of the interval currently waiting */
  stage: number;
  due: number;
  added: number;
}

export interface ProgressData {
  version: number;
  quiz: Record<string, QuizRecord>;
  tasks: Record<string, TaskRecord>;
  projects: Record<string, ProjectRecord>;
  assessments: Record<string, AssessmentRecord>;
  /** graded tasks of tests / exams, by graded-task id */
  gradedTasks: Record<string, { passed: boolean; at: number }>;
  /** topic id -> time the learner first interacted with the lesson widget */
  widgets: Record<string, number>;
  review: Record<string, ReviewItem>;
  /** editor drafts: task / project-file / question id -> code */
  drafts: Record<string, string>;
  /** lesson quick check: question id -> last response (shape checked by entities/question `parseResponse` when read) */
  answers: Record<string, unknown>;
  /** assessment id -> attempt in progress, or the last submitted one */
  attempts: Record<string, AttemptDraft>;
  /** account this progress is synced with; null while nobody has signed in here */
  ownerUid: string | null;
  /** time of the last reset of a synced record, so another device cannot bring old entries back (0 = never) */
  resetAt: number;
  /** last change of an entry that carries no time of its own: "draft:<key>", "answer:<id>", "attempt:<id>" */
  editedAt: Record<string, number>;
}

export const emptyProgress = (): ProgressData => ({
  version: PROGRESS_VERSION,
  quiz: {},
  tasks: {},
  projects: {},
  assessments: {},
  gradedTasks: {},
  widgets: {},
  review: {},
  drafts: {},
  answers: {},
  attempts: {},
  ownerUid: null,
  resetAt: 0,
  editedAt: {},
});
