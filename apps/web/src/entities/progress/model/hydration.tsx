"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useProgress } from "./store";

/** True once the persisted progress has been read from localStorage (client only). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useProgress.persist.onFinishHydration(cb),
    () => useProgress.persist.hasHydrated(),
    () => false,
  );
}

/** Mount once (root providers): reads localStorage after hydration so SSR HTML matches. */
export function ProgressHydrator() {
  useEffect(() => {
    void useProgress.persist.rehydrate();
  }, []);
  return null;
}
