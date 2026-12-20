# Robot Dojo

An interactive web course for learning robotics by experimenting, built from
[`01-Robotics-Curriculum-and-Robot-Dynamics-Plan.md`](../01-Robotics-Curriculum-and-Robot-Dynamics-Plan.md)
following [`02-Coding-Agent-Prompt.md`](../02-Coding-Agent-Prompt.md). The first subject is
**Robot Dynamics** (modules M0–M6 + final exam). It runs fully in the browser: static
export, Python tasks graded in Pyodide, progress in localStorage.

## Run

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
