"""Add type hints and array shapes to the task starters, from how the tests really call them.

For each task with a starter, a reference solution and tests, the reference solution runs against the
visible and hidden tests (as the grader runs them). Every call to a function the starter defines is
recorded: the type of each argument and of the result, and the shape of every array. From that the
starter's `def` line gets annotations (`a: NDArray[np.float64]`, `theta: float`, `-> ArrayLike` ...) and
its docstring gets an `Args:` / `Returns:` block with the shapes, e.g. `a: shape (3,)`.

Only the `def` lines, the docstrings and the imports change; bodies and comments stay as written.
`from __future__ import annotations` keeps the hints from being evaluated, so grading is unchanged.
A function that already has an annotation is left alone, so the tool can run again after new tasks arrive.

Usage: python tools/task-examples/annotate.py [content_dir] [--only rd.m1] [--dry-run]
"""
import ast, glob, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RUNNER_DIR = os.path.join(ROOT, "packages", "rd-grader", "python")

CHILD = r'''
import sys, json, inspect, contextlib, io, functools
sys.path.insert(0, sys.argv[1])
import runner
import numpy as np
spec = json.load(sys.stdin)

def kind(v, ret=False):
    """A JSON-able description of one value: its kind and, for arrays, dtype kind and shape.
    A returned tuple is described item by item (it is a result pair such as (A, B), not a vector)."""
    if v is None:
        return {"k": "none"}
    if isinstance(v, (bool, np.bool_)):
        return {"k": "bool"}
    if isinstance(v, (int, np.integer)):
        return {"k": "int"}
    if isinstance(v, (float, np.floating)):
        return {"k": "float"}
    if isinstance(v, str):
        return {"k": "str"}
    if isinstance(v, np.ndarray):
        return {"k": "ndarray", "dt": v.dtype.kind, "shape": list(v.shape)}
    if isinstance(v, tuple) and ret:
        return {"k": "tuple", "items": [kind(x) for x in v]}
    if isinstance(v, (list, tuple)):
        try:
            a = np.asarray(v, dtype=float)
            if a.ndim >= 1 and a.dtype.kind == "f":
                return {"k": "seq", "shape": list(a.shape), "tuple": isinstance(v, tuple)}
        except Exception:
            pass
        if isinstance(v, tuple):
            return {"k": "tuple", "items": [kind(x) for x in v]}
        return {"k": "list", "items": [kind(x) for x in v[:5]]}
    if isinstance(v, dict):
        return {"k": "dict", "keys": sorted(str(k) for k in v)[:8], "callables": all(callable(x) for x in v.values())}
    if callable(v):
        return {"k": "callable"}
    return {"k": "other", "name": type(v).__name__}

calls = {n: {"params": {}, "returns": []} for n in spec["functions"]}
depth = [0]

def wrap(name, f):
    sig = inspect.signature(f)
    @functools.wraps(f)
    def inner(*args, **kwargs):
        top = depth[0] == 0
        depth[0] += 1
        try:
            res = f(*args, **kwargs)
        finally:
            depth[0] -= 1
        if top:
            try:
                b = sig.bind(*args, **kwargs)
                for p, v in b.arguments.items():
                    calls[name]["params"].setdefault(p, []).append(kind(v))
                calls[name]["returns"].append(kind(res, ret=True))
            except Exception:
                pass
        return res
    return inner

g = {"__name__": "learner", "close": runner._close}
with contextlib.redirect_stdout(io.StringIO()):
    exec(compile(open(spec["solution"], encoding="utf8").read(), "<solution>", "exec"), g)
    for n in spec["functions"]:
        if callable(g.get(n)):
            g[n] = wrap(n, g[n])
    for i, path in enumerate(spec["tests"]):
        before = set(k for k in g if k.startswith("test_"))
        try:
            exec(compile(open(path, encoding="utf8").read(), f"<tests {i}>", "exec"), g)
        except Exception:
            continue
        for name in [k for k in list(g) if k.startswith("test_") and k not in before and callable(g[k])]:
            try:
                g[name]()
            except Exception:
                pass
            finally:
                g.pop(name, None)
print(json.dumps(calls))
'''

SYMBOLS = "NMKLPQ"


