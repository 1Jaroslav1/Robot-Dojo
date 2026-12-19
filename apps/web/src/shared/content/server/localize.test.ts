import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { LoadedContent } from "@robot-dojo/content";
import { localize, readLocalizedAsset } from "./load";
import { glossaryForTopic } from "./glossary";

let dir: string;

const content = {
  curriculum: { title: "Curriculum", priorities: [], global_success_criterion: "Goal", subjects: [], recommended_order: [], order_notes: [] },
  labs: { labs: [{ id: "arm-lab", title: "Arm Lab", description: "Arms", used_in: [] }], shared_features: ["CSV export"] },
  gamification: { belts: [], spaced_review_days: [1], progress_storage: "x" },
  glossary: {
    terms: [
      { id: "jacobian", en: "Jacobian", pl: "Jakobian", symbol: "J", definition: { en: "Maps joint rates to twists", pl: "Odwzorowuje prędkości przegubów" }, topics: ["rd.m2.t2-1"] },
      { id: "torque", en: "Torque", pl: "Moment siły", definition: { en: "Turning force", pl: "Moment" }, topics: [] },
    ],
  },
  subjects: [
    {
      subject: { id: "robot-dynamics", code: "rd", title: "Robot Dynamics" },
      modules: [
        {
          module: { id: "rd.m1", title: "Kinematics", notes: [] },
          topics: [{ id: "rd.m1.t1-1", title: "Rotations", objectives: ["one", "two"], quick_check: { questions: [{ id: "rd.m1.t1-1.q1", prompt: "Q?", type: "truefalse", answer: true }] } }],
        },
      ],
      finalExam: { id: "rd.final" },
    },
  ],
} as unknown as LoadedContent;

const writeTr = (name: string, entries: unknown) => writeFileSync(join(dir, "i18n", "pl", name), JSON.stringify({ locale: "pl", entries }));

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "rd-i18n-"));
  mkdirSync(join(dir, "i18n", "pl"), { recursive: true });
  mkdirSync(join(dir, "m1", "t"), { recursive: true });
  writeFileSync(join(dir, "m1", "t", "L1.mdx"), "English statement");
  writeFileSync(join(dir, "m1", "t", "L2.mdx"), "English L2");
  writeFileSync(join(dir, "m1", "t", "L2.pl.mdx"), "Polska treść");
  writeFileSync(join(dir, "m1", "t", "L1_starter.py"), "x = 1");
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("content localisation", () => {
  it("English is returned unchanged", () => {
    expect(localize(content, dir, "en")).toBe(content);
  });

  it("translates per string and falls back to English where a translation is missing", () => {
    writeTr("m1.json", { "rd.m1.t1-1": { title: "Rotacje" }, "rd.m1.t1-1.q1": { prompt: "P?" } });
    const pl = localize(content, dir, "pl");
    const topic = pl.subjects[0].modules[0].topics[0];
    expect(topic.title).toBe("Rotacje");
    expect(topic.objectives).toEqual(["one", "two"]); // untranslated -> English
    expect(topic.quick_check.questions[0].prompt).toBe("P?");
    expect(pl.subjects[0].modules[0].module.title).toBe("Kinematics");
    expect(pl.labs.labs[0].title).toBe("Arm Lab");
    expect(content.subjects[0].modules[0].topics[0].title).toBe("Rotations"); // English copy untouched
  });

  it("fails on translation issues (unknown keys, wrong shapes), not on missing translations", () => {
    writeTr("m1.json", { "rd.m1.t1-1": { objectives: ["only one"] } });
    expect(() => localize(content, dir, "pl")).toThrow(/2 items|1 items/);
    writeTr("m1.json", { "rd.m9.nope": { title: "x" } });
    expect(() => localize(content, dir, "pl")).toThrow(/does not match any content/);
    writeTr("m1.json", {});
    expect(() => localize(content, dir, "pl")).not.toThrow();
  });

  it("reads <name>.pl.mdx when present, else the English file with fallback=true; Python is never translated", () => {
    expect(readLocalizedAsset(join(dir, "m1"), "t/L2.mdx", "pl")).toEqual({ source: "Polska treść", fallback: false });
    expect(readLocalizedAsset(join(dir, "m1"), "t/L1.mdx", "pl")).toEqual({ source: "English statement", fallback: true });
    expect(readLocalizedAsset(join(dir, "m1"), "t/L1.mdx", "en")).toEqual({ source: "English statement", fallback: false });
    expect(readLocalizedAsset(join(dir, "m1"), "t/L1_starter.py", "pl")).toEqual({ source: "x = 1", fallback: false });
    expect(readLocalizedAsset(join(dir, "m1"), null, "pl")).toBeNull();
  });

  it("glossary terms of a topic come in the page language with the other language alongside", () => {
    expect(glossaryForTopic(content.glossary, "rd.m2.t2-1", "pl")).toEqual([{ id: "jacobian", term: "Jakobian", other: "Jacobian", symbol: "J", definition: "Odwzorowuje prędkości przegubów" }]);
    expect(glossaryForTopic(content.glossary, "rd.m2.t2-1", "en")[0].term).toBe("Jacobian");
    expect(glossaryForTopic(content.glossary, "rd.m1.t1-1", "en")).toEqual([]);
  });
});
