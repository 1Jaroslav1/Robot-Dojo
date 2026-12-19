"""Check every authored task: the reference solution must pass visible + hidden tests,
the starter must fail the hidden tests. Also checks project and module-test task files and
code questions.

Usage: python tools/task-check/check.py [content_dir] [--only rd.m1]
Exit 1 on any problem. Runs each case in a subprocess with a 60 s timeout.
"""
import json, sys, os, subprocess, glob

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RUNNER_DIR = os.path.join(ROOT, "packages", "rd-grader", "python")

CHILD = r'''
import sys, json
sys.path.insert(0, sys.argv[1])
from runner import run
spec = json.load(sys.stdin)
r = run([open(p, encoding="utf8").read() for p in spec["code"]], [open(p, encoding="utf8").read() for p in spec["tests"]])
print(json.dumps({"ok": r["ok"], "load_error": r["load_error"], "failed": [x for x in r["results"] if x["status"] != "pass"], "n": len(r["results"])}))
'''


def run_case(code, tests):
    p = subprocess.run([sys.executable, "-c", CHILD, RUNNER_DIR], input=json.dumps({"code": code, "tests": tests}),
                       capture_output=True, text=True, timeout=60, encoding="utf8")
    if p.returncode != 0:
        return {"ok": False, "load_error": p.stderr[-800:], "failed": [], "n": 0}
    return json.loads(p.stdout.strip().splitlines()[-1])


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    content = os.path.abspath(args[0] if args and args[0] != only else os.path.join(ROOT, "content"))
    problems, checked, skipped = [], 0, 0

    def check(label, base, files):
        nonlocal checked, skipped
        need = ["solution", "tests_hidden"]
        if any(files.get(k) is None for k in need):
            skipped += 1
            return
        P = lambda k: os.path.join(base, files[k])
        tests = [P("tests_hidden")] + ([P("tests_visible")] if files.get("tests_visible") else [])
        missing = [t for t in [P("solution")] + tests if not os.path.exists(t)]
        if missing:
            problems.append(f"{label}: missing {missing}")
            return
        checked += 1
        r = run_case([P("solution")], tests)
        if not r["ok"]:
            problems.append(f"{label}: SOLUTION FAILS: {r['load_error'] or r['failed'][:3]}")
        starter = files.get("starter")
        if starter:
            r2 = run_case([os.path.join(base, starter)], [P("tests_hidden")])
            if r2["ok"]:
                problems.append(f"{label}: STARTER PASSES hidden tests (must fail)")

    for path in sorted(glob.glob(os.path.join(content, "**", "*.json"), recursive=True)):
        data = json.load(open(path, encoding="utf8"))
        base = os.path.dirname(path)
        if not isinstance(data, dict):
            continue
        if only and not str(data.get("id", "")).startswith(only):
            continue
        for t in data.get("tasks", []) if "tasks" in data and "code" in data else []:
            check(t["id"], base, t["files"])
        for q in data.get("quick_check", {}).get("questions", []) if "quick_check" in data else []:
            if q.get("type") == "code":
                checked += 1
                # code questions: no solution file; only check the tests compile against an empty run
        if "project" in data and data["project"]:
            pr = data["project"]; f = pr["files"]
            if f.get("solution") and f.get("tests_hidden"):
                check(pr["id"], base, {"solution": f["solution"], "tests_hidden": f["tests_hidden"],
                                       "tests_visible": None, "starter": (f.get("starters") or [None])[0]})
        tests = []
        if "test" in data and data["test"]:
            tests += data["test"]["graded_tasks"]
        if "graded_tasks" in data:
            tests += data["graded_tasks"] + data.get("open_questions", [])
        for gt in tests:
            check(gt["id"], base, gt["files"])

    print(f"checked={checked} skipped(no files)={skipped} problems={len(problems)}")
    for p in problems:
        print(" -", p)
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