def shape_text(shapes):
    """One shape for several observed shapes: equal sizes stay numbers, varying ones become N, M, ..."""
    if not shapes or len({len(s) for s in shapes}) != 1:
        return None
    dims, used = [], 0
    for i in range(len(shapes[0])):
        sizes = {s[i] for s in shapes}
        # robot sizes are small (3, 4, 6, 7 joints ...); 10 or more is a batch or a time series of any length
        if len(sizes) == 1 and next(iter(sizes)) < 10:
            dims.append(str(sizes.pop()))
        else:
            dims.append(SYMBOLS[used % len(SYMBOLS)])
            used += 1
    return "(" + ", ".join(dims) + ("," if len(dims) == 1 else "") + ")"


def explain(shape):
    """`(N, 3)` -> `(N, 3), where N can be any size`: a letter is a size that varies between calls."""
    syms = list(dict.fromkeys(d.strip() for d in shape.strip("()").split(",") if d.strip() and not d.strip().isdigit()))
    if not syms:
        return shape
    who = syms[0] if len(syms) == 1 else ", ".join(syms[:-1]) + " and " + syms[-1]
    return f"{shape}, where {who} can be any size"


def infer(kinds):
    """(type text, shape text or None, needs) for a list of observed value kinds."""
    needs = set()
    ks = [k for k in kinds if k["k"] != "none"]
    optional = len(ks) < len(kinds)
    if not ks:
        return None, None, needs
    names = {k["k"] for k in ks}
    shape = None
    if names <= {"ndarray", "seq"}:
        shape = shape_text([k["shape"] for k in ks])
        if names == {"ndarray"}:
            dts = {k["dt"] for k in ks}
            t = "NDArray[np.int64]" if dts <= {"i", "u"} else "NDArray[np.bool_]" if dts == {"b"} else "NDArray[np.float64]"
            needs.add("NDArray")
        else:
            t = "ArrayLike"
            needs.add("ArrayLike")
    elif names <= {"ndarray", "seq", "int", "float"} and names & {"ndarray", "seq"}:
        # a number or an array (gains given as a scalar or a matrix)
        arr = shape_text([k["shape"] for k in ks if k["k"] in ("ndarray", "seq")])
        shape = f"a number or {arr}" if arr else None
        t = "ArrayLike"
        needs.add("ArrayLike")
    elif names <= {"int"}:
        t = "int"
    elif names <= {"int", "float"}:
        t = "float"
    elif names == {"bool"}:
        t = "bool"
    elif names == {"str"}:
        t = "str"
    elif names == {"callable"}:
        t = "Callable"
        needs.add("Callable")
    elif names == {"dict"}:
        t = "dict[str, Callable]" if all(k["callables"] for k in ks) else "dict"
        if "Callable" in t:
            needs.add("Callable")
    elif names == {"tuple"} and len({len(k["items"]) for k in ks}) == 1:
        parts = []
        for i in range(len(ks[0]["items"])):
            pt, _, pn = infer([k["items"][i] for k in ks])
            if pt is None:
                return None, None, set()
            parts.append(pt)
            needs |= pn
        t = "tuple[" + ", ".join(parts) + "]"
    elif names == {"list"}:
        t = "list"
    else:
        return None, None, set()
    if optional:
        t += " | None"
    return t, shape, needs


def tuple_shapes(kinds):
    """Shapes of the parts of a tuple result, e.g. ['(3,)', '(3, 3)'], or None."""
    ks = [k for k in kinds if k["k"] == "tuple"]
    if not ks or len(ks) != len(kinds) or len({len(k["items"]) for k in ks}) != 1:
        return None
    out = []
    for i in range(len(ks[0]["items"])):
        items = [k["items"][i] for k in ks]
        out.append(shape_text([x["shape"] for x in items]) if all(x["k"] in ("ndarray", "seq") for x in items) else None)
    return out if any(out) else None


def default_type(node):
    if isinstance(node, ast.Constant):
        v = node.value
        if isinstance(v, bool):
            return "bool"
        if isinstance(v, int):
            return "int"
        if isinstance(v, float):
            return "float"
        if isinstance(v, str):
            return "str"
    return None


