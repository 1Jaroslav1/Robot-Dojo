import { describe, it, expect } from "vitest";
import { splitLesson } from "./mdx";

describe("splitLesson", () => {
  it("splits a Polish lesson (lesson.pl.mdx) by its Polish headings", () => {
    const s = splitLesson("## Dlaczego to ważne\nRobot.\n\n## Koncepcja\nWzór $x$\n\n## Przykład obliczeniowy\nKrok 1\n");
    expect(s.why).toBe("Robot.");
    expect(s.concept).toBe("Wzór $x$");
    expect(s.worked).toBe("Krok 1");
  });

  it("splits the three C.3 sections", () => {
    const s = splitLesson("## Why it matters\nA robot.\n\n## Concept\nMath $x$\n\n### Sub\nmore\n\n## Worked example\nStep 1\n");
    expect(s.why).toBe("A robot.");
    expect(s.concept).toContain("Math $x$");
    expect(s.concept).toContain("### Sub");
    expect(s.worked).toBe("Step 1");
  });
  it("ignores headings inside code fences and keeps unknown sections in place", () => {
    const s = splitLesson("## Concept\n```\n## not a heading\n```\n## Extra notes\nx\n");
    expect(s.concept).toContain("## not a heading");
    expect(s.concept).toContain("## Extra notes");
    expect(s.why).toBeNull();
    expect(s.worked).toBeNull();
  });
});
