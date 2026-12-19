/**
 * Pure helpers behind useLabState: layered merge (defaults ← content params ← URL) with type
 * coercion, and the compact URL encoding used by Share (`?lab=<base64url JSON>` or `#lab=…`).
 * No React, no DOM globals except the optional `location`-like input, so everything here is unit-tested.
 */

export type LabStateShape = Record<string, unknown>;

/** URL query / hash key that carries lab state. */
export const LAB_URL_PARAM = "lab";

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Coerce `value` to the shape of `like` (the default). Returns `undefined` when the value cannot
 * represent that shape, so a bad URL or a typo in content never breaks a lab.
 *  - number → finite number (numeric strings accepted)
 *  - boolean → boolean ("true"/"false"/0/1 accepted)
 *  - string → string
 *  - array → array whose items coerce like `like[0]` (any length; empty default accepts primitives)
 *  - object → per-key coercion of the keys present in `like`
 */
export function coerceLike(like: unknown, value: unknown): unknown {
  if (value === undefined || value === null) return undefined;
  if (typeof like === "number") {
    const n = typeof value === "string" ? Number(value) : value;
    return typeof n === "number" && Number.isFinite(n) ? n : undefined;
  }
  if (typeof like === "boolean") {
    if (typeof value === "boolean") return value;
    if (value === "true" || value === 1) return true;
    if (value === "false" || value === 0) return false;
    return undefined;
  }
  if (typeof like === "string") return typeof value === "string" ? value : undefined;
  if (Array.isArray(like)) {
    if (!Array.isArray(value)) return undefined;
    if (like.length === 0) return value.every((v) => ["number", "string", "boolean"].includes(typeof v)) ? value.slice() : undefined;
    const out: unknown[] = [];
    for (const v of value) {
      const c = coerceLike(like[0], v);
      if (c === undefined) return undefined;
      out.push(c);
    }
    return out;
  }
  if (isPlainObject(like)) {
    if (!isPlainObject(value)) return undefined;
    return mergeState(like, value);
  }
  return undefined;
}

/** Merge layers onto `defaults`, left to right. Unknown keys and values of the wrong type are ignored. */
export function mergeState<S extends LabStateShape>(defaults: S, ...layers: Array<Record<string, unknown> | null | undefined>): S {
  const out: Record<string, unknown> = { ...defaults };
  for (const layer of layers) {
    if (!layer) continue;
    for (const key of Object.keys(defaults)) {
      if (!(key in layer)) continue;
      const c = coerceLike(defaults[key], layer[key]);
      if (c !== undefined) out[key] = c;
    }
  }
  return out as S;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  if (isPlainObject(a) && isPlainObject(b)) {
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => deepEqual(a[k], b[k]));
  }
  return false;
}

/** Keys of `state` whose value differs from `base` (what Share needs to store). */
export function diffState(base: LabStateShape, state: LabStateShape): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(state)) if (!deepEqual(base[k], state[k])) out[k] = state[k];
  return out;
}

/** Round floats to 6 significant digits so shared URLs stay short. */
function roundForUrl(_key: string, v: unknown): unknown {
  if (typeof v === "number" && !Number.isInteger(v)) return Number(v.toPrecision(6));
  return v;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export interface UrlPayload {
  /** Scope key: lab id + content mode, so a link only applies to the lab it was made in. */
  k: string;
  /** State diff against defaults ← params. */
  s: Record<string, unknown>;
}

export function encodeLabState(scope: string, diff: Record<string, unknown>): string {
  const json = JSON.stringify({ k: scope, s: diff } satisfies UrlPayload, roundForUrl);
  return toBase64Url(new TextEncoder().encode(json));
}

/** Decode a `lab` value; returns null on anything malformed. */
export function decodeLabState(encoded: string): UrlPayload | null {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(fromBase64Url(encoded)));
    if (!isPlainObject(parsed) || typeof parsed.k !== "string" || !isPlainObject(parsed.s)) return null;
    return { k: parsed.k, s: parsed.s };
  } catch {
    return null;
  }
}

/** Read the `lab` value from a query string (`?lab=`) or hash (`#lab=`); query wins. */
export function readLabParam(search: string, hash: string): string | null {
  const q = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get(LAB_URL_PARAM);
  if (q) return q;
  const h = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash).get(LAB_URL_PARAM);
  return h || null;
}

/** State stored in a URL for this scope, or null. */
export function stateFromUrl(scope: string, search: string, hash: string): Record<string, unknown> | null {
  const raw = readLabParam(search, hash);
  if (!raw) return null;
  const p = decodeLabState(raw);
  return p && p.k === scope ? p.s : null;
}

/**
 * Build a URL (path + query + hash) with the lab state set, or removed when `diff` is empty.
 * A `#lab=` hash is dropped in favour of the query parameter.
 */
export function withLabParam(href: string, scope: string, diff: Record<string, unknown>): string {
  const u = new URL(href, "http://x.invalid");
  if (Object.keys(diff).length) u.searchParams.set(LAB_URL_PARAM, encodeLabState(scope, diff));
  else u.searchParams.delete(LAB_URL_PARAM);
  if (u.hash.startsWith("#lab=")) u.hash = "";
  const rel = u.pathname + u.search + u.hash;
  return href.startsWith("http") ? u.origin + rel : rel;
}
