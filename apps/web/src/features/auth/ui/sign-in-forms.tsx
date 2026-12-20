"use client";
import { useState, type FormEvent } from "react";
import { useLocale, useT } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { createAccount, MIN_PASSWORD_LENGTH, sendPasswordReset, signInWithEmail, signInWithGoogle } from "../model/actions";
import { authErrorKey } from "../model/errors";
import { Field, GoogleIcon, Message, linkClass, useTask } from "./parts";

type Mode = "signin" | "create" | "reset";

export function SignInForms() {
  const t = useT("auth");
  const locale = useLocale();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const { busy, errorKey, run, clear } = useTask(authErrorKey);

  function go(next: Mode) {
    clear();
    setResetSent(false);
    setMode(next);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (mode === "signin") await signInWithEmail(email, password);
      else if (mode === "create") await createAccount(email, password, locale);
      else {
        await sendPasswordReset(email, locale);
        setResetSent(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{mode === "reset" ? t("resetIntro") : t("intro")}</p>
      {mode !== "reset" && (
        <>
          <Button variant="secondary" disabled={busy} onClick={() => void run(() => signInWithGoogle(locale))} data-testid="google-sign-in">
            <GoogleIcon />
            {t("google")}
          </Button>
          <p className="text-center text-xs text-muted-foreground">{t("or")}</p>
        </>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Field label={t("email")} type="email" autoComplete="email" value={email} onChange={setEmail} />
        {mode !== "reset" && (
          <Field
            label={t("password")}
            type="password"
            autoComplete={mode === "create" ? "new-password" : "current-password"}
            minLength={mode === "create" ? MIN_PASSWORD_LENGTH : undefined}
            hint={mode === "create" ? t("passwordHint", { count: MIN_PASSWORD_LENGTH }) : undefined}
            value={password}
            onChange={setPassword}
          />
        )}
        <Message error={errorKey ? t(`errors.${errorKey}`) : null} info={resetSent ? t("resetSent") : null} />
        <Button type="submit" disabled={busy} data-testid="submit-email">
          {mode === "signin" ? t("signIn") : mode === "create" ? t("create") : t("sendReset")}
        </Button>
      </form>
      <div className="flex flex-wrap justify-between gap-2">
        {mode === "signin" ? (
          <>
            <button type="button" className={linkClass} onClick={() => go("create")} data-testid="to-create">
              {t("toCreate")}
            </button>
            <button type="button" className={linkClass} onClick={() => go("reset")}>
              {t("forgot")}
            </button>
          </>
        ) : (
          <button type="button" className={linkClass} onClick={() => go("signin")}>
            {t("toSignIn")}
          </button>
        )}
      </div>
    </div>
  );
}
