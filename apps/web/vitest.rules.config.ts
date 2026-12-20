import { defineConfig } from "vitest/config";

/** Security rules tests; they need the Firestore emulator (`pnpm test:rules`). */
export default defineConfig({
  test: { include: ["e2e-auth/**/*.test.ts"], environment: "node", testTimeout: 30_000 },
});
