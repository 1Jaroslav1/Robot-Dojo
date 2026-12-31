# Changelog

## Unreleased

- **New subject, Robot Learning: VLA and JEPA (outline):** 9 modules and 36 topics with objectives, acceptance criteria, task statements, 108 quick-check questions, an 8-question diagnostic, 8 projects, module tests and a final exam. Lessons, code tasks and test files are not written yet and show as coming soon. Polish covers the titles and the subject summary.
- **Accounts (optional):** sign in with Google or email + password; progress follows you across browsers and devices, merged with what was done before signing in. Email verification, password reset, account deletion and a `/privacy` page in both languages.
- **Header:** on narrow screens the navigation has its own row.
- **Test cases:** every coding task has LeetCode-style cases with a field per argument; add your own, run one or all, and compare with the reference solution.
- **Lesson page:** the module progress bar is gone, and dead or unhelpful further-reading links are fixed.

## 0.2.0 — 2026-12-14

- **Math refresher (Module 0):** the diagnostic now leads into 8 refresher lessons (vectors and the cross product, matrices, linear systems and rank, eigenvalues and SVD, derivatives and Jacobians, ODEs and integration, mechanics and inertia, NumPy for robotics), each with intuition, robotics usage, worked examples, common mistakes, 5 quick-check questions and tasks L1–L4 harder than the diagnostic; plus an optional Project 0 and a Module 0 test. The diagnostic report scores each area and links the matching refresher lessons first. New "Foundations" badge.
- **Polish / English:** every page exists under `/en/…` and `/pl/…` with a language switcher (choice remembered, browser language detected). Interface, all six labs (Polish number formatting) and the whole course are translated: lessons, quick checks, tasks, projects, tests and the final exam (code and formulas stay as they are).
- **Glossary:** `/glossary` with 180 terms in English, Polish and Ukrainian, symbols (ẋ, q̈, [a]×, J⁺ …), a definition and links to the lessons that use them; each lesson lists its terms.
- **Quality:** 162 graded items pass `tasks:check`; 432 unit tests; 157 end-to-end tests in both languages with no skips.

## 0.1.0 — 2026-12-14

First complete build of Robot Dojo with the Robot Dynamics subject (milestones M0–M6 in one pass).

- **Content:** curriculum (14 subjects, Robot Dynamics active), diagnostic, 6 modules, 25 lessons, 131 quick-check questions, 100 tasks (L1–L4) with starter/visible/hidden tests/solution, 6 projects, 6 module tests, final exam with 4 coding tasks and a rubric-graded design question. `tasks:check`: 126 checked, 0 problems.
- **Converter** `tools/plan-to-content`: deterministic plan → JSON with overlays and a conversion report.
- **rd-core:** kinematics and dynamics/control math, 200 Vitest tests against sympy/numpy fixtures (≥ 95 % line coverage per half).
- **Web app:** static Next.js site with every route from plan C.2, C.3 lesson template, Pyodide grader (10 s timeout), projects, timed module tests and final exam with retry lock, diagnostic, `/curriculum`, `/interview`, `/progress` (belts, badges, 1/3/7-day review), Ctrl/Cmd+K search, light/dark theme.
- **Labs:** Frame, Arm, Dynamics, Control, Legged, Drone — each with modes for every lesson preset, share URL, seed, CSV export and a "show the math" panel.
- **Tests:** 391 unit tests, 67 Playwright end-to-end tests.
