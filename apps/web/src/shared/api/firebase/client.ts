/** Lazy Firebase setup: the SDK is downloaded only when a config exists. */
import { EMULATOR, firebaseSettings, type FirebaseSettings } from "./config";

async function start(settings: FirebaseSettings) {
  const [app, authSdk, storeSdk] = await Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore/lite")]);
  const instance = app.initializeApp(settings.options);
  const auth = authSdk.getAuth(instance);
  const db = storeSdk.getFirestore(instance);
  if (settings.emulators) {
    authSdk.connectAuthEmulator(auth, `http://${EMULATOR.host}:${EMULATOR.authPort}`, { disableWarnings: true });
    storeSdk.connectFirestoreEmulator(db, EMULATOR.host, EMULATOR.firestorePort);
  }
  return { auth, db, authSdk, storeSdk };
}

export type Firebase = Awaited<ReturnType<typeof start>>;

let client: Promise<Firebase> | null = null;

/** The one Firebase instance, or null when accounts are switched off. */
export function loadFirebase(): Promise<Firebase> | null {
  if (client) return client;
  const settings = firebaseSettings();
  if (!settings) return null;
  client = start(settings).catch((error: unknown) => {
    client = null; // a failed download can be retried
    throw error;
  });
  return client;
}
