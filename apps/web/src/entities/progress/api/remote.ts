/**
 * The cloud copy: one document progress/{uid} = { data: JSON string, version, updatedAt }.
 * Every save is a transaction (read, merge, write), so two devices cannot overwrite each other.
 */
import { loadFirebase, type Firebase } from "@/shared/api/firebase/client";
import { mergeProgress, parseProgress, reconcile } from "../model/merge";
import { pickData, useProgress } from "../model/store";
import { setSyncStatus } from "../model/sync-status";
import { emptyProgress, PROGRESS_VERSION } from "../model/types";

/** Firestore allows 1 MiB per document; the security rules enforce the same limit as here. */
const MAX_BYTES = 900_000;

const ref = ({ db, storeSdk }: Firebase, uid: string) => storeSdk.doc(db, "progress", uid);

let queue: Promise<unknown> = Promise.resolve();
let paused = 0;
let applying = false;

/** True while the store change being notified is the merge result coming back from the cloud. */
export const isApplyingRemote = () => applying;

/** Saves run one after another. */
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}

/** Hold back automatic saves while signing out or deleting the account. */
export async function withSyncPaused<T>(job: () => Promise<T>): Promise<T> {
  paused += 1;
  try {
    await queue;
    return await job();
  } finally {
    paused -= 1;
  }
}

async function save(uid: string): Promise<boolean> {
  const client = loadFirebase();
  if (!client) return false;
  setSyncStatus("saving");
  try {
    const firebase = await client;
    const local = pickData(useProgress.getState());
    const written = await firebase.storeSdk.runTransaction(firebase.db, async (tx) => {
      const snap = await tx.get(ref(firebase, uid));
      const stored: unknown = snap.data();
      const doc = stored as { data?: unknown; version?: unknown } | undefined;
      // a newer version of the site wrote this record: never overwrite it with an older shape
      if (typeof doc?.version === "number" && doc.version > PROGRESS_VERSION) throw new Error("newer progress version");
      const remote = typeof doc?.data === "string" ? parseProgress(doc.data) : null;
      const merged = reconcile(local, remote, uid);
      const data = JSON.stringify(merged);
      if (new TextEncoder().encode(data).length > MAX_BYTES) return null;
      if (doc?.data !== data) tx.set(ref(firebase, uid), { data, version: PROGRESS_VERSION, updatedAt: firebase.storeSdk.serverTimestamp() });
      return merged;
    });
    if (!written) {
      setSyncStatus("too-large");
      return false;
    }
    // keep what the learner did while the transaction ran
    const now = pickData(useProgress.getState());
    applying = true;
    try {
      useProgress.setState(!now.ownerUid || now.ownerUid === uid ? { ...mergeProgress(now, written), ownerUid: uid } : written);
    } finally {
      applying = false;
    }
    setSyncStatus("saved");
    return true;
  } catch (error) {
    console.warn("Progress was not saved to the account", error);
    setSyncStatus("error");
    return false;
  }
}

/** Merge this browser with the account and write the result. False when the cloud copy was not updated. */
export function syncProgress(uid: string): Promise<boolean> {
  return enqueue(async () => (paused ? false : save(uid)));
}

/** Last save before signing out, allowed while automatic saves are paused. */
export function flushProgress(uid: string): Promise<boolean> {
  return enqueue(() => save(uid));
}

export async function deleteRemoteProgress(uid: string): Promise<void> {
  const client = loadFirebase();
  if (!client) return;
  const firebase = await client;
  await firebase.storeSdk.deleteDoc(ref(firebase, uid));
}

/** Remove the progress of an account from this browser. */
export function forgetLocalProgress(): void {
  useProgress.setState(emptyProgress());
  setSyncStatus("idle");
}
