"use client";
import { useCourse, findModule, findSubject, findTopic } from "@/entities/course";
import { useProgress, useHydrated, moduleProgress, moduleSteps, subjectProgress, subjectSteps, topicDone, topicMastered, moduleDone, currentBelt, useProgressData } from "@/entities/progress";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { Badge } from "@/shared/ui/badge";
import { formatPercent } from "@/shared/lib/format";
import { useLocale, useT } from "@/shared/i18n";

export function TopicStatus({ topicId }: { topicId: string }) {
  const idx = useCourse();
  const h = useHydrated();
  const p = useProgressData();
  const tr = useT("progress");
  const t = findTopic(idx, topicId);
  if (!h || !t) return null;
  if (topicMastered(p, t, idx.passRules)) return <Badge tone="success">{tr("status.mastered")}</Badge>;
  if (topicDone(p, t, idx.passRules)) return <Badge tone="success">{tr("status.done")}</Badge>;
  const started = t.questionIds.some((q) => p.quiz[q]) || Object.values(t.tasks).some((k) => p.tasks[k.id]);
  return started ? <Badge tone="warning">{tr("status.inProgress")}</Badge> : null;
}

export function ModuleProgress({ moduleId }: { moduleId: string }) {
  const idx = useCourse();
  const h = useHydrated();
  const p = useProgressData();
  const t = useT("progress");
  const tc = useT("common");
  const locale = useLocale();
  const m = findModule(idx, moduleId);
  if (!m) return null;
  const mp = h ? moduleProgress(p, m, idx.passRules) : { done: 0, total: m.topics.length };
  const steps = h ? moduleSteps(p, m, idx.passRules) : { done: 0, total: 0 };
  const summary = tc("progressSummary", { percent: formatPercent(steps.total ? steps.done / steps.total : 0, locale), done: mp.done, total: mp.total });
  return (
    <div className="flex items-center gap-2">
      <ProgressBar className="flex-1" value={steps.done} max={steps.total} text={summary} label={t("moduleProgress", { number: m.number })} />
      {h && moduleDone(p, m, idx.passRules) && <Badge tone="success">{t("status.moduleDone")}</Badge>}
    </div>
  );
}

export function SubjectProgress({ subjectId }: { subjectId: string }) {
  const idx = useCourse();
  const h = useHydrated();
  const p = useProgressData();
  const t = useT("progress");
  const tc = useT("common");
  const locale = useLocale();
  const s = findSubject(idx, subjectId);
  if (!s) return null;
  const sp = h ? subjectProgress(p, s, idx.passRules) : { done: 0, total: s.modules.reduce((a, m) => a + m.topics.length, 0) };
  const steps = h ? subjectSteps(p, s, idx.passRules) : { done: 0, total: 0 };
  const summary = tc("progressSummary", { percent: formatPercent(steps.total ? steps.done / steps.total : 0, locale), done: sp.done, total: sp.total });
  const belt = h ? currentBelt(p, s, idx.belts, idx.passRules) : null;
  return (
    <div className="space-y-1">
      <ProgressBar value={steps.done} max={steps.total} text={summary} label={t("subjectProgress", { subject: s.title })} />
      {belt && <p className="text-xs text-muted-foreground">{t("currentBelt", { belt: t(`belts.${belt.id}`) })}</p>}
    </div>
  );
}

export function AssessmentStatus({ id }: { id: string }) {
  const h = useHydrated();
  const rec = useProgress((s) => s.assessments[id]);
  const t = useT("progress");
  const locale = useLocale();
  if (!h || !rec) return null;
  return <Badge tone={rec.passed ? "success" : "danger"}>{t("best", { percent: formatPercent(rec.best, locale) })}</Badge>;
}

export function ProjectStatus({ id }: { id: string }) {
  const h = useHydrated();
  const rec = useProgress((s) => s.projects[id]);
  const t = useT("progress");
  if (!h || !rec) return null;
  return <Badge tone={rec.passed ? "success" : "warning"}>{rec.passed ? t("status.passed") : t("status.attempted")}</Badge>;
}
