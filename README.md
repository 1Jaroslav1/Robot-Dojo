<div align="center">

# 🥋 Robot Dojo

**Learn robotics by experimenting.** A browser-only course with interactive 3D labs,
step-by-step lessons and Python tasks graded right in your browser.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Pyodide](https://img.shields.io/badge/Python-Pyodide-3776ab?logo=python&logoColor=white)](https://pyodide.org)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-f69220?logo=pnpm&logoColor=white)](https://pnpm.io)
[![Tests](https://img.shields.io/badge/tests-Vitest%20%2B%20Playwright-6e9f18)](#-run-it)

</div>

---

## ✨ What you get

- **Lessons that can be followed alone.** Every idea has a definition, a numbered recipe, one simple and one hard worked example, and a sanity check.
- **Labs you can play with.** Drag the joints of a 6-axis arm, change a matrix and watch its determinant, step an ODE with Euler or RK4, see a least-squares fit move, check how shapes broadcast.
- **Tasks graded in the browser.** Four levels per topic (L1–L4) with visible and hidden tests. Python runs through Pyodide, so there is no server to host.
- **Quick checks, module tests, interview bank and a final exam,** with belts and spaced review.
- **Accounts are optional.** Without Firebase, progress stays in the browser. With it, learners sign in with Google or email and progress syncs.
- **Multilingual by design.** Every page is static and available per language; adding one is a documented, mostly mechanical step.

## 🗺️ The first subject: Robot Dynamics

| Module | Topic |
|---|---|
| M0 | Diagnostic and math refresher: vectors, matrices, linear systems, SVD, derivatives, ODEs, mechanics, NumPy |
| M1 | Rotations, frames and forward kinematics |
| M2 | Differential kinematics and inverse kinematics |
| M3 | Dynamics |
| M4 | Control of fixed-base robots |
| M5 | Floating-base and legged robots |
| M6 | Rotorcraft (quadrotor) |
| Final | Final exam |

A second subject, **Robot Learning: VLA and JEPA**, has its outline and quick checks; its lessons and code tasks are still to be written. More subjects (for example Recursive Estimation) are planned; a new subject is a plan file in the same format plus an overlay folder.

## 🧱 How it is built

| Part | Technology |
|---|---|
| Web app | Next.js 16 static export, React, Tailwind 4, Feature-Sliced Design |
| 3D and plots | three.js scenes through a shared lab kit (`LabShell`, `Scene3D`, `Plot`, `Heatmap`) |
| Robotics maths | pure TypeScript in `packages/rd-core` (kinematics, dynamics, control, contact, legged, quadrotor) |
| Grader | Pyodide in a Web Worker, the same runner as the offline `tasks:check` |
| Content | MDX lessons plus JSON generated from the plan by `tools/plan-to-content` |
| Quality | Vitest, Playwright, zod-validated content, reference-solution checks for every task |

Details: [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md), [CHANGELOG.md](CHANGELOG.md).

## 🚀 Run it

Needs Node 22+, pnpm 10+, Python 3.11+ with numpy (only for `tasks:check`).

```bash
pnpm install
pnpm dev               # http://localhost:3000
pnpm build             # static site in apps/web/out (deploy to any static host)
pnpm --filter @robot-dojo/web start   # serve the built site
pnpm check             # content:validate, tasks:check, typecheck, unit tests, build, e2e
```

Individual checks: `pnpm content:validate`, `pnpm tasks:check`, `pnpm typecheck`,
`pnpm test` (rd-core + grader + web), `pnpm e2e` (Playwright, after `pnpm build`;
first run: `pnpm --filter @robot-dojo/web exec playwright install chromium`).

## Accounts and saved progress (optional)

Learners can sign in with Google or email + password; their progress is then kept in Firestore. Without a
Firebase config the site has no accounts and keeps progress in the browser only.

1. In the [Firebase console](https://console.firebase.google.com) create a project (Spark plan) and add a web app.
2. Authentication: enable **Google** and **Email/Password** (leave "Email link" off), set the minimum password
   length to 8, and add your site's domain to the authorized domains.
3. Create a Firestore database in an EU region (it cannot be changed later) and publish [`firestore.rules`](firestore.rules).
4. Copy `apps/web/.env.example` to `apps/web/.env.local`, fill it in and rebuild. A host needs the same variables.

Tests run on local emulators and need Java 21+: `pnpm test:rules` (security rules) and `pnpm e2e:auth`
(builds for the emulators and runs the sign-in flows; run `pnpm build` again before deploying).

## Layout

| Path | What |
|---|---|
| `content/` | Course data. `*.json` is **generated**; `lesson.mdx`, `tasks/*`, `project/*`, `test/*`, `final-exam/*` are **authored**. |
| `tools/plan-to-content/` | Converter: plan markdown + overlays → `content/**/*.json` + `_conversion-report.md`. See its README. |
| `tools/task-check/` | Checks every reference solution passes its tests and every starter fails them. |
| `packages/rd-content/` | zod schema (the content contract), loader, cross-reference validator. |
| `packages/rd-core/` | Pure TS robotics math: `src/kin` (rotations, transforms, FK, Jacobians, IK) and `src/dyn` (RNEA/CRBA/ABA, integrators, controllers, QP, contact, legged, quadrotor). |
| `packages/rd-grader/` | Pyodide Web Worker grader; `python/runner.py` is the grading contract shared with `tasks:check`. |
| `apps/web/` | Next.js static site, Feature-Sliced Design in `src/` (`views` = pages layer). Labs in `src/widgets/labs`, lab kit in `src/shared/lab`. |

See [ARCHITECTURE.md](ARCHITECTURE.md) and [DECISIONS.md](DECISIONS.md) (conventions and choices).

## Change the course content

The plan is the source of truth for structure; fixes go into the plan or an overlay, never into generated JSON.

```bash
cd tools/plan-to-content
node ../../packages/rd-content/node_modules/tsx/dist/cli.mjs convert.ts          # regenerate + validate
node ../../packages/rd-content/node_modules/tsx/dist/cli.mjs convert.ts --check  # fail if out of date
```

### Add a topic
1. Add a `### Tn.m Title` section to the plan (Objectives, Acceptance criteria, Widget, Tasks L1–L4, Quick check) and re-run the converter.
2. In `tools/plan-to-content/overlays/robot-dynamics/<module>.overlay.json` add quick-check questions, task titles/hints, widget id + params and `verified_by` for each acceptance criterion (shapes in the converter README).
3. Author `content/robot-dynamics/<module>/<file_slug>/lesson.mdx` (`## Why it matters`, `## Concept`, `## Worked example`) and `tasks/Lk.mdx`, `Lk_starter.py`, `Lk_tests_visible.py`, `Lk_tests_hidden.py`, `Lk_solution.py`. Tests are `test_*` functions (see `packages/rd-grader/python/runner.py`).
4. Re-run the converter (it detects the files and marks them ready), then `pnpm tasks:check` and `pnpm build`.

A new subject (e.g. Recursive Estimation) is a new plan file in the same format plus its overlay folder; see the converter README.

### Add a widget / lab
1. Create `apps/web/src/widgets/labs/<id>/index.tsx` (default export `ComponentType<LabProps>`, `"use client"`) and `meta.ts` (`title`, `description`, `modes`). Build it with the lab kit (`@/shared/lab`: `LabShell`, `useLabState`, `useFixedStepLoop`, `Slider`, `Plot`, `MatrixView`, `Scene3D`, …; see `src/shared/lab/README.md`) and math from `@robot-dojo/rd-core`.
2. Add the id to `WidgetId` in `apps/web/src/shared/lab/contract.ts` and `packages/rd-content/src/schema.ts`, and register it in `apps/web/src/widgets/labs/index.ts`.
3. Publish numeric outputs with `onOutput` so slider-target questions and `widget:` acceptance criteria work.

## Languages (English / Polish)

Every page exists as `/en/…` and `/pl/…` (static, see DECISIONS E21–E27). `/` and old unprefixed URLs redirect in the
browser: saved choice (the EN/PL switch in the header) → browser languages (`pl-*` → Polish) → English.

### Add or change a UI string
1. Add the key to the English namespace file `apps/web/src/shared/i18n/messages/en/<ns>.ts` (nested objects; `{var}`
   placeholders; plurals as `{ one, other }` with a `count` variable).
2. Add the same key to `messages/pl/<ns>.ts` (Polish plurals: `{ one, few, many, other }` — 1 pytanie, 2 pytania, 5 pytań).
   `pnpm test` fails if a Polish key is missing.
3. Use it: `const t = getT(locale, "<ns>")` in server components (views get `locale` as a prop),
   `const t = useT("<ns>")` in client components; `t("key", { count: 3 })`. Links: `routesFor(locale)` / `useRoutes()`.
   Numbers, percents, durations: `shared/lib/format.ts` with the locale.
A new namespace = both files + a line in `src/shared/i18n/registry.ts`.

### Translate course content
- Strings in the generated JSON: `content/i18n/<locale>/*.json`, `{ "locale": "pl", "entries": { "<content id>": { …only translatable fields… } } }`
  (rules in `packages/rd-content/src/i18n.ts`). Missing entries fall back to English; a wrong key or shape **fails the build**
  (set `RD_I18N_LENIENT=1` locally to see the build anyway). `pnpm --filter @robot-dojo/content validate --missing` lists what is left.
- Prose: put `lesson.pl.mdx`, `tasks/L1.pl.mdx`, `project/statement.pl.mdx`, `test/a.pl.mdx`, `final-exam/t1.pl.mdx`
  next to the English file. Lessons keep the three `##` sections (`Dlaczego to ważne`, `Koncepcja`, `Przykład obliczeniowy`).
  Until a file exists the page shows the English text with a "not yet translated" note. Python files are not translated.
- Glossary: `content/site/glossary.json` (terms in en/pl/uk, symbol, definitions in en/pl, topic ids) feeds `/<locale>/glossary`
  and the "Terms in this lesson" list.

### Add a language
1. Add it to `LOCALES` / `LOCALE_NAMES` in `apps/web/src/shared/i18n/config.ts` and to `LOCALES` in `packages/rd-content/src/i18n.ts`.
2. Create `messages/<locale>/*.ts` for every namespace (typed `Translation<typeof en>`) and register them in `registry.ts`.
3. Add its lesson headings to `SECTION_HEADINGS` in `apps/web/src/shared/content/server/mdx.tsx`.
4. Add `content/i18n/<locale>/` and `*.<locale>.mdx` files; every route is generated for the new locale automatically.
