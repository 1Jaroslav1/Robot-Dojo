# Task breakdown: M0 (skeleton) and M1 (Module 1 vertical slice)

> **Status 2026-12-14:** all milestones M0–M6 were built in one pass (see CHANGELOG.md). The tables below are the original M0/M1 plan, kept for reference.

Status: ✅ done · 🔄 in progress · ⬜ not started. Each milestone ships working end to end before the next starts.

## M0 — Skeleton

| # | Task | Done when | Status |
|---|---|---|---|
| 0.1 | pnpm monorepo: `apps/web`, `packages/rd-content`, `packages/rd-core`, `packages/rd-grader` | `pnpm -r typecheck` passes | 🔄 root + rd-content exist |
| 0.2 | Content schema (zod) + loader + cross-ref validator | `pnpm content:validate` fails on any broken ref | ✅ |
| 0.3 | Plan → content converter with overlay + conversion report | re-run is deterministic; validator says OK | 🔄 agent running |
| 0.4 | Next.js static export, Tailwind, shadcn/ui, light/dark theme, FSD folders | `next build` produces `out/`; theme toggle persists | ⬜ |
| 0.5 | Routes from C.2 with `generateStaticParams` from content; placeholder views | every URL in C.2 renders | ⬜ |
| 0.6 | `/curriculum` from `curriculum.json` (P0/P1/P2 badges, ETH/MIT codes, coming soon) | 14 subjects, only Robot Dynamics links | ⬜ |
| 0.7 | Progress store (Zustand + localStorage): quick-check answers, task results, test scores, review queue; pass rules read from content | unit tests for topic done / mastered / module done / belts | ⬜ |
| 0.8 | Ctrl/Cmd+K jump-to-lesson search (arrows, Enter, Esc) | keyboard-only e2e test | ⬜ |
| 0.9 | Widget registry + lab shell (reset, share-URL state, seed, CSV export, "show the math" panel) | a dummy widget round-trips state through the URL | ⬜ |
| 0.10 | CI: lint, typecheck, content:validate, Vitest, Playwright, task check | green on an empty slice | ⬜ |

## M1 — Module 1: rotations, frames, forward kinematics

| # | Task | Done when | Status |
|---|---|---|---|
| 1.1 | `rd-core` rotations: Rx/Ry/Rz, Euler ZYX/XYZ, angle-axis, rotation vector, quaternion (mul, SLERP), Shepperd `rotmat_to_quat`, exp map (Rodrigues) | round trip < 1e-9 on 1000 random samples; 90° z quaternion fixture; near-180° cases | ⬜ |
| 1.2 | `rd-core` transforms: compose, closed-form inverse, point transform, frame tree | `T·T⁻¹ = I` within 1e-12 | ⬜ |
| 1.3 | `rd-core` angular velocity: skew, E(χ) for ZYX, integrators on C (with/without re-orthonormalisation) and on q | det C drift test; E singular at pitch ±90° | ⬜ |
| 1.4 | `rd-core` FK: classic DH, URDF-lite link table, planar 2R/3R, UR5-like model, workspace sampler | 2R at q=(0,90°) → (1,1); UR5 fixtures from Pinocchio/sympy | ⬜ |
| 1.5 | Pyodide grader worker: load once, run code + tests, 10 s timeout, per-test messages | e2e: pass, fail and timeout cases | ⬜ |
| 1.6 | Lesson page template (C.3): header, why, concept (MDX + KaTeX), widget, worked example, quick check, tasks L1–L4 editor, auto-ticking AC checklist, further reading | T1.1 renders all 9 sections from content | ⬜ |
| 1.7 | Frame Lab: modes euler-zyx (gimbal-lock button), frame-tree, angular-velocity (det C plot) | sliders update all representations live at 60 FPS | ⬜ |
| 1.8 | Arm Lab (FK part): 2R, 3R, UR5-like; joint sliders; pose readout; workspace button | workspace is the annulus \|l1−l2\| … l1+l2 for 2R | ⬜ |
| 1.9 | Author T1.1–T1.4: `lesson.mdx`, quick checks (fill placeholder questions), tasks L1–L4 (starter, visible + hidden tests, solution, hints) | task check: every solution passes, every starter fails | ⬜ |
| 1.10 | Project 1 page: multi-file editor, frames render, grading on 20 configs (pos < 1e-6 m, rot < 1e-6 rad) | reference solution passes | ⬜ |
| 1.11 | Module 0 diagnostic (12 questions, < 70 % → refresher links) and Module 1 test (10 randomised questions + 3 graded tasks, 45 min, ≥ 80 %, 24 h retry) | score report per acceptance criterion | ⬜ |
| 1.12 | `/progress`: white and yellow belts, spaced-review queue (1/3/7 days) | missed question reappears on day 1 | ⬜ |
| 1.13 | Landing page hero: draggable 3R arm | Lighthouse perf ≥ 85, a11y ≥ 95 on a lesson page | ⬜ |
| 1.14 | Playwright happy path: diagnostic → T1.1 … T1.4 → project → module test → yellow belt | passes in CI | ⬜ |
| 1.15 | README (run, add a topic, add a widget), CHANGELOG | written | ⬜ |
