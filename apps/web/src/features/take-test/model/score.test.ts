import { describe, it, expect } from "vitest";
import { totalScore, scoreByTopic, scoreByCriterion, type ScoredItem } from "./score";

const items: ScoredItem[] = [
  { id: "rd.m1.t1-1.q1", kind: "question", points: 1, topicId: "rd.m1.t1-1", label: "Q1" },
  { id: "rd.m1.t1-1.q2", kind: "question", points: 0, topicId: "rd.m1.t1-1", label: "Q2" },
  { id: "rd.m1.t1-2.q1", kind: "question", points: 1, topicId: "rd.m1.t1-2", label: "Q3" },
  { id: "rd.m1.test.c", kind: "task", points: 0.5, topicId: null, label: "Task c" },
];

describe("scoring", () => {
  it("total is the mean of item points", () => {
    expect(totalScore(items)).toBeCloseTo(2.5 / 4);
    expect(totalScore([])).toBe(0);
  });
  it("per topic", () => {
    const r = scoreByTopic(items, { "rd.m1.t1-1": "T1.1" });
    expect(r.find((x) => x.topicId === "rd.m1.t1-1")).toMatchObject({ title: "T1.1", score: 0.5, items: 2 });
  });
  it("per acceptance criterion via quiz:, quiz:<topic>, test: refs", () => {
    const r = scoreByCriterion(
      items,
      [
        {
          topicId: "rd.m1.t1-1",
          topicTitle: "T1.1",
          acceptance: [
            { id: "ac1", text: "q1 only", verified_by: ["quiz:rd.m1.t1-1.q1", "task:rd.m1.t1-1.L2"] },
            { id: "ac2", text: "whole quick check", verified_by: ["quiz:rd.m1.t1-1"] },
            { id: "ac3", text: "graded task", verified_by: ["test:rd.m1.test.c"] },
            { id: "ac4", text: "not covered", verified_by: ["task:rd.m1.t1-1.L3"] },
            { id: "ac5", text: "whole test", verified_by: ["test:rd.m1.test"] },
          ],
        },
      ],
      "rd.m1.test",
    );
    const by = Object.fromEntries(r.map((x) => [x.acId, x.score]));
    expect(by).toEqual({ ac1: 1, ac2: 0.5, ac3: 0.5, ac5: 2.5 / 4 });
  });
});
