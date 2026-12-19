import { describe, it, expect } from "vitest";
import { scoreAreas } from "./refreshers";

const areas = [
  { id: "linear-algebra", questionIds: ["q1", "q2"] },
  { id: "calculus", questionIds: ["q3"] },
  { id: "python", questionIds: ["q4", "q5"] },
  { id: "unasked", questionIds: ["q9"] },
];

describe("diagnostic refresher areas", () => {
  it("scores each area on its asked questions and puts weak areas first", () => {
    const asked = new Set(["q1", "q2", "q3", "q4", "q5"]);
    const right = new Set(["q1", "q3", "q4"]);
    const r = scoreAreas(areas, asked, (q) => right.has(q));
    expect(r.map((a) => [a.area.id, a.score, a.weak])).toEqual([
      ["linear-algebra", 0.5, true],
      ["python", 0.5, true],
      ["calculus", 1, false],
      ["unasked", null, false],
    ]);
  });

  it("orders weak areas by score", () => {
    const asked = new Set(["q1", "q2", "q3", "q4", "q5"]);
    const r = scoreAreas(areas, asked, (q) => q === "q4");
    expect(r.filter((a) => a.weak).map((a) => a.area.id)).toEqual(["linear-algebra", "calculus", "python"]);
  });
});
