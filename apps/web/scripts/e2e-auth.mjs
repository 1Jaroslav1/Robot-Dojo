// Build the site for the Firebase emulators, then run the account tests inside `emulators:exec`.
import { spawnSync } from "node:child_process";

const run = (command, env) => spawnSync(command, { stdio: "inherit", shell: true, env: { ...process.env, ...env } }).status ?? 1;

let status = run("pnpm build", { NEXT_PUBLIC_FIREBASE_EMULATORS: "1" });
if (status === 0) status = run('firebase emulators:exec --project demo-robot-dojo "playwright test -c playwright.auth.config.ts"');
console.log("\nout/ now holds the emulator build. Run `pnpm build` again before deploying.");
process.exit(status);
