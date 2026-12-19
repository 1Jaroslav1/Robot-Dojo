"use client";
import { useT } from "@/shared/i18n";
import type { LabProps } from "@/shared/lab/contract";

export function makeStub(title: string) {
  return function StubLab({ params, variant }: LabProps) {
    const t = useT("labkit");
    return (
      <div className="rounded-lg border border-dashed p-6 text-sm opacity-70">
        {t("stub", { title, variant })} <code>{JSON.stringify(params)}</code>
      </div>
    );
  };
}
