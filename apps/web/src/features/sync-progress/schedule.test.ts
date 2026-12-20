import { describe, expect, it } from "vitest";
import { MAX_WAIT_MS, QUIET_MS, saveDelay } from "./schedule";

describe("saveDelay", () => {
  it("waits for quiet, but not past the longest wait", () => {
    expect(saveDelay(0, 0)).toBe(QUIET_MS);
    expect(saveDelay(0, MAX_WAIT_MS - 1000)).toBe(1000);
    expect(saveDelay(0, MAX_WAIT_MS + 1000)).toBe(0);
  });
});
