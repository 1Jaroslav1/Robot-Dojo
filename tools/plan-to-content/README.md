# plan-to-content

Turns a subject plan written in markdown (e.g. `../../../01-Robotics-Curriculum-and-Robot-Dynamics-Plan.md`) plus hand-written overlays into the JSON files under `robot-dojo/content/` that the app reads. The contract is `packages/rd-content/src/schema.ts`. After writing, the converter validates its own output with `packages/rd-content`.

## Run

From this folder (`robot-dojo/tools/plan-to-content`). tsx comes from `packages/rd-content`, so there is no package.json here:

```sh
node ../../packages/rd-content/node_modules/tsx/dist/cli.mjs convert.ts           # write + validate
node ../../packages/rd-content/node_modules/tsx/dist/cli.mjs convert.ts --check   # exit 1 if disk differs
node ../../packages/rd-content/node_modules/tsx/dist/cli.mjs convert.ts --plan <plan.md> --overlay <file-or-folder> --out <content dir>
```

The defaults are the Robot Dynamics plan, the overlay folder `overlays/robot-dynamics/` and `../../content`. After converting, also run `python ../task-check/check.py`. It checks that every authored solution passes its tests and that every starter fails the hidden tests.

The output is deterministic. Keys are written in schema order with 2-space indents, and the output has no timestamps. `--check` proves that a re-run gives identical files.

## What the converter writes, and what it never touches

The converter generates these files, and on every run only these are overwritten or deleted when stale:

- `content/curriculum.json`, `content/site/labs.json`, `content/site/gamification.json`
- `content/_conversion-report.md` for Robot Dynamics, `content/_conversion-report.<subject-id>.md` for every other subject
- `content/<subject>/subject.json`, `content/<subject>/final-exam.json`
- `content/<subject>/<module-slug>/module.json`, `content/<subject>/<module-slug>/t<M>-<N>-<slug>.json`

Everything else under `content/` is authored and never deleted. Do not hand-edit the generated JSON; change the plan or an overlay and re-run.

## Authored files (auto-detected)

Paths are relative to the folder of the JSON that references them. The converter fills `files` when the files exist on disk:

| Asset | Location (under `content/robot-dynamics/`) |
|---|---|
| Lesson | `<module>/<file_slug>/lesson.mdx`. Not in the schema; missing ones are listed in the report. |
| Topic task | `<module>/<file_slug>/tasks/L1.mdx`, `L1_starter.py`, `L1_tests_visible.py`, `L1_tests_hidden.py`, `L1_solution.py` (same for L2–L4) |
| Project | `<module>/project/statement.mdx`, `starter_*.py` (sorted), `tests_hidden.py`, `solution.py` |
| Module test task | `<module>/test/<label>.mdx`, `<label>_starter.py`, `<label>_tests_visible.py`, `<label>_tests_hidden.py`, `<label>_solution.py` (label `a`, `b`, …) |
| Final exam | `final-exam/t1.mdx`, `t1_starter.py`, `t1_tests_hidden.py`, `t1_solution.py`, … and `final-exam/open1.mdx` |

**Status rule.** A task, project or graded task becomes `ready` once its starter, hidden tests and solution all exist. For a project that means at least one `starter_*.py`. A graded task needs a starter only when its grading is `hidden-tests`. Otherwise its status is `todo`. A `status` in the overlay always wins.

Python files follow the runner contract in `packages/rd-grader/python/runner.py`. The learner code is executed first. The test file then defines `test_*` functions, which may use `numpy` and `close(a, b, tol)`.

## Overlays

`--overlay` takes a single file or a folder. For a folder, every `*.overlay.json` in it is deep-merged in file-name order and later files win.

- **Deep merge.** Objects merge key by key. Any array, such as `questions`, `hints`, `rubric` or `further_reading`, is replaced whole by the later file.
- **File layout.** `00-base.overlay.json` holds the converter decisions. Each content author adds `<module-slug>.overlay.json` (e.g. `m2-differential-kinematics.overlay.json`) and puts only their own module's ids in it.
- **Top-level shape.** `{ "subject": {...}, "entries": { "<content id>": {...} } }`. `subject` is needed in only one file (the base).
- **Unused keys.** An `entries` key that matches nothing in the plan is reported as unused, so typos show up.

### Topic entry: `"rd.m2.t2-1"`

