"use client";
import Link from "next/link";
import { useState } from "react";
import { useT } from "@/shared/i18n";
import { useRoutes } from "@/shared/config/use-routes";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { useSyncStatus } from "@/entities/progress";
import { useSession } from "@/entities/session";
import { AccountPanel } from "./account-panel";
import { SignInForms } from "./sign-in-forms";

/** Header button and account dialog. Renders nothing while accounts are off or still loading. */
export function AuthMenu() {
  const t = useT("auth");
  const routes = useRoutes();
  const session = useSession((s) => s.session);
  const status = useSyncStatus((s) => s.status);
  const [open, setOpen] = useState(false);

  if (session.status === "loading" || session.status === "disabled") return null;
  const user = session.status === "signed-in" ? session.user : null;
  const unsaved = user !== null && (!user.emailVerified || status === "error" || status === "too-large");

  return (
    <>
      <Button variant="secondary" size="sm" className="shrink-0 whitespace-nowrap" onClick={() => setOpen(true)} data-testid="account-button">
        {user ? t("account") : t("signIn")}
        {user && <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", unsaved ? "bg-warning" : "bg-success")} />}
        {unsaved && <span className="sr-only">{t("notSaved")}</span>}
      </Button>
      {open && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onClose={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          aria-labelledby="auth-title"
          className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-border bg-background text-foreground backdrop:bg-overlay"
          data-testid="account-dialog"
        >
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 id="auth-title" className="text-lg font-semibold">
                {user ? t("account") : t("title")}
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                {t("close")}
              </Button>
            </div>
            {user ? <AccountPanel key={user.uid} user={user} /> : <SignInForms />}
            <Link href={routes.privacy()} className="text-xs text-muted-foreground underline" onClick={() => setOpen(false)}>
              {t("privacy")}
            </Link>
          </div>
        </dialog>
      )}
    </>
  );
}
