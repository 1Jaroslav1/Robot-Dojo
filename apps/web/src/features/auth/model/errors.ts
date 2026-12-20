/** Firebase Auth error code -> message key in namespace "auth" (`errors.<key>`); null = say nothing. */
export type AuthErrorKey =
  | "invalidCredential"
  | "emailInUse"
  | "weakPassword"
  | "invalidEmail"
  | "tooMany"
  | "popupBlocked"
  | "otherMethod"
  | "network"
  | "unknown";

const keys: Record<string, AuthErrorKey | null> = {
  "auth/invalid-credential": "invalidCredential",
  "auth/wrong-password": "invalidCredential",
  "auth/user-not-found": "invalidCredential",
  "auth/user-mismatch": "invalidCredential",
  "auth/email-already-in-use": "emailInUse",
  "auth/weak-password": "weakPassword",
  "auth/password-does-not-meet-requirements": "weakPassword",
  "auth/invalid-email": "invalidEmail",
  "auth/too-many-requests": "tooMany",
  "auth/popup-blocked": "popupBlocked",
  "auth/account-exists-with-different-credential": "otherMethod",
  "auth/network-request-failed": "network",
  "auth/popup-closed-by-user": null,
  "auth/cancelled-popup-request": null,
  "auth/user-cancelled": null,
};

export function authErrorKey(error: unknown): AuthErrorKey | null {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  return Object.hasOwn(keys, code) ? keys[code] : "unknown";
}
