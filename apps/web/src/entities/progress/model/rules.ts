/**
 * Pass rules (curriculum.json pass_rules) and belts (site/gamification.json). Pure functions.
 */
import type { Belt, ModuleIndex, PassRules, SubjectIndex, TopicIndex, TaskCode, CourseIndex } from "@/shared/content/types";
import type { ProgressData } from "./types";

export const questionCorrect = (p: ProgressData, qid: string) => Boolean(p.quiz[qid]?.correct);
export const taskPassed = (p: ProgressData, taskId: string) => Boolean(p.tasks[taskId]?.passed);

/** All answerable quick-check questions answered correctly (retries allowed). An empty quick check counts as complete. */
export function quickCheckComplete(p: ProgressData, t: TopicIndex): boolean {
  return t.questionIds.every((q) => questionCorrect(p, q));
}

function tasksDone(p: ProgressData, t: TopicIndex, codes: TaskCode[]): boolean {
  return codes.every((c) => taskPassed(p, t.tasks[c].id));
}

export function topicDone(p: ProgressData, t: TopicIndex, rules: PassRules): boolean {
  const qc = rules.topic_done.quick_check_all_correct ? quickCheckComplete(p, t) : true;
  return qc && tasksDone(p, t, rules.topic_done.tasks_required as TaskCode[]);
}

export function topicMastered(p: ProgressData, t: TopicIndex, rules: PassRules): boolean {
  return topicDone(p, t, rules) && tasksDone(p, t, rules.topic_mastered.tasks_required as TaskCode[]);
}

export function assessmentBest(p: ProgressData, id: string | null): number {
  return id ? (p.assessments[id]?.best ?? 0) : 0;
}

export function moduleDone(p: ProgressData, m: ModuleIndex, rules: PassRules): boolean {
  if (m.kind !== "standard") return false;
  const project = m.projectId ? Boolean(p.projects[m.projectId]?.passed) : !rules.module_done.project_passed;
  const test = m.testId ? assessmentBest(p, m.testId) >= rules.module_done.module_test_min_score : false;
  return project && test;
}

export function standardModules(s: SubjectIndex): ModuleIndex[] {
  return s.modules.filter((m) => m.kind === "standard");
}

/**
 * "All modules done" means the standard modules only: Module 0 (kind "diagnostic") carries the diagnostic and
 * optional refresher topics, a foundations test and an optional project, none of which belts require (DECISIONS E26).
 */
export function subjectDone(p: ProgressData, s: SubjectIndex, rules: PassRules): boolean {
  return standardModules(s).every((m) => moduleDone(p, m, rules)) && assessmentBest(p, s.finalExam.id) >= rules.subject_done.final_exam_min_score;
}

export function diagnosticPassed(p: ProgressData, s: SubjectIndex): boolean {
  return s.diagnostic ? assessmentBest(p, s.diagnostic.id) >= s.diagnostic.threshold : false;
}

export function allTopics(s: SubjectIndex): TopicIndex[] {
  return s.modules.flatMap((m) => m.topics);
}

/** Topics of the standard modules (Module 0 refresher topics excluded). */
export function courseTopics(s: SubjectIndex): TopicIndex[] {
  return standardModules(s).flatMap((m) => m.topics);
}

/** Module 0 (the diagnostic module), if the subject has one. */
export function moduleZero(s: SubjectIndex): ModuleIndex | undefined {
  return s.modules.find((m) => m.kind === "diagnostic");
}

/** Foundations badge (C.5 note): the Module 0 test is passed. False when there is no Module 0 test. */
export function foundationsPassed(p: ProgressData, s: SubjectIndex): boolean {
  const m0 = moduleZero(s);
  if (!m0?.testId) return false;
  const rec = p.assessments[m0.testId];
  return Boolean(rec?.passed) || (m0.testThreshold !== null && (rec?.best ?? 0) >= m0.testThreshold);
}

/** Black-belt badge: every task with a level in black_belt_badge.tasks_required passed (standard-module topics only). */
export function allBlackBeltTasks(p: ProgressData, s: SubjectIndex, rules: PassRules): boolean {
  const topics = courseTopics(s);
  return topics.length > 0 && topics.every((t) => tasksDone(p, t, rules.black_belt_badge.tasks_required as TaskCode[]));
}

export function beltEarned(p: ProgressData, belt: Belt, s: SubjectIndex, rules: PassRules): boolean {
  const r = belt.requirement;
  switch (r.kind) {
    case "diagnostic_passed":
      return diagnosticPassed(p, s);
    case "modules_done":
      return r.modules.every((id) => {
        const m = s.modules.find((x) => x.id === id);
        return m ? moduleDone(p, m, rules) : false;
      });
    case "final_exam_and_all_l4":
      return assessmentBest(p, s.finalExam.id) >= rules.subject_done.final_exam_min_score && allBlackBeltTasks(p, s, rules);
  }
}

/** Belts of the subject in order, each with earned flag. */
export function beltsFor(p: ProgressData, s: SubjectIndex, belts: Belt[], rules: PassRules) {
  return belts
    .filter((b) => b.subject === s.id)
    .sort((a, b) => a.order - b.order)
    .map((b) => ({ belt: b, earned: beltEarned(p, b, s, rules) }));
}

/** Highest earned belt in a contiguous run from white (belts are a ladder). */
export function currentBelt(p: ProgressData, s: SubjectIndex, belts: Belt[], rules: PassRules): Belt | null {
  let cur: Belt | null = null;
  for (const { belt, earned } of beltsFor(p, s, belts, rules)) {
    if (!earned) break;
    cur = belt;
  }
  return cur;
}

