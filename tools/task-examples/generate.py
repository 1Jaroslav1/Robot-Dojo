"""Generate a worked example input and output for every coding task.

For each task with a starter, a reference solution and visible tests, the reference solution is run
against the visible tests exactly as the grader runs them (packages/rd-grader/python/runner.py: learner
code, then the test file, in one namespace). Every function the starter asks the learner to write is
wrapped, and the first top-level call from the tests whose arguments and result print compactly becomes
that function's example: the call as Python code (input) and the returned value (output).
The visible tests are searched first; a function they never call compactly takes its call from the
hidden tests (which ship with the site anyway).

The result goes to `<code>_examples.json` next to the task's starter, e.g. tasks/L1_examples.json.
These files are generated: do not edit them by hand.

Usage: python tools/task-examples/generate.py [content_dir] [--only rd.m1] [--check]
  --check  regenerate in memory and exit 1 if any file is missing or differs (for CI / pnpm check)
"""
import ast, glob, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RUNNER_DIR = os.path.join(ROOT, "packages", "rd-grader", "python")
MAX_CALL = 700
MAX_RESULT = 700

CHILD = r'''
import sys, json, functools, contextlib, io, ast, inspect, linecache, builtins, dis, copy
sys.path.insert(0, sys.argv[1])
import runner
spec = json.load(sys.stdin)
MAX_CALL, MAX_RESULT = spec["max_call"], spec["max_result"]

import numpy as np

class Skip(Exception):
    pass

SOURCES = {}

def register(filename, src):
    """Let inspect.getsource find code compiled from strings (the solution and the test files)."""
    SOURCES[filename] = src
    linecache.cache[filename] = (len(src), None, src.splitlines(True), filename)

def global_names(code):
    """Names a function reads as globals (co_names also holds attribute names such as `eye` in np.eye)."""
    out = set()
    for ins in dis.get_instructions(code):
        if ins.opname in ("LOAD_GLOBAL", "LOAD_NAME"):
            out.add(ins.argval)
    for c in code.co_consts:
        if hasattr(c, "co_code"):
            out |= global_names(c)
    return out

def known_name(n, g):
    return n in g or hasattr(builtins, n) or n in ("np", "numpy", "math")

def same_code(a, b):
    # bytecode differs between compile contexts; names, arguments and constants identify a lambda well enough
    # a captured local compiles as a global name when the lambda is compiled on its own
    names_a = [n for n in a.co_names if n not in b.co_freevars]
    return a.co_argcount == b.co_argcount and names_a == [n for n in b.co_names] and a.co_varnames == b.co_varnames and \
        tuple(c for c in a.co_consts if not hasattr(c, "co_code")) == tuple(c for c in b.co_consts if not hasattr(c, "co_code"))

def lambda_text(v, fname):
    """The source of a lambda from a test file. Several lambdas on one line are told apart by their bytecode."""
    src = SOURCES.get(fname, "")
    tree = ast.parse(src)
    line = v.__code__.co_firstlineno
    for node in ast.walk(tree):
        if isinstance(node, ast.Lambda) and node.lineno == line:
            text = ast.get_source_segment(src, node)
            try:
                cand = compile(text, fname, "eval").co_consts
            except SyntaxError:
                continue
            for c in cand:
                if hasattr(c, "co_code") and same_code(c, v.__code__):
                    return text if "\n" not in text else ast.unparse(node)
    raise Skip("function")

class _Inline(ast.NodeTransformer):
    def __init__(self, values):
        self.values = values

    def visit_Name(self, node):
        if node.id in self.values and isinstance(node.ctx, ast.Load):
            return ast.copy_location(ast.parse(self.values[node.id], mode="eval").body, node)
        return node

def inline_captured(text, v):
    """A lambda that reads a local of its test (`lambda q: J`) gets that value written in (`lambda q: np.array(...)`)."""
    names = v.__code__.co_freevars
    if not names:
        return text
    values = {}
    for n, cell in zip(names, v.__closure__ or ()):
        try:
            values[n] = fmt(cell.cell_contents, False)
        except (Skip, ValueError):
            raise Skip("function")
    node = _Inline(values).visit(ast.parse(text, mode="eval"))
    return ast.unparse(ast.fix_missing_locations(node))

def imports(code, g, fname, setup):
    """Import lines of the test file that bind names a test helper uses (e.g. `from numpy import exp`)."""
    src = SOURCES.get(fname, "")
    tree = ast.parse(src)
    for node in tree.body:
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            bound = {(a.asname or a.name).split(".")[0] for a in node.names}
            if bound & set(code.co_names) and not bound <= {"np", "numpy"}:
                text = ast.get_source_segment(src, node) + "\n"
                if text not in setup:
                    setup.insert(0, text)

def fmt_callable(v, setup):
    """A function argument, written so the example stays complete:
    a solution function by its name, a test helper by its name with its def added to `setup`,
    a lambda as written. Anything that needs hidden state (closures, bound methods) is skipped."""
    code = getattr(v, "__code__", None)
    if code is None or (code.co_freevars and v.__name__ != "<lambda>"):
        raise Skip("function")
    fname = code.co_filename
    g = v.__globals__
    if fname == "<solution>" and g.get(v.__name__) is not None:
        return v.__name__
    if not fname.startswith("<tests"):
        raise Skip("function")
    if not all(known_name(n, g) for n in global_names(code)):
        raise Skip("function")
    imports(code, g, fname, setup)
    if v.__name__ == "<lambda>":
        return inline_captured(lambda_text(v, fname), v)
    try:
        src = inspect.getsource(v)
    except (OSError, TypeError):
        raise Skip("function")
    if src.startswith((" ", "\t")):
        raise Skip("function")  # nested in a test: depends on that test's locals
    # helpers the helper calls, from the same test file, come along too
    for n in code.co_names:
        h = g.get(n)
        hc = getattr(h, "__code__", None)
        if hc is not None and hc.co_filename == fname:
            fmt_callable(h, setup)
    if src not in setup:
        setup.append(src.rstrip() + "\n")
    return v.__name__

def num(x):
    if isinstance(x, (bool, np.bool_)):
        return "True" if x else "False"
    if isinstance(x, (int, np.integer)):
        return str(int(x))
    x = float(x)
    if x != x or x in (float("inf"), float("-inf")):
        return {True: "np.nan"}.get(x != x, "np.inf" if x > 0 else "-np.inf")
    r = float(f"{x:.6g}")
    if r == 0 or abs(x) < 1e-12:  # rounding noise such as cos(pi/2) = 6e-17 reads as 0
        return "0.0"
    s = repr(r)
    return s

def summary(v):
    """A large result array: its shape and its first and last rows, as a comment-like line."""
    rows = v if v.ndim > 1 else v.reshape(-1, 1)
    first, last = rows[0], rows[-1]
    return f"np.ndarray of shape {v.shape}: first {fmt(first.tolist(), False)}, last {fmt(last.tolist(), False)}"

def fmt(v, top=True, setup=None, result=False):
    if v is None or isinstance(v, (bool, np.bool_)):
        return repr(bool(v)) if v is not None else "None"
    if isinstance(v, (int, float, np.integer, np.floating)):
        return num(v)
    if isinstance(v, str):
        return repr(v)
    if isinstance(v, np.ndarray):
        if v.dtype.kind not in "biuf":
            raise Skip("array dtype " + v.dtype.kind)
        if v.size > 64:
            if result and v.ndim <= 2 and v.shape[0] > 0:
                return summary(v)
            raise Skip("array size " + str(v.size))
        return "np.array(" + fmt(v.tolist(), False) + ")"
    if isinstance(v, list):
        return "[" + ", ".join(fmt(x, False, setup, result) for x in v) + "]"
    if isinstance(v, tuple):
        inner = ", ".join(fmt(x, False, setup, result) for x in v)
        return "(" + inner + ("," if len(v) == 1 else "") + ")"
    if isinstance(v, dict):
        return "{" + ", ".join(fmt(k, False) + ": " + fmt(x, False, setup, result) for k, x in v.items()) + "}"
    if callable(v) and setup is not None:
        return fmt_callable(v, setup)
    raise Skip(type(v).__name__)

def stable(f, again, out):
    """Call once more with a copy of the inputs: timings and unseeded randomness make poor examples."""
    a, kw = again
    depth[0] += 1
    try:
        return fmt(f(*a, **kw), result=True) == out
    except Exception:
        return False
    finally:
        depth[0] -= 1

found = {}
nested = {}
why = {}
depth = [0]

def note(name, reason):
    why.setdefault(name, set()).add(reason)

def wrap(name, f):
    @functools.wraps(f)
    def inner(*args, **kwargs):
        if name in found:
            return f(*args, **kwargs)
        top = depth[0] == 0
        if not top and name in nested:
            depth[0] += 1
            try:
                return f(*args, **kwargs)
            finally:
                depth[0] -= 1
        setup = []
        try:
            call = name + "(" + ", ".join([fmt(a, setup=setup) for a in args] + [k + "=" + fmt(v, setup=setup) for k, v in kwargs.items()]) + ")"
            if setup:
                call = "\n".join(setup) + "\n" + call
        except Skip as e:
            call = None
            note(name, "input:" + str(e))
        again = None
        if call is not None:
            try:
                again = copy.deepcopy((args, kwargs))
            except Exception:
                call = None
                note(name, "input cannot be copied")
        depth[0] += 1
        try:
            res = f(*args, **kwargs)
        finally:
            depth[0] -= 1
        if call is not None:
            if len(call) > MAX_CALL:
                note(name, "input too long")
            else:
                try:
                    out = fmt(res, result=True)
                    if len(out) > MAX_RESULT:
                        note(name, "output too long")
                    elif not stable(f, again, out):
                        note(name, "result changes between runs")
                    else:
                        # a top-level call from a test wins; a call made inside another function is the fallback
                        (found if top else nested)[name] = {"function": name, "call": call, "result": out}
                except Skip as e:
                    note(name, "output:" + str(e))
        return res
    return inner

# run like runner.run, but wrap the wanted functions after the learner code is loaded
g = {"__name__": "learner", "close": runner._close}
with contextlib.redirect_stdout(io.StringIO()):
    sol = open(spec["solution"], encoding="utf8").read()
    register("<solution>", sol)
    exec(compile(sol, "<solution>", "exec"), g)
    for n in spec["functions"]:
        if callable(g.get(n)):
            g[n] = wrap(n, g[n])
    # visible tests first; the hidden tests only fill in functions the visible ones never call compactly
    for i, path in enumerate(spec["tests"]):
        before = set(k for k in g if k.startswith("test_"))
        try:
            tsrc = open(path, encoding="utf8").read()
            register(f"<tests {i}>", tsrc)
            exec(compile(tsrc, f"<tests {i}>", "exec"), g)
        except Exception:
            continue
        for name in [k for k in list(g) if k.startswith("test_") and k not in before and callable(g[k])]:
            try:
                g[name]()
            except Exception:
                pass
            finally:
                g.pop(name, None)
        if all(n in found for n in spec["functions"]):
            break
for n, x in nested.items():
    found.setdefault(n, x)
print(json.dumps({"examples": [found[n] for n in spec["functions"] if n in found], "why": {n: sorted(v) for n, v in why.items() if n not in found}}))
'''


