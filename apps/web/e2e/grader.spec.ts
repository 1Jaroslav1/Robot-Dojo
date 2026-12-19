import { test, expect } from "@playwright/test";

/** Exercises the real Pyodide worker + runner.py, independent of authored content. */
test("grader runs Python with numpy, reports per-test results and enforces the 10 s limit", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("/en/playground/");
  // touching any page that uses useGrader creates the shared grader; force-create it via a lesson
  await page.goto("/en/learn/robot-dynamics/m1-kinematics/rotation-representations/");
  await page.waitForFunction(() => "__robotDojoGrader" in window || document.readyState === "complete");
  await page.waitForFunction(() => (window as unknown as { __robotDojoGrader?: unknown }).__robotDojoGrader ?? null, null, { timeout: 15_000 });
  const result = await page.evaluate(async () => {
    const g = (window as unknown as { __robotDojoGrader: { run: (l: string[], t: string[]) => Promise<{ ok: boolean; results: { name: string; status: string }[]; stdout: string }> } }).__robotDojoGrader;
    const learner = "import numpy as np\ndef rz(a):\n    c, s = np.cos(a), np.sin(a)\n    return np.array([[c,-s,0],[s,c,0],[0,0,1]])\nprint('hi')";
    const tests = "def test_rz90():\n    close(rz(np.pi/2) @ np.array([1,0,0]), [0,1,0], 1e-12)\ndef test_wrong():\n    assert rz(0)[0,0] == 2, 'expected 2'\n";
    return g.run([learner], [tests]);
  });
  expect(result.results.map((r) => [r.name, r.status])).toEqual([
    ["test_rz90", "pass"],
    ["test_wrong", "fail"],
  ]);
  expect(result.ok).toBe(false);
  expect(result.stdout).toContain("hi");

  const timed = await page.evaluate(async () => {
    const g = (window as unknown as { __robotDojoGrader: { run: (l: string[], t: string[]) => Promise<{ timedOut?: boolean }> } }).__robotDojoGrader;
    return g.run(["while True:\n    pass"], []);
  });
  expect(timed.timedOut).toBe(true);

  const after = await page.evaluate(async () => {
    const g = (window as unknown as { __robotDojoGrader: { run: (l: string[], t: string[]) => Promise<{ ok: boolean }> } }).__robotDojoGrader;
    return g.run(["x = 1"], ["def test_x():\n    assert x == 1\n"]);
  });
  expect(after.ok).toBe(true);
});
