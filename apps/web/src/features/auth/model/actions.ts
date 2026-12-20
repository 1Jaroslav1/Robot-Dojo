/** Sign-in, sign-out and account deletion. Each call rejects with the Firebase error. */
import { loadFirebase, type Firebase } from "@/shared/api/firebase/client";
import type { Locale } from "@/shared/i18n/config";
import { publishUser } from "@/entities/session";
import { deleteRemoteProgress, flushProgress, forgetLocalProgress, useProgress, withSyncPaused } from "@/entities/progress";

export const MIN_PASSWORD_LENGTH = 8;

async function firebase(locale?: Locale): Promise<Firebase> {
  const client = loadFirebase();
  if (!client) throw new Error("accounts are switched off");
  const ready = await client;
  if (locale) ready.auth.languageCode = locale; // language of popups and account emails
  return ready;
}

function currentUser({ auth }: Firebase) {
  if (!auth.currentUser) throw new Error("not signed in");
  return auth.currentUser;
}

export async function signInWithGoogle(locale: Locale): Promise<void> {
  const { auth, authSdk } = await firebase(locale);
  await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { auth, authSdk } = await firebase();
  await authSdk.signInWithEmailAndPassword(auth, email, password);
}

export async function createAccount(email: string, password: string, locale: Locale): Promise<void> {
  const { auth, authSdk } = await firebase(locale);
  const { user } = await authSdk.createUserWithEmailAndPassword(auth, email, password);
  await authSdk.sendEmailVerification(user);
}

export async function sendPasswordReset(email: string, locale: Locale): Promise<void> {
  const { auth, authSdk } = await firebase(locale);
  await authSdk.sendPasswordResetEmail(auth, email);
}

export async function resendVerification(locale: Locale): Promise<void> {
  const ready = await firebase(locale);
  await ready.authSdk.sendEmailVerification(currentUser(ready));
}

/** Ask the server whether the address is verified by now. */
export async function checkVerification(): Promise<boolean> {
  const user = currentUser(await firebase());
  await user.reload();
  await publishUser(user);
  return user.emailVerified;
}

/**
 * Save, sign out and clear this browser. When the save fails nothing happens and the result is false;
 * `keepLocal` signs out anyway and leaves the progress where it is. An unverified account was never
 * synced, so its progress always stays.
 */
export async function signOut(keepLocal = false): Promise<boolean> {
  const ready = await firebase();
  const user = currentUser(ready);
  return withSyncPaused(async () => {
    const saved = !keepLocal && user.emailVerified && (await flushProgress(user.uid));
    if (user.emailVerified && !saved && !keepLocal) return false;
    await ready.authSdk.signOut(ready.auth);
    if (saved && useProgress.getState().ownerUid === user.uid) forgetLocalProgress();
    return true;
  });
}

/** Sign in again (Firebase requires a recent sign-in), then delete the saved progress and the account. */
export async function deleteAccount(password: string | null): Promise<void> {
  const ready = await firebase();
  const { authSdk } = ready;
  const user = currentUser(ready);
  if (password === null) await authSdk.reauthenticateWithPopup(user, new authSdk.GoogleAuthProvider());
  else await authSdk.reauthenticateWithCredential(user, authSdk.EmailAuthProvider.credential(user.email ?? "", password));
  await withSyncPaused(async () => {
    if (user.emailVerified) {
      await user.getIdToken(true);
      await deleteRemoteProgress(user.uid);
    }
    await authSdk.deleteUser(user);
    if (useProgress.getState().ownerUid === user.uid) forgetLocalProgress();
  });
}