def annotate_source(src, calls):
    tree = ast.parse(src)
    lines = src.splitlines(keepends=True)
    edits = []  # (start_line0, end_line0_exclusive, new_text)
    needs = set()
    for fn in tree.body:
        if not isinstance(fn, ast.FunctionDef) or fn.name.startswith("_") or fn.name not in calls:
            continue
        a = fn.args
        if any(x.annotation for x in a.posonlyargs + a.args + a.kwonlyargs) or fn.returns:
            continue
        if a.vararg or a.kwarg:
            continue
        info = calls[fn.name]
        params = a.posonlyargs + a.args
        defaults = [None] * (len(params) - len(a.defaults)) + list(a.defaults)
        parts, arg_doc = [], []
        for p, d in zip(params, defaults):
            t, shape, nd = infer(info["params"].get(p.arg, []))
            if t is None and d is not None:
                t = default_type(d)
            needs |= nd
            text = p.arg + (f": {t}" if t else "")
            if d is not None:
                text += (" = " if t else "=") + ast.get_source_segment(src, d)
            parts.append(text)
            if shape:
                arg_doc.append(f"{p.arg}: {explain(shape) if shape.startswith('a number') else 'shape ' + explain(shape)}")
        for p, d in zip(a.kwonlyargs, a.kw_defaults):
            t = default_type(d) if d is not None else None
            parts.append(p.arg + (f": {t}" if t else "") + ((" = " if t else "=") + ast.get_source_segment(src, d) if d is not None else ""))
        if a.kwonlyargs:
            parts.insert(len(params), "*")
        rt, rshape, rn = infer(info["returns"]) if info["returns"] else (None, None, set())
        if info["returns"] and all(k["k"] == "none" for k in info["returns"]):
            rt = "None"
        needs |= rn
        ret_doc = []
        if rshape:
            ret_doc.append(explain(rshape) if rshape.startswith("a number") else f"shape {explain(rshape)}")
        else:
            ts = tuple_shapes(info["returns"])
            if ts:
                ret_doc.append("(" + ", ".join(s or "·" for s in ts) + ")")
        if not info["params"] and not info["returns"]:
            continue  # never called by the tests: nothing to go on
        indent = lines[fn.lineno - 1][: len(lines[fn.lineno - 1]) - len(lines[fn.lineno - 1].lstrip())]
        head = f"{indent}def {fn.name}(" + ", ".join(parts) + ")" + (f" -> {rt}" if rt else "") + ":"
        if len(head) > 100:
            head = f"{indent}def {fn.name}(\n" + "".join(f"{indent}    {x},\n" for x in parts) + f"{indent})" + (f" -> {rt}" if rt else "") + ":"
        body0 = fn.body[0]
        if body0.lineno == fn.lineno:
            continue  # `def f(x): return x` on one line: leave it
        header_end = body0.lineno - 1
        # the def header runs from the def line up to the line that ends with ':' before the body
        h_end = fn.lineno - 1
        while h_end < header_end and not lines[h_end].rstrip().endswith(":"):
            h_end += 1
        edits.append((fn.lineno - 1, h_end + 1, head + "\n"))
        # docstring: add Args / Returns shape lines
        if arg_doc or ret_doc:
            bi = indent + "    "
            block = ""
            if arg_doc:
                block += f"\n{bi}Args:\n" + "".join(f"{bi}    {x}\n" for x in arg_doc)
            if ret_doc:
                block += f"\n{bi}Returns:\n" + "".join(f"{bi}    {x}\n" for x in ret_doc)
            if isinstance(body0, ast.Expr) and isinstance(body0.value, ast.Constant) and isinstance(body0.value.value, str):
                last = body0.end_lineno - 1
                q = lines[last].rstrip("\r\n").rstrip()
                quote = '"""' if q.endswith('"""') else "'''" if q.endswith("'''") else None
                if quote is None:
                    continue
                before = q[:-3]
                if before.strip():
                    # text (or a one-line docstring) ends on the closing line: break it, add the block
                    new_last = before + "\n" + block + f"{bi}{quote}\n"
                else:
                    # closing quotes on their own line: the block goes just above them
                    new_last = (block[1:] if lines[last - 1].strip() == "" else block) + f"{bi}{quote}\n"
                edits.append((last, last + 1, new_last))
            else:
                text = block.lstrip("\n")
                edits.append((h_end + 1, h_end + 1, f'{bi}"""' + text[len(bi):] + f'{bi}"""\n'))
    if not edits:
        return src, needs
    for start, end, text in sorted(edits, key=lambda e: e[0], reverse=True):
        lines[start:end] = [text]
    return "".join(lines), needs


