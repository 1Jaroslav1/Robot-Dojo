import { test, expect } from "@playwright/test";
import { topics, LOCALES, L, watchErrors } from "./helpers";

const ID = "robot-learning-vla-and-jepa";
const all = topics(ID);
const modules = [...new Set(all.map((t) => t.module))];
/** One lesson per module, so that every module's data is rendered at least once. */
const lessons = modules.map((m) => all.find((t) => t.module === m)!);

const pages = [
  `/learn/${ID}/`,
  `/learn/${ID}/diagnostic/`,
  `/learn/${ID}/final-exam/`,
  ...modules.map((m) => `/learn/${ID}/${m}/`),
  ...modules.map((m) => `/learn/${ID}/${m}/test/`),
  ...modules.slice(1).map((m) => `/learn/${ID}/${m}/project/`),
  ...lessons.map((t) => `/learn/${ID}/${t.module}/${t.topic.slug}/`),
];

/** The second subject: its pages render in every locale, also while lessons and tasks are not written yet. */
for (const locale of LOCALES) {
  test(`[${locale}] robot learning pages render without console errors`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    for (const path of pages) {
      const res = await page.goto(L(locale, path));
      expect(res?.status(), path).toBe(200);
      await expect(page.locator("main h1").first(), path).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(errors, path).toEqual([]);
    }
  });

  test(`[${locale}] curriculum links to robot learning`, async ({ page }) => {
    await page.goto(L(locale, "/curriculum/"));
    await expect(page.locator(`[data-subject="${ID}"] a`)).toHaveAttribute("href", new RegExp(`/${locale}/learn/${ID}`));
  });
}
