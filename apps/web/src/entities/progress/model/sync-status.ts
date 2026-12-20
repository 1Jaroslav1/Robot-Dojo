"use client";
import { create } from "zustand";

/** State of the cloud copy, shown to the learner. Not persisted. */
export type SyncStatus = "idle" | "saving" | "saved" | "error" | "too-large";

export const useSyncStatus = create<{ status: SyncStatus }>()(() => ({ status: "idle" }));

export const setSyncStatus = (status: SyncStatus) => useSyncStatus.setState({ status });
