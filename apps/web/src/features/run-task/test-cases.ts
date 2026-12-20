/**
 * Test cases of the "your own input" panel: one function call per case, edited argument by argument.
 * A call that cannot be split into named arguments is kept as free Python code.
 */
import type { TaskExample } from "@/shared/content/types";

export interface Signature {
  name: string;
  params: string[];
}

export type TestCase =
  | { kind: "call"; fn: string; setup: string; args: { name: string; value: string }[] }
  | { kind: "code"; code: string };

/** Splits at top-level commas; null when brackets or quotes do not balance. */
export function splitArgs(source: string): string[] | null {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === "(" || c === "[" || c === "{") depth++;
    else if (c === ")" || c === "]" || c === "}") {
      if (--depth < 0) return null;
    } else if (c === "," && depth === 0) {
      parts.push(source.slice(start, i));
      start = i + 1;
    }
  }
  if (depth !== 0 || quote) return null;
  parts.push(source.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** Public top-level functions of the starter. Ones with `*` in the signature are left out. */
export function parseSignatures(starter: string): Signature[] {
  const found: Signature[] = [];
  for (const m of starter.matchAll(/^def ([A-Za-z]\w*)\(([\s\S]*?)\)\s*(?:->[^\n]*?)?:/gm)) {
    const params = splitArgs(m[2].replace(/#[^\n]*/g, ""));
    if (!params || params.some((p) => p.startsWith("*"))) continue;
    found.push({ name: m[1], params: params.filter((p) => p !== "/").map((p) => p.split(/[:=]/)[0].trim()) });
  }
  return found;
}

/** A case for one example call, with the values placed under the parameter names. */
export function caseFromCall(call: string, signatures: Signature[]): TestCase {
  const lines = call.trimEnd().split("\n");
  const m = /^([A-Za-z]\w*)\(([\s\S]*)\)$/.exec(lines[lines.length - 1]);
  const signature = m && signatures.find((s) => s.name === m[1]);
  const values = m && splitArgs(m[2]);
  if (!signature || !values || values.length > signature.params.length) return { kind: "code", code: call };

  const args = signature.params.map((name) => ({ name, value: "" }));
  for (const [i, value] of values.entries()) {
    const keyword = /^(\w+)\s*=(?!=)\s*([\s\S]*)$/.exec(value);
    const target = keyword ? args.find((a) => a.name === keyword[1]) : args[i];
    if (!target) return { kind: "code", code: call };
    target.value = keyword ? keyword[2] : value;
  }
  return { kind: "call", fn: signature.name, setup: lines.slice(0, -1).join("\n").trim(), args };
}

/** The starting case of a function: its example, or empty fields. */
export function caseForFunction(signature: Signature, examples: TaskExample[]): TestCase {
  const example = examples.find((e) => e.function === signature.name);
  const built = example && caseFromCall(example.call, [signature]);
  return built ?? { kind: "call", fn: signature.name, setup: "", args: signature.params.map((name) => ({ name, value: "" })) };
}

/** One case per example; without examples, one for the first function. */
export function initialCases(starter: string, examples: TaskExample[]): TestCase[] {
  const signatures = parseSignatures(starter);
  if (examples.length > 0) return examples.map((e) => caseFromCall(e.call, signatures));
  return [signatures[0] ? caseForFunction(signatures[0], []) : { kind: "code", code: "" }];
}

/** The Python that is evaluated for a case. Empty fields are left to the parameter's default. */
export function composeInput(testCase: TestCase): string {
  if (testCase.kind === "code") return testCase.code;
  let skipped = false;
  const values: string[] = [];
  for (const { name, value } of testCase.args) {
    const v = value.trim();
    if (!v) skipped = true;
    else values.push(skipped ? `${name}=${v}` : v);
  }
  const call = `${testCase.fn}(${values.join(", ")})`;
  return testCase.setup.trim() ? `${testCase.setup}\n${call}` : call;
}
