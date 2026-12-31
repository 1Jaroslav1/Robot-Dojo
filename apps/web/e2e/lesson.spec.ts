import { test, expect } from "@playwright/test";
import { firstAuthoredTask, topics, SUBJECT, L, LOCALES, watchErrors, moduleZero } from "./helpers";

const t11 = topics().find((t) => t.topic.id === "rd.m1.t1-1") ?? topics()[0];
const lessonUrl = L("en", `/learn/${SUBJECT}/${t11.module}/${t11.topic.slug}/`);
const lessonUrlPl = L("pl", `/learn/${SUBJECT}/${t11.module}/${t11.topic.slug}/`);

test("lesson page follows the C.3 template", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(lessonUrl);
  const headings = await page.locator("main h2").allTextContents();
  const order = ["Why it matters", "Concept", "Interactive widget", "Worked example", "Quick check", "Tasks", "Acceptance criteria", "Further reading"];
  expect(headings.filter((h) => order.includes(h))).toEqual(order);
  await expect(page.getByTestId("lesson-header")).toContainText(t11.topic.id === "rd.m1.t1-1" ? "Rotation representations" : "");
  await expect(page.getByTestId("task")).toHaveCount(4);
  await expect(page.getByTestId("lesson-widget").getByTestId("lab")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("move a slider in the lesson widget", async ({ page }) => {
  await page.goto(lessonUrl);
  const widget = page.getByTestId("lesson-widget");
  await expect(widget.getByTestId("lab")).toBeVisible();
  await page.waitForTimeout(500);
  const slider = widget.locator('input[type="range"]').first();
  const before = await slider.inputValue();
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(slider).not.toHaveValue(before);
  // the widget: acceptance criterion ticks after interaction
  const widgetAc = page.locator('[data-testid="ac-item"]', { hasText: "" }).filter({ has: page.locator("text=widget") });
  if ((await widgetAc.count()) > 0) await expect(widgetAc.first().locator("text=✓ widget")).toBeVisible();
});

test("answer a quick check (retry, then correct, explanation shown)", async ({ page }) => {
  await page.goto(lessonUrl);
  const qc = page.getByTestId("quick-check");
  const tf = qc.locator('[data-type="truefalse"]').first();
  // T1.1 q3: Euler-angle rates equal the angular velocity -> false
  await tf.getByLabel("True").check();
  await tf.getByRole("button", { name: /check/i }).click();
  await expect(tf.getByRole("status")).toHaveText(/not quite/i);
  await tf.getByLabel("False").check();
  await tf.getByRole("button", { name: /check/i }).click();
  await expect(tf.getByRole("status")).toHaveText("Correct");
  await expect(tf.getByTestId("explanation")).toBeVisible();

  const numeric = qc.locator('[data-qid="rd.m1.t1-1.q1"]');
  if (await numeric.count()) {
    const inputs = numeric.locator("input");
    for (const [i, v] of ["sqrt(2)/2", "0", "0", "0.7071"].entries()) await inputs.nth(i).fill(v);
    await numeric.getByRole("button", { name: /check/i }).click();
    await expect(numeric.getByRole("status")).toHaveText("Correct");
  }
  // the answer is persisted: reload shows "done", the chosen answer and its feedback
  await page.reload();
  const tfAfter = page.getByTestId("quick-check").locator('[data-type="truefalse"]').first();
  await expect(tfAfter.getByText("done")).toBeVisible();
  await expect(tfAfter.getByLabel("False")).toBeChecked();
  await expect(tfAfter.getByRole("status")).toHaveText("Correct");
  if (await numeric.count()) await expect(page.locator('[data-qid="rd.m1.t1-1.q1"] input').first()).toHaveValue("sqrt(2)/2");
});

test("task code survives a reload", async ({ page }) => {
  const task = firstAuthoredTask();
  await page.goto(task!.url);
  const card = page.locator(`[data-task-id="${task!.taskId}"]`);
  const editor = card.locator(".cm-content");
  await editor.click();
  // at the top: CodeMirror renders only the visible lines of a long starter
  await page.keyboard.press("ControlOrMeta+Home");
  await page.keyboard.type("# my saved draft\n");
  await expect(editor).toContainText("# my saved draft");
  await page.reload();
  await expect(page.locator(`[data-task-id="${task!.taskId}"] .cm-content`)).toContainText("# my saved draft");
});

test("submit a task (Pyodide)", async ({ page }) => {
  test.setTimeout(240_000);
  const task = firstAuthoredTask();
  await page.goto(task!.url);
  const card = page.locator(`[data-task-id="${task!.taskId}"]`);
  await expect(card).toHaveAttribute("data-available", "true");
  await card.getByTestId("task-submit").click();
  await expect(card.getByTestId("test-results")).toBeVisible({ timeout: 200_000 });
  await expect(card.getByTestId("test-result").first()).toBeVisible();
});

test("Polish lesson: C.3 sections in Polish, widget between Koncepcja and Przykład obliczeniowy", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(lessonUrlPl);
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  const headings = await page.locator("main h2").allTextContents();
  const order = ["Dlaczego to ważne", "Koncepcja", "Widżet interaktywny", "Przykład obliczeniowy", "Szybki sprawdzian", "Zadania", "Kryteria akceptacji", "Dalsza lektura"];
  expect(headings.filter((h) => order.includes(h))).toEqual(order);
  // the Polish lesson text was split into its sections (not all in "Dlaczego to ważne")
  const hasPl = (await page.getByTestId("not-translated").filter({ hasText: "lekcji" }).count()) === 0;
  if (hasPl) {
    await expect(page.locator("#concept .prose-rd")).not.toBeEmpty();
    await expect(page.locator("#worked-example .prose-rd")).not.toBeEmpty();
  }
  await expect(page.locator("#widget").getByTestId("lab")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("Polish quick check works (Prawda/Fałsz, Sprawdź, decimal comma)", async ({ page }) => {
  await page.goto(lessonUrlPl);
  const qc = page.getByTestId("quick-check");
  const tf = qc.locator('[data-type="truefalse"]').first();
  await tf.getByLabel("Prawda").check();
  await tf.getByRole("button", { name: /sprawdź/i }).click();
  await expect(tf.getByRole("status")).toHaveText(/niezupełnie/i);
  await tf.getByLabel("Fałsz").check();
  await tf.getByRole("button", { name: /sprawdź/i }).click();
  await expect(tf.getByRole("status")).toHaveText("Dobrze");
  await expect(tf.getByTestId("explanation")).toContainText("Odpowiedź:");

  const numeric = qc.locator('[data-qid="rd.m1.t1-1.q1"]');
  if (await numeric.count()) {
    const inputs = numeric.locator("input");
    for (const [i, v] of ["sqrt(2)/2", "0", "0", "0,7071"].entries()) await inputs.nth(i).fill(v);
    await numeric.getByRole("button", { name: /sprawdź/i }).click();
    await expect(numeric.getByRole("status")).toHaveText("Dobrze");
  }
});

test("Module 0 page lists the diagnostic, refresher lessons, test and project", async ({ page }) => {
  const m0 = moduleZero();
  for (const locale of ["en", "pl"] as const) {
    const errors = watchErrors(page);
    await page.goto(L(locale, `/learn/${SUBJECT}/${m0!.slug}/`));
    await expect(page.getByTestId("module-diagnostic")).toBeVisible();
    if (m0!.topics.length) await expect(page.getByTestId("topic-list").locator("li")).toHaveCount(m0!.topics.length);
    if (m0!.test) await expect(page.getByTestId("module-test-link")).toBeVisible();
    if (m0!.project) await expect(page.getByTestId("module-project-link")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  }
});

const t02 = topics().find((t) => t.topic.id === "rd.m0.t0-2");
for (const locale of LOCALES)
  test(`[${locale}] T0.2 concept has interactive matrix figures (product, determinant, inverse)`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(L(locale, `/learn/${SUBJECT}/${t02!.module}/${t02!.topic.slug}/`));
    const figures = page.locator("#concept").getByTestId("inline-lab");
    await expect(figures).toHaveCount(3);
    for (const [i, mode] of ["product", "determinant", "inverse"].entries()) {
      await expect(figures.nth(i).locator(`[data-lab="matrix-lab"][data-mode="${mode}"]`)).toBeVisible({ timeout: 15000 });
      await expect(figures.nth(i).locator("canvas")).toBeVisible();
    }
    // the determinant follows the sliders: A = [[1.5, 0.5], [0.5, 1]] has det 1.25; A11 = 0.5 makes it 0.25
    const det = figures.nth(1);
    await expect(det).toContainText("1,25".replace(",", locale === "pl" ? "," : "."));
    await det.getByRole("textbox", { name: /A₁₁/ }).fill("0.5");
    await det.getByRole("textbox", { name: /A₁₁/ }).blur();
    await expect(det).toContainText(locale === "pl" ? "0,250" : "0.250");
    // Share answers next to the toolbar, and Export CSV downloads the numbers on screen
    await det.getByRole("button", { name: /^(Share|Udostępnij)$/ }).click();
    await expect(det.locator("section > div.border-b")).toBeVisible();
    const download = page.waitForEvent("download");
    await det.getByRole("button", { name: /^(Export CSV|Eksport CSV)$/ }).click();
    expect((await download).suggestedFilename()).toBe("matrix-lab-determinant.csv");
    expect(errors).toEqual([]);
  });

const t01 = topics().find((t) => t.topic.id === "rd.m0.t0-1");
for (const locale of LOCALES)
  test(`[${locale}] T0.1 concept has interactive vector figures (dot, cross, skew, robotics uses)`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(L(locale, `/learn/${SUBJECT}/${t01!.module}/${t01!.topic.slug}/`));
    const figures = page.locator("#concept").getByTestId("inline-lab");
    await expect(figures).toHaveCount(4);
    for (const [i, mode] of ["dot", "cross", "skew", "velocity"].entries()) {
      await expect(figures.nth(i).locator(`[data-lab="vector-lab"][data-mode="${mode}"]`)).toBeVisible({ timeout: 15000 });
      await expect(figures.nth(i).locator("canvas")).toBeVisible();
    }
    // the dot product follows the sliders: make b perpendicular to a = (1, 2, 2) -> a · b = 0
    const dot = figures.nth(0);
    const box = (name: RegExp) => dot.getByRole("textbox", { name });
    for (const [axis, v] of [["x", "2"], ["y", "-1"], ["z", "0"]] as const) {
      const input = box(new RegExp(`(Vector b|Wektor b): ${axis}`));
      await input.fill(v);
      await input.press("Enter");
    }
    await expect(dot.getByText(/a ⟂ b/)).toBeVisible();
    // every coding task shows a complete example input and output
    const l1 = page.locator('[data-task-id="rd.m0.t0-1.L1"]');
    await expect(l1.getByTestId("task-examples")).toBeVisible();
    await expect(l1.locator('[data-function="cross"]').getByTestId("task-example-input")).toHaveText("cross(np.array([1.0, 2.0, 2.0]), np.array([2.0, 0.0, 1.0]))");
    await expect(l1.locator('[data-function="cross"]').getByTestId("task-example-output")).toHaveText("np.array([2.0, 3.0, -4.0])");
    // the robotics figure has the velocity, torque and Jacobian tabs
    await figures.nth(3).getByRole("tab", { name: /τ = r × F/ }).click();
    await expect(figures.nth(3).locator('[data-mode="torque"]')).toBeVisible();
    expect(errors).toEqual([]);
  });

test("run your own test cases, one and all (Pyodide)", async ({ page }) => {
  test.setTimeout(240_000);
  const task = firstAuthoredTask();
  await page.goto(task!.url);
  const panel = page.locator(`[data-task-id="${task!.taskId}"]`).getByTestId("custom-run");
  const tabs = panel.getByRole("tab");
  const count = await tabs.count();
  const first = panel.getByRole("textbox").first();
  await first.fill("print('seen') or np.array([1.0, 0.0, 0.0])");
  await panel.getByTestId("custom-submit").click();
  // the starter is not implemented yet, so its function cannot match the reference
  await expect(panel.getByTestId("custom-verdict")).toHaveAttribute("data-match", "false", { timeout: 200_000 });
  await expect(panel.getByTestId("custom-expected")).toBeVisible();
  await expect(panel).toContainText("seen");

  await panel.getByTestId("case-add").click();
  await expect(tabs).toHaveCount(count + 1);
  await panel.getByTestId("custom-run-all").click();
  await expect(panel.getByTestId("custom-summary")).toContainText(`/${count + 1}`, { timeout: 120_000 });

  await panel.getByTestId("case-remove").click();
  await expect(tabs).toHaveCount(count);
});
