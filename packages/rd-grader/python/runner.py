"""Robot Dojo grading runner (shared by the browser grader in Pyodide and tools/task-check).

Contract
--------
* Learner code (one string, or several files joined in order) is executed into a fresh
  globals dict ``g``.
* Each test file is executed into the same ``g``; it defines functions named ``test_*``.
  Test files may use numpy (``import numpy as np``) and the helper ``close(a, b, tol)``.
* Every ``test_*`` function defined by a test file is called in definition order.
  AssertionError -> "fail" (message = assertion text); any other exception -> "error".
* A test file may set ``__viz__`` (dict of lists of numbers) to send plot data back to the UI.
* ``run(learner_sources, test_sources) -> dict`` returns
  {"ok": bool, "results": [{"name", "status": "pass"|"fail"|"error", "message"}], "viz": {...},
   "stdout": str, "load_error": str|None}
"""
from __future__ import annotations

import io
import contextlib
import traceback


def _close(a, b, tol=1e-6):
    import numpy as np
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    if a.shape != b.shape:
        raise AssertionError(f"shape {a.shape} != expected {b.shape}")
    err = float(np.max(np.abs(a - b))) if a.size else 0.0
    if not err <= tol:
        raise AssertionError(f"max error {err:.3g} > tolerance {tol:.1g}\n got {a.tolist()}\n expected {b.tolist()}")
    return True


def run(learner_sources, test_sources):
    if isinstance(learner_sources, str):
        learner_sources = [learner_sources]
    if isinstance(test_sources, str):
        test_sources = [test_sources]
    g: dict = {"__name__": "learner", "close": _close}
    out = io.StringIO()
    results = []
    load_error = None
    with contextlib.redirect_stdout(out):
        try:
            for src in learner_sources:
                exec(compile(src, "<your code>", "exec"), g)
        except Exception:
            load_error = traceback.format_exc(limit=3)
        if load_error is None:
            for i, src in enumerate(test_sources):
                before = set(k for k in g if k.startswith("test_"))
                try:
                    exec(compile(src, f"<tests {i}>", "exec"), g)
                except Exception:
                    results.append({"name": f"tests_{i}_load", "status": "error",
                                    "message": traceback.format_exc(limit=2)})
                    continue
                names = [k for k in g if k.startswith("test_") and k not in before and callable(g[k])]
                for name in names:
                    try:
                        g[name]()
                        results.append({"name": name, "status": "pass", "message": ""})
                    except AssertionError as e:
                        results.append({"name": name, "status": "fail", "message": str(e) or "assertion failed"})
                    except Exception as e:  # noqa: BLE001
                        results.append({"name": name, "status": "error", "message": f"{type(e).__name__}: {e}"})
                    finally:
                        g.pop(name, None)
    ok = load_error is None and bool(results) and all(r["status"] == "pass" for r in results)
    viz = g.get("__viz__") if isinstance(g.get("__viz__"), dict) else {}
    return {"ok": ok, "results": results, "viz": viz, "stdout": out.getvalue()[-20000:], "load_error": load_error}
