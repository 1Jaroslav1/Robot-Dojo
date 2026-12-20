"use client";
import { useState, type FormEvent } from "react";
import { useLocale, useT } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { useSyncStatus } from "@/entities/progress";
import type { SessionUser } from "@/entities/session";
import { checkVerification, deleteAccount, resendVerification, signOut } from "../model/actions";
import { authErrorKey } from "../model/errors";
import { Field, Message, linkClass, useTask } from "./parts";

export function AccountPanel({ user }: { user: SessionUser }) {
  const t = useT("auth");
  const locale = useLocale();
  const status = useSyncStatus((s) => s.status);
  const { busy, errorKey, run, clear } = useTask(authErrorKey);
  const [info, setInfo] = useState<"sent" | "notYet" | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");
  const error = errorKey ? t(`errors.${errorKey}`) : null;

  function handleDelete(event: FormEvent) {
    event.preventDefault();
    void run(() => deleteAccount(user.method === "password" ? password : null));
  }

  if (deleting)
    return (
      <form onSubmit={handleDelete} className="flex flex-col gap-3">
        <p className="text-sm">{t("delete.confirm")}</p>
        {user.method === "password" && <Field label={t("password")} type="password" autoComplete="current-password" value={password} onChange={setPassword} />}
        <Message error={error} info={null} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="danger" disabled={busy} data-testid="confirm-delete-account">
            {t("delete.confirmButton")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              clear();
              setDeleting(false);
            }}
          >
            {t("cancel")}
          </Button>
        </div>
      </form>
    );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm break-all">{t("signedInAs", { email: user.email })}</p>
      {user.emailVerified ? (
        <p className="text-sm text-muted-foreground" aria-live="polite" data-testid="sync-status" data-status={status}>
          {t(`sync.${status}`)}
        </p>
      ) : (
        <div className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm" data-testid="verify-notice">
          <p>{t("verify.intro")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" disabled={busy} onClick={() => void run(async () => setInfo((await checkVerification()) ? null : "notYet"))} data-testid="verified">
              {t("verify.done")}
            </Button>
            <button
              type="button"
              className={linkClass}
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await resendVerification(locale);
                  setInfo("sent");
                })
              }
            >
              {t("verify.resend")}
            </button>
          </div>
        </div>
      )}
      <Message error={error} info={unsaved ? t("unsaved") : info ? t(`verify.${info}`) : null} />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" disabled={busy} onClick={() => void run(async () => setUnsaved(!(await signOut())))} data-testid="sign-out">
          {t("signOut")}
        </Button>
        {unsaved && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await signOut(true);
              })
            }
          >
            {t("signOutAnyway")}
          </Button>
        )}
        <button type="button" className={linkClass} onClick={() => setDeleting(true)} data-testid="delete-account">
          {t("delete.button")}
        </button>
      </div>
    </div>
  );
}