```jsonc
{
  "level": "mid",                         // beginner | mid | senior | null; default = module level
  "further_reading": [{ "title": "...", "url": "https://...", "note": "..." }],   // replaces the default list
  "planned_count": 4,                     // optional; default = questions.length
  "questions": [                          // FULL replacement of the quick check (ids q1, q2, ... by position, or "id": "q7")
    { "type": "numeric", "prompt": "...", "answer": [6, 6], "answer_labels": ["rows", "cols"], "tolerance": 0,
      "alternatives": [[...]], "unit": "m", "explanation": "...", "difficulty": "mid", "status": "ready" },
    { "type": "mcq", "prompt": "...", "options": ["A", "B", "C"], "answer": [0] },
    { "type": "truefalse", "prompt": "...", "answer": false },
    { "type": "slider-target", "prompt": "...", "widget": "arm-lab", "widget_params": {}, "target": { "output": "w", "value": 0, "tolerance": 0.01 } },
    { "type": "code", "prompt": "...", "starter_file": "code/m2-differential-kinematics/t2-1-q5_starter.py",
      "tests_file": "code/m2-differential-kinematics/t2-1-q5_tests.py" }   // or inline "starter"/"tests" strings
  ],
  "widget": { "id": "arm-lab", "params": { "mode": "jacobian" } },   // base file; "inferred": true when the plan has none; null = none
  "verified_by": { "ac1": ["task:L1"], "ac2": ["task:L2", "quiz:q1", "widget"] },
  "slug": "...", "file_slug": "...", "title": "...", "minutes": 190, "notes": ["..."]
}
```

- **Question status** in a `questions` list defaults to `ready` (author-written). Set `"draft"` while it still needs review.
- **Code-question files** (`starter_file`, `tests_file`) are relative to the overlay folder. Put them under `overlays/robot-dynamics/code/<module-slug>/`.
- **`verified_by` shorthands:** `task:L2`, `quiz:q1`, `quiz` (the whole topic quiz), `widget`, `project`, `test`, `test:a`. Full refs such as `task:rd.m2.t2-1.L1` pass through unchanged.

### Task entry: `"rd.m2.t2-1.L1"`

```jsonc
{ "title": "2R Jacobian at a configuration", "hints": ["..."], "reference_answer": "[[−1, −1],[1, 0]]",
  "reference_value": [[-1, -1], [1, 0]], "status": "draft", "notes": ["..."] }
```

The task statement always comes from the plan. Files are auto-detected.

### Module entry: `"rd.m2"`, and its project and test

```jsonc
"rd.m2":         { "slug": "m2-differential-kinematics", "level": "mid", "further_reading_extra": [{ "title": "...", "url": "..." }], "title": "...", "notes": [] },
"rd.m2.project": { "title": "...", "statement": "...", "widget": { "id": "arm-lab", "params": {}, "inferred": true },
                   "criteria": { "pc1": { "metrics": [{ "name": "max_position_tracking_error", "comparator": "<", "value": 2, "unit": "mm" }] } },
                   "status": "draft" },
"rd.m2.test":    { "from_pools": ["rd.m2.t2-1", "rd.m2.t2-2"] },          // default: all topics of the module
"rd.m2.test.a":  { "statement": "...", "grading": "auto-numeric", "rubric": ["..."], "status": "draft" }
```

`grading` is one of `hidden-tests`, `auto-numeric`, `self-rubric` or `manual`.

### Final exam and diagnostic

```jsonc
"rd.final":       { "weighting": { "rd.m2": 2 }, "weighting_note": "...", "from_pools": "all" },
"rd.final.t1":    { "statement": "...", "grading": "hidden-tests", "rubric": [], "status": "draft" },
"rd.final.open1": { "statement": "...", "rubric": ["..."], "status": "draft" },
"rd.m0.diagnostic.q8": { "type": "code", "prompt": "...", "starter_file": "...", "tests_file": "...", "status": "draft" }
```

A diagnostic question is one overlay entry per id. Without `type` it stays a placeholder, which may set `intended_type` and `prompt`.

Module 0 has kind `diagnostic` and also carries the refresher topics (`rd.m0.t0-1` … `rd.m0.t0-8`, files `t0-N-<slug>.json`), an optional project `rd.m0.project` and the module test `rd.m0.test`. Their overlay entries look the same as in any other module. The refresher areas sit on the diagnostic entry, and the converter checks that every `question_ids` value exists:

```jsonc
"rd.m0.diagnostic": { "refreshers": [ { "id": "linear-algebra", "title": "Linear algebra",
  "question_ids": ["rd.m0.diagnostic.q1"], "topics": ["rd.m0.t0-2"], "links": [{ "title": "...", "url": "...", "note": "..." }] } ] }
```

Quick-check lines in the plan that end in `Answer: X` with a non-numeric X become placeholders. The prompt drops the answer, and the full line stays in `source_text`. Replace them with a `questions` list.

### Subject (base file only)

