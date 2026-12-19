"use client";
import { LabHost } from "@/widgets/lab-host";
import type { WidgetId } from "@/shared/lab/contract";

/**
 * A lab placed inside lesson prose by the MDX tag `<Lab id="vector-lab" mode="dot" />`. Every attribute other
 * than `id` is passed to the lab as a content param (mode, preset vectors, …). It is a figure that illustrates
 * the text; the topic's own widget, and its `widget:` acceptance criterion, stay in the widget section.
 */
export function InlineLab({ id, ...params }: { id: string } & Record<string, unknown>) {
  return (
    <figure className="not-prose my-6" data-testid="inline-lab">
      <LabHost id={id as WidgetId} params={params} variant="lesson" />
    </figure>
  );
}
