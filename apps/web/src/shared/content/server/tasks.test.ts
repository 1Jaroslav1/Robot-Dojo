import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CONTENT_DIR } from "./load";
import { readExamples } from "./tasks";

const T01 = join(CONTENT_DIR, "robot-dynamics", "m0-diagnostic", "t0-1-vectors-dot-and-cross-product-skew-symmetric-matrices");

describe("readExamples", () => {
  it("reads the generated examples next to a starter", () => {
    const ex = readExamples(T01, "tasks/L1_starter.py");
    expect(ex.length).toBeGreaterThan(0);
    expect(ex[0]).toEqual({ function: "cross", call: "cross(np.array([1.0, 2.0, 2.0]), np.array([2.0, 0.0, 1.0]))", result: "np.array([2.0, 3.0, -4.0])" });
  });

  it("has no examples without a starter or an examples file", () => {
    expect(readExamples(T01, null)).toEqual([]);
    expect(readExamples(T01, "tasks/nope_starter.py")).toEqual([]);
    expect(readExamples(T01, "tasks/L1_solution.py")).toEqual([]);
  });

  it("ignores a malformed file", () => {
    const dir = mkdtempSync(join(tmpdir(), "rd-examples-"));
    writeFileSync(join(dir, "X_examples.json"), JSON.stringify({ examples: [{ function: "f", call: 1 }] }));
    expect(readExamples(dir, "X_starter.py")).toEqual([]);
    writeFileSync(join(dir, "Y_examples.json"), "{not json");
    expect(readExamples(dir, "Y_starter.py")).toEqual([]);
  });
});
