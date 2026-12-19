import { describe, it, expect } from "vitest";
import { makeIndex } from "@/test/fixtures";
import { emptyProgress, type ProgressData } from "./types";
import { reducers } from "./store";
import {
  topicDone,
  topicMastered,
  moduleDone,
  subjectDone,
  beltsFor,
  currentBelt,
  criterionMet,
  refSatisfied,
  badgesFor,
  quickCheckComplete,
  moduleProgress,
  moduleSteps,
  subjectProgress,
  subjectSteps,
  foundationsPassed,
} from "./rules";
import { topic as makeTopic } from "@/test/fixtures";
import type { SubjectIndex } from "@/shared/content/types";

const idx = makeIndex();
const rules = idx.passRules;
const s = idx.subjects[0];
const m1 = s.modules[1];
const m2 = s.modules[2];
const t11 = m1.topics[0];
const t12 = m1.topics[1];

function apply(p: ProgressData, patch: Partial<ProgressData>): ProgressData {
  return { ...p, ...patch };
}
const now = 1_000_000;
const correct = (p: ProgressData, q: string) => apply(p, reducers.answerQuestion(p, q, true, "lesson", [1, 3, 7], now));
const wrong = (p: ProgressData, q: string) => apply(p, reducers.answerQuestion(p, q, false, "lesson", [1, 3, 7], now));
const pass = (p: ProgressData, task: string) => apply(p, reducers.recordTaskSubmit(p, task, true, now));
const fail = (p: ProgressData, task: string) => apply(p, reducers.recordTaskSubmit(p, task, false, now));
const assess = (p: ProgressData, id: string, score: number, thr = 0.8, hours = 24) => apply(p, reducers.recordAssessment(p, id, score, thr, hours, {}, now));
const project = (p: ProgressData, id: string) => apply(p, { projects: { ...p.projects, [id]: { passed: true, at: now, criteria: {} } } });

function finishTopic(p: ProgressData, t: typeof t11, codes = ["L1", "L2"] as const) {
  let x = p;
  for (const q of t.questionIds) x = correct(x, q);
  for (const c of codes) x = pass(x, t.tasks[c].id);
  return x;
}

describe("topic rules", () => {
  it("topic done needs every quick-check question correct plus L1 and L2", () => {
    let p = emptyProgress();
    expect(topicDone(p, t11, rules)).toBe(false);
    p = pass(pass(p, t11.tasks.L1.id), t11.tasks.L2.id);
    expect(topicDone(p, t11, rules)).toBe(false);
    p = correct(p, "rd.m1.t1-1.q1");
    expect(quickCheckComplete(p, t11)).toBe(false);
    p = correct(p, "rd.m1.t1-1.q2");
    expect(topicDone(p, t11, rules)).toBe(true);
    expect(topicMastered(p, t11, rules)).toBe(false);
    p = pass(p, t11.tasks.L3.id);
    expect(topicMastered(p, t11, rules)).toBe(true);
  });

  it("retries are allowed: a wrong answer followed by a correct one counts", () => {
    let p = wrong(emptyProgress(), "rd.m1.t1-1.q1");
    expect(p.quiz["rd.m1.t1-1.q1"].correct).toBe(false);
    p = correct(p, "rd.m1.t1-1.q1");
    expect(p.quiz["rd.m1.t1-1.q1"]).toMatchObject({ correct: true, attempts: 2 });
    // a later wrong answer does not undo it
    p = wrong(p, "rd.m1.t1-1.q1");
    expect(p.quiz["rd.m1.t1-1.q1"].correct).toBe(true);
  });

  it("a topic without answerable questions only needs the tasks", () => {
    const p = pass(pass(emptyProgress(), t12.tasks.L1.id), t12.tasks.L2.id);
    expect(topicDone(p, t12, rules)).toBe(true);
  });

  it("failed submits are counted and a later pass sticks", () => {
    let p = fail(fail(emptyProgress(), "x"), "x");
    expect(p.tasks.x).toMatchObject({ passed: false, failedSubmits: 2 });
    p = pass(p, "x");
    p = fail(p, "x");
    expect(p.tasks.x.passed).toBe(true);
  });

  it("module progress counts done topics", () => {
    const p = finishTopic(emptyProgress(), t11);
    expect(moduleProgress(p, m1, rules)).toEqual({ done: 1, total: 2 });
  });

  it("module steps move with every correct answer and passed required task, before any topic is done", () => {
    // t11: 2 questions + L1 + L2, t12: no questions + L1 + L2, then project and test = 8 steps
    let p = emptyProgress();
    expect(moduleSteps(p, m1, rules)).toEqual({ done: 0, total: 8 });
    p = correct(p, "rd.m1.t1-1.q1");
    expect(moduleProgress(p, m1, rules).done).toBe(0);
    expect(moduleSteps(p, m1, rules)).toEqual({ done: 1, total: 8 });
    p = wrong(p, "rd.m1.t1-1.q2");
    p = pass(p, t12.tasks.L3.id);
    expect(moduleSteps(p, m1, rules).done).toBe(1);
    p = pass(p, t12.tasks.L1.id);
    expect(moduleSteps(p, m1, rules).done).toBe(2);
  });

  it("module steps count the project and the test at the module pass mark", () => {
    let p = project(emptyProgress(), m1.projectId!);
    expect(moduleSteps(p, m1, rules).done).toBe(1);
    p = assess(p, m1.testId!, rules.module_done.module_test_min_score - 0.1);
    expect(moduleSteps(p, m1, rules).done).toBe(1);
    p = assess(p, m1.testId!, rules.module_done.module_test_min_score);
    expect(moduleSteps(p, m1, rules).done).toBe(2);
  });

  it("a finished module has every step done", () => {
    let p = finishTopic(finishTopic(emptyProgress(), t11), t12);
    p = assess(project(p, m1.projectId!), m1.testId!, 1);
    const st = moduleSteps(p, m1, rules);
    expect(st.done).toBe(st.total);
    expect(moduleDone(p, m1, rules)).toBe(true);
  });

  it("subject steps add up the modules plus the final exam", () => {
    const empty = subjectSteps(emptyProgress(), s, rules);
    const perModule = s.modules.reduce((a, m) => a + moduleSteps(emptyProgress(), m, rules).total, 0);
    expect(empty).toEqual({ done: 0, total: perModule + 1 });
    const p = assess(correct(emptyProgress(), "rd.m1.t1-1.q1"), s.finalExam.id, rules.subject_done.final_exam_min_score);
    expect(subjectSteps(p, s, rules).done).toBe(2);
  });
});