def public_functions(starter_path):
    """Top-level functions the starter asks for, in file order (names starting with _ are helpers)."""
    tree = ast.parse(open(starter_path, encoding="utf8").read())
    return [n.name for n in tree.body if isinstance(n, ast.FunctionDef) and not n.name.startswith("_")]


def examples_for(base, files):
    starter, solution, visible, hidden = (os.path.join(base, files[k]) if files.get(k) else None for k in ("starter", "solution", "tests_visible", "tests_hidden"))
    tests = [t for t in (visible, hidden) if t and os.path.exists(t)]
    if not (starter and solution and tests) or not all(os.path.exists(p) for p in (starter, solution)):
        return None
    fns = public_functions(starter)
    if not fns:
        return None
    spec = {"solution": solution, "tests": tests, "functions": fns, "max_call": MAX_CALL, "max_result": MAX_RESULT}
    p = subprocess.run([sys.executable, "-c", CHILD, RUNNER_DIR], input=json.dumps(spec), capture_output=True, text=True, timeout=120, encoding="utf8")
    if p.returncode != 0:
        raise RuntimeError(p.stderr[-800:])
    out = json.loads(p.stdout.strip().splitlines()[-1])
    return {"functions": fns, "examples": out["examples"], "why": out["why"]}


def target_path(base, files):
    return os.path.join(base, files["starter"].replace("_starter.py", "_examples.json"))


