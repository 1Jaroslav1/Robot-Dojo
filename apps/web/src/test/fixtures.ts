import type { CourseIndex, ModuleIndex, SubjectIndex, TopicIndex, TaskCode } from "@/shared/content/types";

export function topic(id: string, moduleId: string, questionIds: string[]): TopicIndex {
  const tasks = Object.fromEntries((["L1", "L2", "L3", "L4"] as TaskCode[]).map((c) => [c, { id: `${id}.${c}`, available: true }])) as TopicIndex["tasks"];
  return {
    id,
    code: "T",
    slug: id.replace(/\./g, "-"),
    title: id,
    moduleId,
    moduleSlug: moduleId,
    subjectId: "robot-dynamics",
    minutes: 30,
    level: null,
    questionIds,
    tasks,
    acceptance: [
      { id: "ac1", text: "both", verified_by: [`quiz:${questionIds[0] ?? id}`, `task:${id}.L2`] },
      { id: "ac2", text: "widget", verified_by: [`widget:${id}`] },
    ],
  };
}

export function module(id: string, n: number, topics: TopicIndex[]): ModuleIndex {
  return { id, slug: `m${n}`, number: n, kind: "standard", title: id, hours: 10, projectId: `${id}.project`, testId: `${id}.test`, testThreshold: 0.8, testGradedTaskIds: [`${id}.test.a`], topics };
}

export function makeIndex(): CourseIndex {
  const m1 = module("rd.m1", 1, [topic("rd.m1.t1-1", "rd.m1", ["rd.m1.t1-1.q1", "rd.m1.t1-1.q2"]), topic("rd.m1.t1-2", "rd.m1", [])]);
  const m2 = module("rd.m2", 2, [topic("rd.m2.t2-1", "rd.m2", ["rd.m2.t2-1.q1"])]);
  const m0: ModuleIndex = { id: "rd.m0", slug: "m0", number: 0, kind: "diagnostic", title: "Diagnostic", hours: 0.5, projectId: null, testId: null, testThreshold: null, testGradedTaskIds: [], topics: [] };
  const subject: SubjectIndex = {
    id: "robot-dynamics",
    code: "rd",
    title: "Robot Dynamics",
    diagnostic: { id: "rd.m0.diagnostic", threshold: 0.7, moduleSlug: "m0" },
    finalExam: { id: "rd.final", threshold: 0.75, gradedTaskIds: ["rd.final.t1"] },
    modules: [m0, m1, m2],
  };
  return {
    passRules: {
      topic_done: { quick_check_all_correct: true, retries_allowed: true, tasks_required: ["L1", "L2"] },
      topic_mastered: { tasks_required: ["L1", "L2", "L3"] },
      module_done: { project_passed: true, module_test_min_score: 0.8 },
      subject_done: { all_modules_done: true, final_exam_min_score: 0.75 },
      black_belt_badge: { tasks_required: ["L4"] },
    },
    belts: [
      { id: "white", order: 0, subject: "robot-dynamics", requirement: { kind: "diagnostic_passed" } },
      { id: "yellow", order: 1, subject: "robot-dynamics", requirement: { kind: "modules_done", modules: ["rd.m1"] } },
      { id: "orange", order: 2, subject: "robot-dynamics", requirement: { kind: "modules_done", modules: ["rd.m2"] } },
      { id: "black", order: 6, subject: "robot-dynamics", requirement: { kind: "final_exam_and_all_l4" } },
    ],
    reviewDays: [1, 3, 7],
    subjects: [subject],
    search: [],
  };
}