describe("module, subject and belts", () => {
  it("module done needs the project and test >= 80 %", () => {
    let p = project(emptyProgress(), m1.projectId!);
    p = assess(p, m1.testId!, 0.79);
    expect(moduleDone(p, m1, rules)).toBe(false);
    p = assess(p, m1.testId!, 0.8);
    expect(moduleDone(p, m1, rules)).toBe(true);
  });

  it("test without project is not enough", () => {
    const p = assess(emptyProgress(), m1.testId!, 1);
    expect(moduleDone(p, m1, rules)).toBe(false);
  });

  it("belts follow gamification.json and form a ladder", () => {
    let p = emptyProgress();
    expect(currentBelt(p, s, idx.belts, rules)).toBeNull();
    p = assess(p, "rd.m0.diagnostic", 0.7, 0.7, 0);
    expect(currentBelt(p, s, idx.belts, rules)?.id).toBe("white");
    // orange without yellow does not skip the ladder
    p = assess(project(p, m2.projectId!), m2.testId!, 0.9);
    expect(beltsFor(p, s, idx.belts, rules).find((b) => b.belt.id === "orange")?.earned).toBe(true);
    expect(currentBelt(p, s, idx.belts, rules)?.id).toBe("white");
    p = assess(project(p, m1.projectId!), m1.testId!, 0.85);
    expect(currentBelt(p, s, idx.belts, rules)?.id).toBe("orange");
  });

  it("black belt needs the final exam and all L4 tasks", () => {
    let p = emptyProgress();
    for (const m of s.modules) for (const t of m.topics) p = pass(p, t.tasks.L4.id);
    expect(beltsFor(p, s, idx.belts, rules).find((b) => b.belt.id === "black")?.earned).toBe(false);
    p = assess(p, "rd.final", 0.75, 0.75);
    expect(beltsFor(p, s, idx.belts, rules).find((b) => b.belt.id === "black")?.earned).toBe(true);
    expect(badgesFor(p, s, rules).find((b) => b.id === "black-belt-l4")?.earned).toBe(true);
  });

  it("subject done needs all modules and the final exam >= 75 %", () => {
    let p = emptyProgress();
    for (const m of [m1, m2]) p = assess(project(p, m.projectId!), m.testId!, 0.9);
    expect(subjectDone(p, s, rules)).toBe(false);
    p = assess(p, "rd.final", 0.74, 0.75);
    expect(subjectDone(p, s, rules)).toBe(false);
    p = assess(p, "rd.final", 0.75, 0.75);
    expect(subjectDone(p, s, rules)).toBe(true);
  });
});

