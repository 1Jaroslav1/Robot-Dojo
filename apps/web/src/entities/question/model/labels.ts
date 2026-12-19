"use client";
import { useMemo } from "react";
import { useLocale, useT } from "@/shared/i18n";
import type { AnswerLabels } from "./grade";

/** Translated words and number format for `answerText` (namespace "quiz"). */
export function useAnswerLabels(): AnswerLabels {
  const t = useT("quiz");
  const locale = useLocale();
  return useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 6, useGrouping: false });
    const comma = nf.format(0.5).includes(",");
    return { true: t("true"), false: t("false"), alsoAccepted: (list) => t("alsoAccepted", { list }), num: (x) => nf.format(x), sep: comma ? "; " : ", " };
  }, [t, locale]);
}
