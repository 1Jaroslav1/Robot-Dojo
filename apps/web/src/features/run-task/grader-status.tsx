"use client";
import type { GraderStatus } from "@robot-dojo/rd-grader";
import { useT } from "@/shared/i18n";

/** Loading / error line for the Python runtime. */
export function GraderStatusLine({ status, error }: { status: GraderStatus; error?: string }) {
  const t = useT("task");
  if (status === "loading")
    return (
      <p role="status" className="text-sm text-muted-foreground" data-testid="grader-loading">
        <span className="mr-2 inline-block h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent align-middle" aria-hidden />
        {t("grader.loading")}
      </p>
    );
  if (status === "running")
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {t("grader.running")}
      </p>
    );
  if (status === "error")
    return (
      <p role="alert" className="text-sm text-danger">
        {t("grader.error", { error: error ?? "" })}
      </p>
    );
  return null;
}