describe("assessments", () => {
  it("failing locks retry for retry_after_hours; best score is kept", () => {
    let p = assess(emptyProgress(), "rd.m1.test", 0.6);
    expect(p.assessments["rd.m1.test"].lockedUntil).toBe(now + 24 * 3600 * 1000);
    p = assess(p, "rd.m1.test", 0.9);
    expect(p.assessments["rd.m1.test"]).toMatchObject({ best: 0.9, passed: true, lockedUntil: null });
    p = assess(p, "rd.m1.test", 0.5);
    expect(p.assessments["rd.m1.test"].best).toBe(0.9);
    expect(p.assessments["rd.m1.test"].attempts).toHaveLength(3);
  });
});

describe("acceptance criteria", () => {
  it("ticks only when every verifier is satisfied", () => {
    let p = correct(emptyProgress(), "rd.m1.t1-1.q1");
    const ac1 = t11.acceptance[0];
    expect(criterionMet(p, ac1.verified_by, idx)).toBe(false);
    p = pass(p, t11.tasks.L2.id);
    expect(criterionMet(p, ac1.verified_by, idx)).toBe(true);
  });

  it("resolves widget, project, test and quiz:<topic> refs", () => {
    let p = emptyProgress();
    p = { ...p, widgets: { "rd.m1.t1-1": now } };
    expect(refSatisfied(p, "widget:rd.m1.t1-1", idx)).toBe(true);
    expect(refSatisfied(p, "project:rd.m1.project", idx)).toBe(false);
    p = project(p, "rd.m1.project");
    expect(refSatisfied(p, "project:rd.m1.project", idx)).toBe(true);
    p = apply(p, reducers.recordAssessment(p, "rd.m1.test", 0.5, 0.8, 24, { "rd.m1.test.a": true }, now));
    expect(refSatisfied(p, "test:rd.m1.test.a", idx)).toBe(true);
    expect(refSatisfied(p, "test:rd.m1.test", idx)).toBe(false);
    expect(refSatisfied(p, "quiz:rd.m1.t1-1", idx)).toBe(false);
    p = correct(correct(p, "rd.m1.t1-1.q1"), "rd.m1.t1-1.q2");
    expect(refSatisfied(p, "quiz:rd.m1.t1-1", idx)).toBe(true);
  });
});

describe("Module 0 (refresher topics, foundations test)", () => {
  const r1 = makeTopic("rd.m0.t0-1", "rd.m0", ["rd.m0.t0-1.q1"]);
  const withM0: SubjectIndex = {
    ...s,
    modules: s.modules.map((m) => (m.kind === "diagnostic" ? { ...m, topics: [r1], testId: "rd.m0.test", testThreshold: 0.7, projectId: "rd.m0.project" } : m)),
  };

  it("Module 0 topics count in progress", () => {
    const p = finishTopic(emptyProgress(), r1);
    const sp = subjectProgress(p, withM0, rules);
    expect(sp.total).toBe(subjectProgress(p, s, rules).total + 1);
    expect(sp.done).toBe(1);
  });

  it("are not required for the black belt or subject done", () => {
    let p = emptyProgress();
    for (const m of s.modules) for (const t of m.topics) p = pass(p, t.tasks.L4.id); // no L4 on the refresher topic
    p = assess(p, "rd.final", 0.8, 0.75);
    for (const m of [m1, m2]) p = assess(project(p, m.projectId!), m.testId!, 0.9);
    expect(beltsFor(p, withM0, idx.belts, rules).find((b) => b.belt.id === "black")?.earned).toBe(true);
    expect(subjectDone(p, withM0, rules)).toBe(true);
  });

  it("the foundations badge needs the Module 0 test passed", () => {
    let p = emptyProgress();
    expect(badgesFor(p, s, rules).some((b) => b.id === "foundations")).toBe(false); // no Module 0 test: no badge
    expect(badgesFor(p, withM0, rules).find((b) => b.id === "foundations")?.earned).toBe(false);
    p = assess(p, "rd.m0.test", 0.75, 0.7);
    expect(foundationsPassed(p, withM0)).toBe(true);
    expect(badgesFor(p, withM0, rules).find((b) => b.id === "foundations")?.earned).toBe(true);
  });
});
