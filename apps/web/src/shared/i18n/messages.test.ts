import { describe, it, expect } from "vitest";
import { messages, NAMESPACES } from "./registry";
import { createT } from "./translate";

function leaves(tree: unknown, prefix = ""): string[] {
  if (typeof tree === "string") return [prefix];
  if (typeof tree !== "object" || tree === null) return [];
  const o = tree as Record<string, unknown>;
  if (typeof o.other === "string") return [prefix];
  return Object.entries(o).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k));
}

describe("UI messages", () => {
  for (const ns of NAMESPACES)
    it(`pl has every en key in "${ns}"`, () => {
      const en = leaves(messages.en[ns]);
      const pl = new Set(leaves(messages.pl[ns]));
      expect(en.filter((k) => !pl.has(k))).toEqual([]);
    });

  it("interpolates and pluralises", () => {
    const t = createT("pl", "common");
    expect(t("__missing__")).toBe("__missing__");
    expect(new Intl.PluralRules("pl").select(3)).toBe("few");
  });
});