export function moduleProgress(p: ProgressData, m: ModuleIndex, rules: PassRules): { done: number; total: number } {
  return { done: m.topics.filter((t) => topicDone(p, t, rules)).length, total: m.topics.length };
}

/** Steps of one topic toward "done": each quick-check question and each task the done rule requires. */
function topicSteps(p: ProgressData, t: TopicIndex, rules: PassRules): { done: number; total: number } {
  const questions = rules.topic_done.quick_check_all_correct ? t.questionIds : [];
  const tasks = (rules.topic_done.tasks_required as TaskCode[]).flatMap((c) => (t.tasks[c] ? [t.tasks[c].id] : []));
  return {
    done: questions.filter((q) => questionCorrect(p, q)).length + tasks.filter((id) => taskPassed(p, id)).length,
    total: questions.length + tasks.length,
  };
}

/** The module test counts as done at the pass mark of module_done (standard) or when it was passed (Module 0). */
function moduleTestDone(p: ProgressData, m: ModuleIndex, rules: PassRules): boolean {
  if (!m.testId) return false;
  return m.kind === "standard" ? assessmentBest(p, m.testId) >= rules.module_done.module_test_min_score : Boolean(p.assessments[m.testId]?.passed);
}

/**
 * Fine-grained module progress: correct quick-check answers and passed required tasks of every topic,
 * plus the module project and test. Moves with every answer, unlike `moduleProgress` (whole topics).
 */
export function moduleSteps(p: ProgressData, m: ModuleIndex, rules: PassRules): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const t of m.topics) {
    const s = topicSteps(p, t, rules);
    done += s.done;
    total += s.total;
  }
  if (m.projectId) {
    total += 1;
    if (p.projects[m.projectId]?.passed) done += 1;
  }
  if (m.testId) {
    total += 1;
    if (moduleTestDone(p, m, rules)) done += 1;
  }
  return { done, total };
}

/** Fine-grained subject progress: the steps of every module plus the final exam. */
export function subjectSteps(p: ProgressData, s: SubjectIndex, rules: PassRules): { done: number; total: number } {
  let done = 0;
  let total = 1;
  for (const m of s.modules) {
    const x = moduleSteps(p, m, rules);
    done += x.done;
    total += x.total;
  }
  if (assessmentBest(p, s.finalExam.id) >= rules.subject_done.final_exam_min_score) done += 1;
  return { done, total };
}

export function subjectProgress(p: ProgressData, s: SubjectIndex, rules: PassRules): { done: number; total: number } {
  const ts = allTopics(s);
  return { done: ts.filter((t) => topicDone(p, t, rules)).length, total: ts.length };
}

/**
 * Is one verified_by reference satisfied?
 * task:<id> passed · quiz:<question id> correct or quiz:<topic id> quick check complete ·
 * widget:<topic id> learner used the widget · project:<id> passed · test:/exam:<id> assessment passed or graded task passed.
 */
export function refSatisfied(p: ProgressData, ref: string, idx: CourseIndex): boolean {
  const i = ref.indexOf(":");
  const kind = ref.slice(0, i);
  const id = ref.slice(i + 1);
  switch (kind) {
    case "task":
      return taskPassed(p, id);
    case "quiz": {
      for (const s of idx.subjects) for (const t of allTopics(s)) if (t.id === id) return quickCheckComplete(p, t);
      return questionCorrect(p, id);
    }
    case "widget":
      return Boolean(p.widgets[id]);
    case "project":
      return Boolean(p.projects[id]?.passed);
    case "test":
    case "exam":
      return Boolean(p.assessments[id]?.passed) || Boolean(p.gradedTasks[id]?.passed);
    default:
      return false;
  }
}

/** An acceptance criterion ticks when all its verifiers are satisfied. */
export function criterionMet(p: ProgressData, verifiedBy: string[], idx: CourseIndex): boolean {
  return verifiedBy.length > 0 && verifiedBy.every((r) => refSatisfied(p, r, idx));
}

/** A badge; the UI renders its title/description from namespace "progress" (`badges.<kind>`) with `vars`. */
export interface Badge {
  id: string;
  kind: "first-task" | "diagnostic" | "foundations" | "mastery-5" | "module" | "black-belt-l4" | "subject-done";
  vars: Record<string, string | number>;
  earned: boolean;
}

export function badgesFor(p: ProgressData, s: SubjectIndex, rules: PassRules): Badge[] {
  const topics = allTopics(s);
  const out: Badge[] = [
    { id: "first-task", kind: "first-task", vars: {}, earned: Object.values(p.tasks).some((t) => t.passed) },
    { id: "diagnostic", kind: "diagnostic", vars: {}, earned: diagnosticPassed(p, s) },
  ];
  if (moduleZero(s)?.testId) out.push({ id: "foundations", kind: "foundations", vars: {}, earned: foundationsPassed(p, s) });
  out.push({ id: "mastery-5", kind: "mastery-5", vars: { count: 5 }, earned: topics.filter((t) => topicMastered(p, t, rules)).length >= 5 });
  for (const m of standardModules(s)) out.push({ id: `module-${m.id}`, kind: "module", vars: { number: m.number, title: m.title }, earned: moduleDone(p, m, rules) });
  out.push({
    id: "black-belt-l4",
    kind: "black-belt-l4",
    vars: { levels: (rules.black_belt_badge.tasks_required as string[]).join("/") },
    earned: allBlackBeltTasks(p, s, rules),
  });
  out.push({ id: "subject-done", kind: "subject-done", vars: { subject: s.title }, earned: subjectDone(p, s, rules) });
  return out;
}
