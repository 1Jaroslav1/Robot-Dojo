"use client";
import { useEffect } from "react";
import type { User } from "firebase/auth";
import { loadFirebase } from "@/shared/api/firebase/client";
import { setSession, type SessionUser } from "./store";

function toSessionUser(user: User): SessionUser {
  return {
    uid: user.uid,
    email: user.email ?? "",
    emailVerified: user.emailVerified,
    method: user.providerData.some((p) => p.providerId === "password") ? "password" : "google",
  };
}

/**
 * Publish the signed-in user. A just verified address needs a new ID token, because the security rules read
 * the token, not the user record.
 */
export async function publishUser(user: User): Promise<void> {
  if (user.emailVerified) {
    const token = await user.getIdTokenResult();
    if (!token.claims.email_verified) await user.getIdToken(true);
  }
  setSession({ status: "signed-in", user: toSessionUser(user) });
}

/** Mount once (root providers): follows the Firebase sign-in state. */
export function SessionWatcher() {
  useEffect(() => {
    const client = loadFirebase();
    if (!client) {
      setSession({ status: "disabled" });
      return;
    }
    let stop: (() => void) | undefined;
    let cancelled = false;
    client
      .then(({ auth, authSdk }) => {
        if (cancelled) return;
        stop = authSdk.onAuthStateChanged(auth, (user) => {
          if (!user) setSession({ status: "signed-out" });
          // offline: keep the user signed in, the next token refresh catches up
          else void publishUser(user).catch(() => setSession({ status: "signed-in", user: toSessionUser(user) }));
        });
      })
      .catch(() => setSession({ status: "disabled" }));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);
  return null;
}
