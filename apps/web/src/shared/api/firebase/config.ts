/**
 * Firebase web config. The values are public by design (security rules protect the data) and are inlined at
 * build time, so every variable is read by its literal name.
 */
const env = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const emulatorsRequested = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1";

/** Matches firebase.json. A "demo-" project never touches real Google services. */
export const EMULATOR = { projectId: "demo-robot-dojo", host: "127.0.0.1", authPort: 9099, firestorePort: 8080 } as const;

export interface FirebaseSettings {
  options: { apiKey: string; authDomain: string; projectId: string; appId: string };
  emulators: boolean;
}

/**
 * Settings for this page, or null when accounts are switched off. Emulators are used only on a local host,
 * so a build made for testing can never point a deployed site at them. Call in the browser only.
 */
export function firebaseSettings(): FirebaseSettings | null {
  if (emulatorsRequested && ["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    return {
      options: { apiKey: "demo-key", authDomain: `${EMULATOR.projectId}.firebaseapp.com`, projectId: EMULATOR.projectId, appId: "demo-app" },
      emulators: true,
    };
  }
  const { apiKey, authDomain, projectId, appId } = env;
  return apiKey && authDomain && projectId && appId ? { options: { apiKey, authDomain, projectId, appId }, emulators: false } : null;
}
