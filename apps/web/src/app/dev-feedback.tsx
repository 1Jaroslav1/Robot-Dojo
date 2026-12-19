"use client";
import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

// Loaded as its own chunk, and only once a localhost page renders it: the live site never downloads it.
const Agentation = dynamic(() => import("agentation").then((m) => m.Agentation), { ssr: false });

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function isLocalHost(hostname: string): boolean {
  return LOCAL_HOSTS.has(hostname) || hostname.endsWith(".localhost");
}

const noSubscribe = () => () => undefined;

/**
 * Agentation feedback toolbar (click an element, leave a note, copy it for a coding agent).
 * Shown only on localhost, in `pnpm dev` and on a locally served static build.
 */
export function DevFeedback() {
  const local = useSyncExternalStore(
    noSubscribe,
    () => isLocalHost(window.location.hostname),
    () => false,
  );
  return local ? <Agentation appName="Robot Dojo" /> : null;
}
