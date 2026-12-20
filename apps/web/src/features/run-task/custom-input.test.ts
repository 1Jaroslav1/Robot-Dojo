import { describe, expect, it } from "vitest";
import { buildCustomTest, CUSTOM_MARK, parseCustomOutput } from "./custom-input";

describe("custom input", () => {
  it("embeds the input and the reference as Python strings", () => {
    const source = buildCustomTest('f("a")\nf(2)', "def f(x):\n    return x\n");
    expect(source).toContain('source = "f(\\"a\\")\\nf(2)"');
    expect(source).toContain('solution = "def f(x):\\n    return x\\n"');
    expect(buildCustomTest("1", null)).toContain("solution = None");
  });

  it("splits the learner's prints from the comparison", () => {
    const outcome = { yours: "1", error: null, expected: "1", expectedError: null, match: true };
    const parsed = parseCustomOutput(`hello\n\n${CUSTOM_MARK}${JSON.stringify(outcome)}\n`);
    expect(parsed).toEqual({ printed: "hello\n", outcome });
  });

  it("keeps the output when there is no comparison", () => {
    expect(parseCustomOutput("only prints\n")).toEqual({ printed: "only prints\n", outcome: null });
  });
});
