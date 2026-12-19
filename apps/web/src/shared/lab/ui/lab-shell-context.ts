"use client";
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef } from "react";
import type { CsvColumn } from "../csv";

export interface CsvSource {
  label: string;
  get: () => CsvColumn[];
}

export interface LabShellContextValue {
  registerCsv: (id: string, source: CsvSource | null) => void;
  variant: "lesson" | "playground";
}

export const LabShellContext = createContext<LabShellContextValue | null>(null);

/** Read the enclosing LabShell (null outside one). */
export function useLabShell(): LabShellContextValue | null {
  return useContext(LabShellContext);
}

/**
 * Register data for the shell's Export CSV button. Plots do this automatically; call it for any
 * other data you want exportable (e.g. sampled workspace points). Pass label = null to skip.
 */
export function useCsvSource(label: string | null, get: () => CsvColumn[]): void {
  const ctx = useContext(LabShellContext);
  const id = useId();
  const getRef = useRef(get);
  useLayoutEffect(() => {
    getRef.current = get;
  });
  useEffect(() => {
    if (!ctx || label === null) return;
    ctx.registerCsv(id, { label, get: () => getRef.current() });
    return () => ctx.registerCsv(id, null);
  }, [ctx, id, label]);
}
