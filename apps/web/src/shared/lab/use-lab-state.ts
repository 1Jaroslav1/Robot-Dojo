"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { diffState, mergeState, stateFromUrl, withLabParam, type LabStateShape } from "./url-state";

export interface UseLabStateOptions<S> {
  /** Lab id (e.g. "frame-lab"); part of the URL scope. */
  id: string;
  variant: "lesson" | "playground";
  /**
   * Extra scope (usually the content mode). A shared link only applies to a lab with the same
   * id + scope, so a link made in one lesson widget does not hijack a different one on the page.
   */
  scope?: string;
  /** Sanitise a merged state (clamp ranges, map aliases). Runs after every merge and update. */
  validate?: (s: S) => S;
  /** URL write debounce (playground only). Default 300 ms. */
  debounceMs?: number;
}

export interface LabStateApi<S> {
  state: S;
  /** Set one key. */
  set: <K extends keyof S>(key: K, value: S[K]) => void;
  /** Shallow-merge a partial state (or a function of the current state). */
  patch: (p: Partial<S> | ((s: S) => Partial<S>)) => void;
  /** Back to defaults ← content params (drops URL state). */
  reset: () => void;
  /** Absolute URL of the current page with this state encoded (for Share). */
  shareUrl: () => string;
  /** defaults ← params, i.e. what reset() returns to. */
  base: S;
}

/**
 * Lab state with three layers: `defaults` ← content `params` ← URL (`?lab=` or `#lab=`).
 * Only keys present in `defaults` are read, each coerced to the default's type. In the playground
 * variant the state is written back to the URL (debounced, history.replaceState) so the address bar
 * is always shareable; lessons never touch the URL.
 */
export function useLabState<S extends LabStateShape>(defaults: S, params: Record<string, unknown>, opts: UseLabStateOptions<S>): LabStateApi<S> {
  const { id, variant, scope = "", validate, debounceMs = 300 } = opts;
  const key = `${id}:${scope}`;
  const paramsKey = JSON.stringify(params ?? {});
  // `validate` should be stable (module function or useMemo); it is a dependency of the merge.
  const fix = useCallback((s: S) => (validate ? validate(s) : s), [validate]);

  // defaults/params may be new objects every render; key them by content.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- defaults and params may be new objects every render; paramsKey keys them by content
  const base = useMemo(() => fix(mergeState(defaults, params)), [paramsKey, fix]);

  const [state, setState] = useState<S>(() => {
    if (typeof window === "undefined") return base;
    return fix(mergeState(base, stateFromUrl(key, window.location.search, window.location.hash)));
  });

  // content params changed (e.g. a quiz renders a different preset): start from the new base
  const [prevBase, setPrevBase] = useState(base);
  if (prevBase !== base) {
    setPrevBase(base);
    setState(base);
  }

  const set = useCallback(<K extends keyof S>(k: K, v: S[K]) => setState((s) => fix({ ...s, [k]: v })), [fix]);
  const patch = useCallback(
    (p: Partial<S> | ((s: S) => Partial<S>)) => setState((s) => fix({ ...s, ...(typeof p === "function" ? p(s) : p) })),
    [fix],
  );
  const reset = useCallback(() => setState(base), [base]);

  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });
  const shareUrl = useCallback(() => {
    if (typeof window === "undefined") return "";
    return withLabParam(window.location.href, key, diffState(base, stateRef.current));
  }, [base, key]);

  useEffect(() => {
    if (variant !== "playground" || typeof window === "undefined") return;
    const t = setTimeout(() => {
      const next = withLabParam(window.location.pathname + window.location.search + window.location.hash, key, diffState(base, state));
      const cur = window.location.pathname + window.location.search + window.location.hash;
      if (next !== cur) window.history.replaceState(window.history.state, "", next);
    }, debounceMs);
    return () => clearTimeout(t);
  }, [state, base, key, variant, debounceMs]);

  return { state, set, patch, reset, shareUrl, base };
}
