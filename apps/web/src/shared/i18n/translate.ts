import { DEFAULT_LOCALE, type Locale } from "./config";
import { messages, type Namespace } from "./registry";
import type { Message, PluralMessage } from "./types";

export type Vars = Record<string, string | number>;
export type TFunction = (key: string, vars?: Vars) => string;

function lookup(tree: unknown, key: string): Message | undefined {
  let node: unknown = tree;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  if (typeof node === "string") return node;
  if (typeof node === "object" && node !== null && typeof (node as PluralMessage).other === "string") return node as PluralMessage;
  return undefined;
}

function format(msg: Message, locale: Locale, vars?: Vars): string {
  let s: string;
  if (typeof msg === "string") s = msg;
  else {
    const n = Number(vars?.count ?? 0);
    const cat = new Intl.PluralRules(locale).select(n) as keyof PluralMessage;
    s = msg[cat] ?? msg.other;
  }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

/**
 * Translator for one namespace. Falls back to English, then to the key itself
 * (and warns in development) so a missing translation never breaks a page.
 */
export function createT(locale: Locale, ns: Namespace): TFunction {
  return (key, vars) => {
    const msg = lookup(messages[locale][ns], key) ?? lookup(messages[DEFAULT_LOCALE][ns], key);
    if (msg === undefined) {
      if (process.env.NODE_ENV !== "production") console.warn(`[i18n] missing ${ns}:${key}`);
      return key;
    }
    return format(msg, locale, vars);
  };
}

/** Server components and build-time code: `const t = getT(locale, "lesson")`. */
export const getT = createT;
