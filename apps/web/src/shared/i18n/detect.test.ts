import { describe, it, expect } from "vitest";
import { runInNewContext } from "node:vm";
import { chooseLocale, localeFromPath, stripLocale, withLocale, switchLocalePath, redirectScript } from "./detect";
import { LOCALE_STORAGE_KEY } from "./config";

describe("locale choice", () => {
  it("prefers the saved choice", () => {
    expect(chooseLocale("pl", ["en-US"])).toBe("pl");
    expect(chooseLocale("en", ["pl-PL"])).toBe("en");
  });
  it("ignores an invalid saved value and uses the first supported browser language", () => {
    expect(chooseLocale("de", ["de-DE", "pl-PL", "en"])).toBe("pl");
    expect(chooseLocale(null, ["en-GB", "pl"])).toBe("en");
    expect(chooseLocale(undefined, ["PL"])).toBe("pl");
  });
  it("falls back to English", () => {
    expect(chooseLocale(null, ["uk-UA", "de"])).toBe("en");
    expect(chooseLocale(null, [])).toBe("en");
  });
});

describe("locale paths", () => {
  it("reads, strips and adds the prefix", () => {
    expect(localeFromPath("/pl/learn/x/")).toBe("pl");
    expect(localeFromPath("/learn/x/")).toBeNull();
    expect(localeFromPath("/plx/")).toBeNull();
    expect(stripLocale("/pl/learn/x/")).toBe("/learn/x/");
    expect(stripLocale("/en")).toBe("/");
    expect(stripLocale("/curriculum/")).toBe("/curriculum/");
    expect(withLocale("pl", "/")).toBe("/pl/");
    expect(withLocale("en", "/learn/a")).toBe("/en/learn/a");
  });
  it("switches the language of the same page", () => {
    expect(switchLocalePath("/en/learn/robot-dynamics/m1-kinematics/rotation-representations/", "pl")).toBe("/pl/learn/robot-dynamics/m1-kinematics/rotation-representations/");
    expect(switchLocalePath("/pl/", "en")).toBe("/en/");
    expect(switchLocalePath("/pl", "en")).toBe("/en/");
  });
});

/** Runs the shipped inline redirect script against a fake browser. */
function redirect(opts: { path: string; search?: string; hash?: string; saved?: string | null; languages?: string[]; storageThrows?: boolean }): string {
  let target = "";
  const ctx = {
    localStorage: {
      getItem: (k: string) => {
        if (opts.storageThrows) throw new Error("denied");
        return k === LOCALE_STORAGE_KEY ? (opts.saved ?? null) : null;
      },
    },
    navigator: { languages: opts.languages ?? [], language: opts.languages?.[0] ?? "" },
    location: { pathname: opts.path, search: opts.search ?? "", hash: opts.hash ?? "", replace: (u: string) => (target = u) },
  };
  runInNewContext(redirectScript, ctx);
  return target;
}

describe("redirect script (unprefixed URLs)", () => {
  it("root → saved locale, else browser language, else English", () => {
    expect(redirect({ path: "/", saved: "pl", languages: ["en-US"] })).toBe("/pl/");
    expect(redirect({ path: "/", languages: ["pl-PL", "en"] })).toBe("/pl/");
    expect(redirect({ path: "/", languages: ["fr-FR"] })).toBe("/en/");
    expect(redirect({ path: "/", languages: ["pl"], storageThrows: true })).toBe("/pl/");
  });
  it("old URLs keep their path, query and hash", () => {
    expect(redirect({ path: "/playground/arm-lab/", search: "?a=1", hash: "#s=2", languages: ["en"] })).toBe("/en/playground/arm-lab/?a=1#s=2");
    expect(redirect({ path: "/learn/robot-dynamics/", saved: "pl" })).toBe("/pl/learn/robot-dynamics/");
  });
});
