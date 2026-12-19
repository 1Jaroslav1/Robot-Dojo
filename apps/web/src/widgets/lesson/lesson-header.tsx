"use client";
import { useCourse, findModule, findTopic } from "@/entities/course";
import { useHydrated, moduleProgress, moduleSteps, topicDone, topicMastered, useProgressData } from "@/entities/progress";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { Badge } from "@/shared/ui/badge";
import { formatMinutes, formatPercent } from "@/shared/lib/format";
import { useLocale, useT } from "@/shared/i18n";

export function LessonHeader({ topicId, code, title, minutes, level, moduleTitle }: { topicId: string; code: string; title: string; minutes: number; level: string | null; moduleTitle: string }) {
  const idx = useCourse();
  const tl = useT("lesson");
  const tc = useT("common");
  const locale = useLocale();
  const hydrated = useHydrated();
  const progress = useProgressData();
  const t = findTopic(idx, topicId);
  const m = t ? findModule(idx, t.moduleId) : undefined;
  const mp = m && hydrated ? moduleProgress(progress, m, idx.passRules) : { done: 0, total: m?.topics.length ?? 0 };
  const steps = m && hydrated ? moduleSteps(progress, m, idx.passRules) : { done: 0, total: 0 };
  const summary = tc("progressSummary", { percent: formatPercent(steps.total ? steps.done / steps.total : 0, locale), done: mp.done, total: mp.total });
  const done = hydrated && t ? topicDone(progress, t, idx.passRules) : false;
  const mastered = hydrated && t ? topicMastered(progress, t, idx.passRules) : false;
  return (
    <header className="space-y-3" data-testid="lesson-header">
      <p className="text-sm text-muted-foreground">
        {code} · {moduleTitle}
      </p>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge>{formatMinutes(minutes, locale)}</Badge>
        {level ? <Badge tone="primary">{tc(`levels.${level}`)}</Badge> : <Badge>{tc("levelNotRated")}</Badge>}
        {mastered ? <Badge tone="success">{tl("badges.mastered")}</Badge> : done ? <Badge tone="success">{tl("badges.done")}</Badge> : null}
      </div>
      <div className="max-w-md">
        <p className="mb-1 text-xs text-muted-foreground">{tl("moduleProgress")}</p>
        <ProgressBar value={steps.done} max={steps.total} text={summary} label={tl("moduleProgressLabel")} />
      </div>
    </header>
  );
}
