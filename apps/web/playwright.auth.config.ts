import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

/** Sign-in and sync against the Firebase emulators. Run with `pnpm e2e:auth`, which builds and starts them. */
export default defineConfig({ ...base, testDir: "e2e-auth", testMatch: "**/*.spec.ts", fullyParallel: false, workers: 1 });
