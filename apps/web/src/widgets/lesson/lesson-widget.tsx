"use client";
import { useCallback, useRef } from "react";
import { LabHost } from "@/widgets/lab-host";
import { useProgress } from "@/entities/progress";
import type { WidgetId } from "@/shared/lab/contract";

/**
 * Lesson widget: renders the topic's lab (variant "lesson"). The widget: acceptance criterion
 * counts as met once the learner changes the lab (an input event, or any published output changing).
 */
export function LessonWidget({ topicId, id, params }: { topicId: string; id: WidgetId; params: Record<string, unknown> }) {
  const markWidget = useProgress((s) => s.markWidget);
  const first = useRef<Record<string, number>>({});
  const onOutput = useCallback(
    (name: string, value: number) => {
      if (!(name in first.current)) first.current[name] = value;
      else if (first.current[name] !== value) markWidget(topicId);
    },
    [markWidget, topicId],
  );
  return (
    <div onInputCapture={() => markWidget(topicId)} onChangeCapture={() => markWidget(topicId)} data-testid="lesson-widget">
      <LabHost id={id} params={params} variant="lesson" onOutput={onOutput} />
    </div>
  );
}
