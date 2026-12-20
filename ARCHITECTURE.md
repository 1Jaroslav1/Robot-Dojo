# Robot Dojo — architecture

Static, browser-only course site. Content is data; physics lives in a pure, tested core; the UI is a Next.js static export organised by Feature-Sliced Design (FSD).

## Repository

```
robot-dojo/
  content/                    Course data (JSON), generated from the plan + hand-authored assets
    curriculum.json           Part A: 14 subjects, priorities, pass rules
    site/labs.json            C.4 labs; site/gamification.json  C.5 belts, review days
    robot-dynamics/
      subject.json  final-exam.json
      m1-kinematics/
        module.json                         topics order, project, module test
        t1-1-rotation-representations.json  objectives, ACs, widget, quick check, tasks L1–L4
        t1-1-rotation-representations/      authored assets (by convention, not generated)
          lesson.mdx                        Why it matters / Concept / Worked example (KaTeX)
          tasks/L1.mdx L1_starter.py L1_tests_visible.py L1_tests_hidden.py L1_solution.py
  tools/plan-to-content/      Converter: plan .md + overlay -> content/*.json (re-runnable)
  packages/
    rd-content/               zod schema (the contract), loader, cross-ref validator
    rd-core/                  Pure TS math: rotations, transforms, FK, Jacobians, IK, RNEA/CRBA/ABA,
                              integrators, controllers, QP, soft contact, quadrotor. Vitest + JSON fixtures.
    rd-grader/                Pyodide Web Worker: run learner code + tests, 10 s timeout, per-test results
  apps/web/                   Next.js App Router, `output: "export"`
    app/                      Routes only (thin): import a view from src/views
    src/                      FSD layers
      app/                    providers (theme, store hydration), global styles
      views/                  FSD "pages" layer (renamed: Next reserves src/pages)
      widgets/                lesson-page sections, lab shells, search palette, belt panel
      features/               answer-quick-check, run-task, submit-task, take-test, share-url, export-csv, review-queue
      entities/               subject, module, topic, question, task, progress, lab (models + small UI)
      shared/                 ui (shadcn), lib (katex, plots via uPlot, three via r3f), config, content access
  e2e/                        Playwright
```

## Data flow

1. **Build time:** `rd-content` loads `content/`, validates schema + cross-refs (fails the build on any problem), and exposes typed objects. Route params come from it via `generateStaticParams`. MDX lesson files compile with remark-math + rehype-katex.
2. **Runtime, lesson page:** a topic JSON drives the C.3 template. The widget id resolves through a **widget registry** (`id → lazy React component`), so new subjects only add content and, optionally, widgets.
3. **Labs:** each lab = `rd-core` model + r3f/uPlot view + a serialisable state object (URL hash ⇄ state, seed, CSV export, "show the math"). Physics runs in a fixed-step loop (dt = 1 ms, sub-stepped per frame) decoupled from rendering.
4. **Tasks:** editor (CodeMirror) → `rd-grader` worker (Pyodide + numpy, loaded once, pinned CDN version) → `{test, pass, message}[]` → progress store.
5. **Progress:** Zustand store persisted to localStorage. Pass rules, belts and review intervals are read from `curriculum.json` / `gamification.json`, never hard-coded.

## Accounts and sync (optional)

The browser talks to Firebase directly; there is no server of our own. `shared/api/firebase` loads the SDK only
when a config exists. `entities/session` holds the signed-in user, `features/auth` signs in, out and deletes the
account, `features/sync-progress` decides when to save, and `entities/progress` merges (`model/merge.ts`, pure)
and stores `progress/{uid}` (`api/remote.ts`). `firestore.rules` limits each verified learner to their own document.

## Quality gates (CI)

lint + typecheck · `content:validate` · Vitest on `rd-core` (coverage ≥ 90 %, fixtures) · task check: every reference solution passes its hidden tests and every starter fails them (run in Node with Pyodide) · Playwright happy path per milestone · Lighthouse on a lesson page.
