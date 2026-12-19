import { describe, it, expect } from "vitest";
import { fuzzyFilter, fuzzyScore } from "./fuzzy";

describe("fuzzy", () => {
  const items = ["T1.1 Rotation representations", "T1.4 Forward kinematics of serial manipulators", "Arm Lab", "Module 1 test"];
  it("matches subsequences and ranks word starts / contiguous runs higher", () => {
    expect(fuzzyScore("rot", "Rotation")).not.toBeNull();
    expect(fuzzyScore("xyz", "Rotation")).toBeNull();
    expect(fuzzyFilter(items, "fk", (s) => s)[0]).toContain("Forward kinematics");
    expect(fuzzyFilter(items, "arm", (s) => s)[0]).toBe("Arm Lab");
  });
  it("empty query returns everything in order", () => {
    expect(fuzzyFilter(items, "", (s) => s)).toEqual(items);
  });
});
