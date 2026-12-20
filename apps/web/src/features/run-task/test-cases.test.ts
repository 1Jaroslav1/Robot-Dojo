import { describe, expect, it } from "vitest";
import { caseFromCall, composeInput, initialCases, parseSignatures, splitArgs } from "./test-cases";

const STARTER = `import numpy as np

def cross(a, b):
    pass

def step(x: np.ndarray,
         h: float = 1e-6,  # size, in metres
         mode="forward") -> np.ndarray:
    pass

def _private(q):
    pass
`;

describe("test cases", () => {
  it("splits arguments at top-level commas only", () => {
    expect(splitArgs("np.array([1, 2]), (3, 4), 'a,b'")).toEqual(["np.array([1, 2])", "(3, 4)", "'a,b'"]);
    expect(splitArgs("a)(b")).toBeNull();
  });

  it("reads the public functions of the starter", () => {
    expect(parseSignatures(STARTER)).toEqual([
      { name: "cross", params: ["a", "b"] },
      { name: "step", params: ["x", "h", "mode"] },
    ]);
  });

  it("puts example values under parameter names and composes the call back", () => {
    const signatures = parseSignatures(STARTER);
    const built = caseFromCall("q = 1\nstep(q, mode='central')", signatures);
    expect(built).toEqual({
      kind: "call",
      fn: "step",
      setup: "q = 1",
      args: [
        { name: "x", value: "q" },
        { name: "h", value: "" },
        { name: "mode", value: "'central'" },
      ],
    });
    expect(composeInput(built)).toBe("q = 1\nstep(q, mode='central')");
  });

  it("keeps a call it cannot split as code", () => {
    expect(caseFromCall("Arm().reach(1)", parseSignatures(STARTER))).toEqual({ kind: "code", code: "Arm().reach(1)" });
  });

  it("starts with one case per example, or one for the first function", () => {
    const examples = [{ function: "cross", call: "cross([1], [2])", result: "" }];
    expect(initialCases(STARTER, examples).map(composeInput)).toEqual(["cross([1], [2])"]);
    expect(initialCases(STARTER, []).map(composeInput)).toEqual(["cross()"]);
    expect(initialCases("class A:\n    pass\n", [])).toEqual([{ kind: "code", code: "" }]);
  });
});
