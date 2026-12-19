import { describe, it, expect } from "vitest";
import { parseNumber } from "./expr";

describe("parseNumber", () => {
  it.each([
    ["1", 1],
    ["-0.5", -0.5],
    ["1e-3", 0.001],
    ["0,25", 0.25],
    ["sqrt(2)/2", Math.SQRT1_2],
    ["√2/2", Math.SQRT1_2],
    ["pi/4", Math.PI / 4],
    ["π", Math.PI],
    ["90°", Math.PI / 2],
    ["2^3", 8],
    ["-2^2", -4],
    ["2*(3+4)", 14],
    ["cos(0)", 1],
    ["−1", -1],
  ])("%s", (s, v) => expect(parseNumber(s)).toBeCloseTo(v, 12));
  it.each(["", "abc", "1+", "(1", "1/0", "import os"])("rejects %s", (s) => expect(parseNumber(s)).toBeNull());
});