```jsonc
"subject": { "id": "robot-dynamics", "code": "rd",
             "reference_urls": ["https://...", ...],             // by position in the plan's References list
             "default_further_reading": [{ "title": "...", "url": "..." }] }
```

It can also override any `subject.json` field: `title`, `source_course`, `cross_check`, `prerequisites`, `notation`, `estimated_hours` or `references`.

## Decisions (made by the user; recorded here)

- **Module 0** holds the diagnostic plus the math refresher topics T0.1–T0.8 (≈12 h), an optional project and a module test that is harder than the diagnostic. Topics are recommended when the diagnostic score is below 70%. Passing the M0 test earns the "foundations" badge, which the web app handles; the belts do not change.
- **Topic level** defaults to the module level, and a topic entry can override it: M0–M1 = `beginner`, M2–M3 = `mid`, M4–M6 = `senior`.
- **`further_reading` per topic** defaults to two links: the ETH Robot Dynamics course page (https://rsl.ethz.ch/education-students/lectures/robotdynamics.html) and Modern Robotics (https://hades.mech.northwestern.edu/index.php/Modern_Robotics). The module adds one more: Tedrake *Robotic Manipulation* for M2 and M4, Featherstone *Rigid Body Dynamics Algorithms* for M3, and Tedrake *Underactuated Robotics* for M5 and M6. A topic-level `further_reading` replaces the whole default.
- **Subject references** get URLs through `subject.reference_urls`.
- **Minutes per topic** are the module hours split evenly over its topics and rounded to 5 min (`minutes_source: "derived-from-module-hours"`).
- **Question `difficulty`** is `null` unless an author sets it.
- **Never delete authored assets.** Only the generated JSON listed above is removed or rewritten.
- **The quick check in a `questions` list replaces the plan's quick check whole.** There is no per-question merging, so an author owns the full list for a topic.

## Markdown the parser understands

- `# Part A: ...Curriculum`
  - `## A.1`: the priority table and the `**Global success criterion:**` line.
  - `## A.2`: the subject table and the `**Recommended order:**` line.
  - `## A.3`: the `**Pass rules ...**` bullets and the "black belt" sentence.
- `# Part B: <Subject>, the full plan`: the `**Source course:**`, `**Prerequisites:**`, `**Notation:**` and `**Estimated time:**` lines.
  - `## Module N: Title (≈14 h)`, or `(..., 30 min)` for the diagnostic. A module with a numbered list and no topics is the diagnostic.
  - `### T1.1 Title`, followed by `**Objectives:**`, the `**Acceptance criteria**` bullets, `**Widget:**`, `**Tasks**` with `- **L1:** ...`, and either `**Quick check**` with a numbered list or `**Quick check:** 3 numeric ... questions, plus 1 ...`. A trailing `Answer: X` in a task goes to `reference_answer`.
  - `### 🛠 Project N: Title`: the paragraph is the statement, and `- **Pass:**` holds the criteria as sub-bullets or a comma list.
  - `### 📝 Module N test (45 min, pass ≥ 80%)`: `N quick questions` and `graded tasks:` with `(a) ...` sub-bullets.
  - `## 🎓 Final exam: ... (120 min, pass ≥ 75%)`, plus `## References`.
- `# Part C: ...website`: `## C.4` lab table (Used in: `T1.1–T1.3`, `T1.4, Module 2`) and shared features. `## C.5` holds the belts, the spaced review days and storage.

Parts A and C are optional. A plan without Part A leaves `curriculum.json` alone and only sets its own subject to `active`.

## Ids

From `subject.code` (e.g. `rd`):

- module `rd.m1`, topic `rd.m1.t1-1`, task `rd.m1.t1-1.L2`, question `rd.m1.t1-1.q1`
- project `rd.m1.project`, test `rd.m1.test`, graded test task `rd.m1.test.a`
- diagnostic `rd.m0.diagnostic.qN`
- final exam `rd.final`, graded tasks `rd.final.tN`, open questions `rd.final.openN`

Topic `slug` is the kebab-case title, and `file_slug` is `t1-1-<slug>`.

## Converting a new subject plan (e.g. Recursive Estimation)

1. Write the plan in the same format.
2. Create `overlays/<subject-id>/00-base.overlay.json` with `subject.id` (a curriculum id), `subject.code`, module slugs and levels.
3. Run with `--plan <plan> --overlay overlays/<subject-id>`. Add the subject to the Part A table and convert the Robot Dynamics plan first, because it writes `curriculum.json`. Work through `content/_conversion-report.<subject-id>.md`, and add per-module overlays and authored files until the report lists only real authoring work.
4. `site/gamification.json` belts are tied to the converted subject. Merging belts for several subjects is not implemented yet.
