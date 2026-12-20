/**
 * Client-safe view models derived from @robot-dojo/content at build time.
 * Content types themselves come from the zod contract (type-only imports).
 */
import type { Question, Topic, Curriculum, Gamification } from "@robot-dojo/content";

export type { Question, Topic };
export type PassRules = Curriculum["pass_rules"];
export type Belt = Gamification["belts"][number];
export type TaskCode = "L1" | "L2" | "L3" | "L4";

export interface TopicIndex {
  id: string;
  code: string;
  slug: string;
  title: string;
  moduleId: string;
  moduleSlug: string;
  subjectId: string;
  minutes: number;
  level: Topic["level"];
  /** answerable quick-check questions (placeholders and unanswered ones excluded) */
  questionIds: string[];
  tasks: Record<TaskCode, { id: string; available: boolean }>;
  acceptance: { id: string; text: string; verified_by: string[] }[];
}

export interface ModuleIndex {
  id: string;
  slug: string;
  number: number;
  kind: "diagnostic" | "standard";
  title: string;
  hours: number | null;
  projectId: string | null;
  testId: string | null;
  testThreshold: number | null;
  testGradedTaskIds: string[];
  topics: TopicIndex[];
}

export interface SubjectIndex {
  id: string;
  code: string;
  title: string;
  diagnostic: { id: string; threshold: number; moduleSlug: string } | null;
  finalExam: { id: string; threshold: number; gradedTaskIds: string[] };
  modules: ModuleIndex[];
}

export interface SearchItem {
  kind: "topic" | "project" | "test" | "exam" | "lab" | "page";
  title: string;
  subtitle: string;
  href: string;
}

export interface CourseIndex {
  passRules: PassRules;
  belts: Belt[];
  reviewDays: number[];
  subjects: SubjectIndex[];
  search: SearchItem[];
}

/** A question with its location, for the interview bank, review queue and tests. */
export interface QuestionRef {
  question: Question;
  topicId: string | null;
  topicTitle: string;
  moduleId: string;
  moduleNumber: number;
  href: string;
  /** junior / mid / senior (explicit difficulty, or derived from topic level) */
  difficulty: "junior" | "mid" | "senior" | null;
}

/** Whether a question can be graded right now (authored and has an answer). */
export function isAnswerable(q: Question): boolean {
  switch (q.type) {
    case "placeholder":
      return false;
    case "numeric":
    case "mcq":
    case "truefalse":
      return q.answer !== null;
    case "slider-target":
      return q.target !== null;
    case "code":
      return true;
  }
}

export function difficultyFor(q: Question, level: Topic["level"]): QuestionRef["difficulty"] {
  if (q.difficulty) return q.difficulty;
  if (level === "beginner") return "junior";
  if (level === "mid") return "mid";
  if (level === "senior") return "senior";
  return null;
}

/**
 * A worked example of one function a coding task asks for: the call as Python code and the value the
 * reference solution returns. Generated into `<task>_examples.json` by tools/task-examples/generate.py.
 */
export interface TaskExample {
  function: string;
  call: string;
  result: string;
}
