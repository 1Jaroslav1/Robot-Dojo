"use client";
import { useEffect, useRef } from "react";
import { isApplyingRemote, syncProgress, useHydrated, useProgress, useSyncStatus } from "@/entities/progress";
import { useSession } from "@/entities/session";
import { saveDelay } from "./schedule";

/** Mount once (root providers): keeps the account copy of the progress up to date. */
export function ProgressSync() {
  const session = useSession((s) => s.session);
  const hydrated = useHydrated();
  const uid = session.status === "signed-in" && session.user.emailVerified ? session.user.uid : null;
  const wasSignedIn = useRef(false);

  useEffect(() => {
    if (!uid || !hydrated) return;
    const owner = uid;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let firstChange: number | null = null;

    function save() {
      clearTimeout(timer);
      firstChange = null;
      void syncProgress(owner);
    }

    save();
    const unsubscribe = useProgress.subscribe(() => {
      if (isApplyingRemote()) return;
      const now = Date.now();
      firstChange ??= now;
      clearTimeout(timer);
      timer = setTimeout(save, saveDelay(firstChange, now));
    });
    // leaving or reopening the tab: save what is waiting, or try a failed save again
    const handleVisibility = () => {
      if (firstChange !== null || useSyncStatus.getState().status === "error") save();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", save);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", save);
    };
  }, [uid, hydrated]);

  // Signing out in one tab clears the browser copy; the other tabs read it again instead of writing theirs back.
  useEffect(() => {
    if (session.status === "signed-in") wasSignedIn.current = true;
    if (session.status !== "signed-out" || !wasSignedIn.current) return;
    wasSignedIn.current = false;
    useSyncStatus.setState({ status: "idle" });
    const timer = setTimeout(() => void useProgress.persist.rehydrate(), 500);
    return () => clearTimeout(timer);
  }, [session.status]);

  return null;
}
