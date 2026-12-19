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
});
