"use client";
import { useCallback } from "react";
import { useLocale } from "@/shared/i18n";
import { fmtLocale } from "./latex";

/** `const f = useFmt(); f(1.5, 2)` → "1.50" (en) / "1,50" (pl). Locale-aware text numbers for lab UI. */
export function useFmt(): (v: number, precision?: number) => string {
  const locale = useLocale();
  return useCallback((v: number, precision = 3) => fmtLocale(v, precision, locale), [locale]);
}