def add_imports(src, needs):
    lines = src.splitlines(keepends=True)
    want = []
    if "from __future__ import annotations" not in src:
        want.append("from __future__ import annotations\n")
    typing = sorted(n for n in needs if n in ("ArrayLike", "NDArray"))
    if needs & {"Callable"} and "from collections.abc import Callable" not in src:
        want.append("from collections.abc import Callable\n")
    has_np = any(l.startswith("import numpy as np") for l in lines)
    np_lines = []
    if typing or not has_np:
        if not has_np:
            np_lines.append("import numpy as np\n")
        if typing and "from numpy.typing import" not in src:
            np_lines.append(f"from numpy.typing import {', '.join(typing)}\n")
    # __future__ first, then the existing imports, then ours right after `import numpy as np`
    out = list(lines)
    if np_lines:
        idx = next((i for i, l in enumerate(out) if l.startswith("import numpy as np")), None)
        if idx is None:
            out = np_lines + (["\n"] if out and out[0].strip() else []) + out
        else:
            out[idx + 1 : idx + 1] = [l for l in np_lines if not l.startswith("import numpy")]
    head = [w for w in want if w.startswith("from __future__")]
    rest = [w for w in want if not w.startswith("from __future__")]
    if rest:
        idx = next((i for i, l in enumerate(out) if l.startswith(("import ", "from "))), 0)
        out[idx:idx] = rest
    return "".join(head) + "".join(out)


def task_files(content, only):
    for path in sorted(glob.glob(os.path.join(content, "**", "*.json"), recursive=True)):
        if path.endswith("_examples.json"):
            continue
        data = json.load(open(path, encoding="utf8"))
        if not isinstance(data, dict) or (only and not str(data.get("id", "")).startswith(only)):
            continue
        base = os.path.dirname(path)
        items = list(data.get("tasks", [])) if "tasks" in data and "code" in data else []
        items += (data.get("test") or {}).get("graded_tasks", []) + data.get("graded_tasks", [])
        for t in items:
            yield t["id"], base, t["files"]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    dry = "--dry-run" in sys.argv
    content = os.path.abspath(args[0] if args and args[0] != only else os.path.join(ROOT, "content"))
    changed, failed = 0, []
    for label, base, files in task_files(content, only):
        P = lambda k: os.path.join(base, files[k]) if files.get(k) else None
        starter, solution = P("starter"), P("solution")
        tests = [t for t in (P("tests_visible"), P("tests_hidden")) if t and os.path.exists(t)]
        if not (starter and solution and tests and os.path.exists(starter) and os.path.exists(solution)):
            continue
        src = open(starter, encoding="utf8").read()
        fns = [n.name for n in ast.parse(src).body if isinstance(n, ast.FunctionDef) and not n.name.startswith("_")]
        if not fns:
            continue
        spec = {"solution": solution, "tests": tests, "functions": fns}
        p = subprocess.run([sys.executable, "-c", CHILD, RUNNER_DIR], input=json.dumps(spec), capture_output=True, text=True, timeout=180, encoding="utf8")
        if p.returncode != 0:
            failed.append(f"{label}: {p.stderr[-400:]}")
            continue
        calls = json.loads(p.stdout.strip().splitlines()[-1])
        new, needs = annotate_source(src, calls)
        if new == src:
            continue
        new = add_imports(new, needs)
        try:
            ast.parse(new)
        except SyntaxError as e:
            failed.append(f"{label}: result does not parse: {e}")
            continue
        changed += 1
        if dry:
            print(f"--- {os.path.relpath(starter, content)}\n{new}")
        else:
            with open(starter, "w", encoding="utf8", newline="\n") as fh:
                fh.write(new)
    print(f"annotated={changed} failed={len(failed)}")
    for f in failed:
        print(" FAILED", f)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
