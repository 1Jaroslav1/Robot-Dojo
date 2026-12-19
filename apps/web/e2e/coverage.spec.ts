import { test, expect } from "@playwright/test";
import { topics, SUBJECT, LOCALES, L, watchErrors } from "./helpers";

const labs = ["frame-lab", "arm-lab", "dynamics-lab", "control-lab", "legged-lab", "drone-lab"];
const all = topics();
const modules = [...new Set(all.map((t) => t.module))];

/** Every lab, lesson, project and test page in every locale: renders, right <html lang>, no console errors. */
for (const locale of LOCALES) {
  for (const lab of labs)
    test(`[${locale}] playground ${lab} renders interactive controls without console errors`, async ({ page }) => {
      const errors = watchErrors(page);
      const res = await page.goto(L(locale, `/playground/${lab}/`));
      expect(res?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator('input[type="range"]').first()).toBeVisible({ timeout: 15000 });
      await page.waitForTimeout(1500); // let the simulation run a few frames
      expect(errors).toEqual([]);
    });

  for (const t of all)
    test(`[${locale}] lesson ${t.module}/${t.topic.slug} renders without console errors`, async ({ page }) => {
      const errors = watchErrors(page);
      const res = await page.goto(L(locale, `/learn/${SUBJECT}/${t.module}/${t.topic.slug}/`));
      expect(res?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(800);
      expect(errors).toEqual([]);
    });

  for (const m of modules)
    for (const sub of ["project", "test"])
      test(`[${locale}] ${m}/${sub} renders without console errors`, async ({ page }) => {
        const errors = watchErrors(page);
        const res = await page.goto(L(locale, `/learn/${SUBJECT}/${m}/${sub}/`));
        expect(res?.status()).toBe(200);
        await page.waitForLoadState("networkidle");
        expect(errors).toEqual([]);
      });
}
