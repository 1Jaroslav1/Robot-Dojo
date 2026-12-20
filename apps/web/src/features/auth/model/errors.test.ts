import { describe, expect, it } from "vitest";
import { authErrorKey } from "./errors";

describe("authErrorKey", () => {
  it("maps known codes, hides a closed popup and falls back for the rest", () => {
    expect(authErrorKey({ code: "auth/invalid-credential" })).toBe("invalidCredential");
    expect(authErrorKey({ code: "auth/popup-closed-by-user" })).toBeNull();
    expect(authErrorKey(new Error("boom"))).toBe("unknown");
  });
});
