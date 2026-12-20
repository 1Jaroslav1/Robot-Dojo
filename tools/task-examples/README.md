# Task examples and typed starters

Two tools that help a learner see what a coding task expects. Both run the reference solution against the
task's tests exactly as the grader does (`packages/rd-grader/python/runner.py`), so what they write
always matches the tests.

| Command | Tool | Writes |
|---|---|---|
| `pnpm tasks:examples` | `generate.py` | `<task>_examples.json` next to each starter: per function, one complete call (example input) and the value the reference solution returns (example output) |
| `pnpm tasks:examples:check` | `generate.py --check` | Nothing. Fails when an examples file is missing or out of date. Part of `pnpm check` |
| `pnpm tasks:annotate` | `annotate.py` | Type hints and array shapes in the starters' `def` lines and docstrings |

## Examples (`generate.py`)

- The visible tests are searched first. A function they never call compactly takes a call from the hidden tests.
- A call qualifies when its arguments and result print compactly: numbers, strings, lists, tuples, dicts and arrays of at most 64 numbers. A large result array is shown as its shape with its first and last rows.
- A function argument is written out so the example stays complete: a solution function by name, a test helper with its `def` above the call, a lambda as written, with any captured test value inlined.
- Each candidate is called twice; a result that changes between runs (timings, unseeded randomness) is dropped.
- The report lists functions without an example and why (`partial ...`). A task with no qualifying call simply shows no example.
- The `_examples.json` files are generated. Never edit them by hand; run `pnpm tasks:examples` after changing a solution or its tests.
- The web app reads them in `apps/web/src/shared/content/server/tasks.tsx` (`readExamples`) and shows them on the task card.

## Typed starters (`annotate.py`)

- Every call the tests make is recorded. A parameter that always receives a NumPy array becomes `NDArray[np.float64]`; one that also receives lists becomes `ArrayLike`; numbers become `int` or `float`; and so on. The return value is typed the same way, a returned tuple item by item.
- Shapes go into the docstring as an `Args:` / `Returns:` block, e.g. `a: shape (3,)`. A size that varies between calls, or is 10 or more (a batch or a time series), becomes a letter, explained in place: `A: shape (N, 3), where N can be any size`.
- `from __future__ import annotations` is added, so hints are never evaluated and grading is unchanged.
- A function that already has an annotation is skipped, so the tool is safe to run again for new tasks. Starters are authored files: review the diff before committing.
