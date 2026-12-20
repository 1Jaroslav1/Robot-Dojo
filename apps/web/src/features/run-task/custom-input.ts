/**
 * Runs the learner's own input against their code, and against the reference solution for comparison.
 * It is sent to the grader as a one-test file, so it uses the same worker and time limit as the tests.
 */
export const CUSTOM_MARK = "__RD_CUSTOM__";

export interface CustomOutcome {
  /** repr of the last expression, or null when the learner's side raised */
  yours: string | null;
  error: string | null;
  expected: string | null;
  expectedError: string | null;
  /** null when there is nothing to compare: no reference, no trailing expression, or uncomparable values */
  match: boolean | null;
}

const BODY = `
    import ast, contextlib, io, json
    import numpy as np

    def evaluate(namespace):
        namespace.setdefault("np", np)
        np.random.seed(0)
        tree = ast.parse(source, "<your input>")
        last = tree.body.pop() if tree.body and isinstance(tree.body[-1], ast.Expr) else None
        exec(compile(tree, "<your input>", "exec"), namespace)
        if last is None:
            return False, None
        return True, eval(compile(ast.Expression(last.value), "<your input>", "eval"), namespace)

    def same(a, b):
        if a is None or b is None:
            return a is b
        if isinstance(b, dict):
            return isinstance(a, dict) and a.keys() == b.keys() and all(same(a[k], b[k]) for k in b)
        if isinstance(b, (list, tuple)):
            return isinstance(a, (list, tuple, np.ndarray)) and len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
        if isinstance(a, str) or isinstance(b, str):
            return a == b
        x, y = np.asarray(a), np.asarray(b)
        if x.dtype == object or y.dtype == object:
            raise TypeError("cannot compare")
        return x.shape == y.shape and bool(np.allclose(x, y, rtol=1e-6, atol=1e-6, equal_nan=True))

    def describe(e):
        return f"{type(e).__name__}: {e}".rstrip(": ")

    out = {"yours": None, "error": None, "expected": None, "expectedError": None, "match": None}
    mine = theirs = None
    has_value = False
    mine_type = theirs_type = None
    try:
        has_value, mine = evaluate(dict(globals()))
        out["yours"] = repr(mine)[:4000] if has_value else None
    except Exception as e:
        out["error"], mine_type = describe(e), type(e).__name__
    printed = "\\n__RD_CUSTOM__"
    if solution is not None:
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                reference = {"__name__": "reference"}
                exec(compile(solution, "<reference>", "exec"), reference)
                has_expected, theirs = evaluate(reference)
            out["expected"] = repr(theirs)[:4000] if has_expected else None
            if mine_type is not None:
                out["match"] = False
            elif has_expected:
                try:
                    out["match"] = bool(same(mine, theirs))
                except Exception:
                    pass
        except Exception as e:
            out["expectedError"], theirs_type = describe(e), type(e).__name__
            out["match"] = mine_type == theirs_type
    print(printed + json.dumps(out))
`;

export function buildCustomTest(input: string, solution: string | null): string {
  // a JSON string literal is also a valid Python string literal
  const source = JSON.stringify(input);
  const reference = solution === null ? "None" : JSON.stringify(solution);
  return `def test_custom_input():\n    source = ${source}\n    solution = ${reference}${BODY}`;
}

/** Splits the captured stdout into the learner's own prints and the comparison. */
export function parseCustomOutput(stdout: string): { printed: string; outcome: CustomOutcome | null } {
  const at = stdout.lastIndexOf(`\n${CUSTOM_MARK}`);
  if (at < 0) return { printed: stdout, outcome: null };
  try {
    const outcome = JSON.parse(stdout.slice(at + CUSTOM_MARK.length + 1)) as CustomOutcome;
    return { printed: stdout.slice(0, at), outcome };
  } catch {
    return { printed: stdout, outcome: null };
  }
}