def render(examples):
    doc = {
        "$comment": "Generated by tools/task-examples/generate.py from the reference solution and the visible tests. Do not edit.",
        "examples": examples,
    }
    return json.dumps(doc, ensure_ascii=False, indent=2) + "\n"


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    check = "--check" in sys.argv
    content = os.path.abspath(args[0] if args and args[0] != only else os.path.join(ROOT, "content"))
    written, same, stale, gaps, failed = 0, 0, [], [], []

    def handle(label, base, files):
        nonlocal written, same
        if not files.get("starter") or not files["starter"].endswith("_starter.py"):
            return
        try:
            r = examples_for(base, files)
        except Exception as e:  # noqa: BLE001
            failed.append(f"{label}: {e}")
            return
        if r is None:
            return
        missing = [f for f in r["functions"] if f not in {x["function"] for x in r["examples"]}]
        if missing:
            gaps.append(f"{label}: no compact example for " + ", ".join(f"{m} ({'; '.join(r['why'].get(m, ['never called']))})" for m in missing))
        path = target_path(base, files)
        text = render(r["examples"])
        old = open(path, encoding="utf8").read() if os.path.exists(path) else None
        if old == text:
            same += 1
        elif check:
            stale.append(os.path.relpath(path, content))
        else:
            with open(path, "w", encoding="utf8", newline="\n") as fh:
                fh.write(text)
            written += 1

    for path in sorted(glob.glob(os.path.join(content, "**", "*.json"), recursive=True)):
        if path.endswith("_examples.json"):
            continue
        data = json.load(open(path, encoding="utf8"))
        if not isinstance(data, dict) or (only and not str(data.get("id", "")).startswith(only)):
            continue
        base = os.path.dirname(path)
        if "tasks" in data and "code" in data:
            for t in data["tasks"]:
                handle(t["id"], base, t["files"])
        graded = (data.get("test") or {}).get("graded_tasks", []) + data.get("graded_tasks", [])
        for gt in graded:
            handle(gt["id"], base, gt["files"])

    print(f"written={written} unchanged={same} stale={len(stale)} failed={len(failed)} partial={len(gaps)}")
    for s in failed:
        print(" FAILED", s)
    for s in gaps:
        print(" partial", s)
    for s in stale:
        print(" STALE", s, "(run: pnpm tasks:examples)")
    sys.exit(1 if failed or stale else 0)


if __name__ == "__main__":
    main()
