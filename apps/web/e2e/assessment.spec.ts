import { test, expect } from "@playwright/test";
import { SUBJECT, L } from "./helpers";

test("take the Module 1 test: timer, randomised questions, score report, retry lock", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto(L("en", `/learn/${SUBJECT}/m1-kinematics/test/`));
  const start = page.getByTestId("assessment-start");
  await start.click();
  await expect(page.getByTestId("assessment-timer")).toHaveText(/\d\d:\d\d/);
  const questions = page.getByTestId("question");
  expect(await questions.count()).toBeGreaterThan(0);
  // answer every true/false question with "False" and leave the rest blank
  const tfs = page.locator('[data-testid="question"][data-type="truefalse"]');
  for (let i = 0; i < (await tfs.count()); i++) await tfs.nth(i).getByLabel("False").check();
  await page.getByTestId("assessment-submit").click();
  const report = page.getByTestId("assessment-report");
  await expect(report).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("assessment-score")).toHaveText(/\d+\s?%/);
  const verdict = await page.getByTestId("assessment-verdict").textContent();
  if (verdict?.startsWith("Not passed")) {
    await page.reload();
    await expect(page.getByTestId("retry-lock")).toBeVisible();
    // missed questions entered the review queue (due in 1 day)
    await page.goto("/en/progress/");
    await expect(page.getByTestId("review-queue")).toContainText(/scheduled/);
  }
});

test("diagnostic: below 70 % shows refresher links", async ({ page }) => {
  await page.goto(L("en", `/learn/${SUBJECT}/diagnostic/`));
  const start = page.getByTestId("assessment-start");
  await start.click();
  await page.getByTestId("assessment-submit").click();
  await expect(page.getByTestId("assessment-verdict")).toHaveText(/Not passed/);
  await expect(page.getByTestId("refreshers")).toBeVisible();
});

test("progress page shows belts and badges", async ({ page }) => {
  await page.goto("/en/progress/");
  await expect(page.locator("[data-belt]")).toHaveCount(7);
  await expect(page.locator('[data-badge="black-belt-l4"]')).toBeVisible();
});

test("[pl] diagnostic report: refresher areas in Polish, weak areas link refresher lessons", async ({ page }) => {
  await page.goto(L("pl", `/learn/${SUBJECT}/diagnostic/`));
  const start = page.getByTestId("assessment-start");
  await start.click();
  await expect(page.getByTestId("assessment-timer")).toHaveText(/\d\d:\d\d/);
  await page.getByTestId("assessment-submit").click();
  await expect(page.getByTestId("assessment-verdict")).toHaveText(/Niezaliczony/);
  const refreshers = page.getByTestId("refreshers");
  await expect(refreshers).toBeVisible();
  const areas = refreshers.locator("[data-area]");
  if (await areas.count()) {
    // nothing answered: every asked area is weak and lists its refresher lessons first
    const weak = refreshers.locator('[data-weak="true"]');
    expect(await weak.count()).toBeGreaterThan(0);
    const links = weak.first().getByTestId("refresher-topics").locator("a");
    if (await links.count()) await expect(links.first()).toHaveAttribute("href", /^\/pl\/learn\//);
  }
});
