import { test, expect } from "@playwright/test";
import { topics, SUBJECT, LOCALES, L, watchErrors } from "./helpers";

const first = topics().find((t) => t.topic.id === "rd.m1.t1-1") ?? topics()[0];
const paths = [
  "/",
  "/curriculum/",
  `/learn/${SUBJECT}/`,
  `/learn/${SUBJECT}/${first.module}/`,
  `/learn/${SUBJECT}/${first.module}/${first.topic.slug}/`,
  `/learn/${SUBJECT}/${first.module}/project/`,
  `/learn/${SUBJECT}/${first.module}/test/`,
  `/learn/${SUBJECT}/final-exam/`,
  `/learn/${SUBJECT}/diagnostic/`,
  "/playground/",
  "/playground/arm-lab/",
  "/interview/",
  "/progress/",
  "/glossary/",
  "/privacy/",
];

for (const locale of LOCALES)
  for (const p of paths)
    test(`[${locale}] route ${p} renders without console errors`, async ({ page }) => {
      const errors = watchErrors(page);
      const res = await page.goto(L(locale, p));
      expect(res?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
    });

test.describe("locale choice on unprefixed URLs", () => {
  test.use({ locale: "pl-PL" });
  test("root redirects to the browser language (pl-PL → /pl/)", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/pl\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  });
  test("a saved choice wins over the browser language; old URLs keep their path and hash", async ({ page }) => {
    await page.goto("/en/");
    await page.evaluate(() => localStorage.setItem("robot-dojo-locale", "en"));
    await page.goto("/playground/arm-lab/#x=1");
    await expect(page).toHaveURL(/\/en\/playground\/arm-lab\/#x=1$/);
    await page.goto(`/learn/${SUBJECT}/`);
    await expect(page).toHaveURL(new RegExp(`/en/learn/${SUBJECT}/$`));
  });
});

test.describe("English browser", () => {
  test.use({ locale: "en-US" });
  test("root redirects to /en/", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en\/$/);
  });
});

test("unknown URL shows the bilingual 404", async ({ page }) => {
  const res = await page.goto("/no-such-page/");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("Page not found")).toBeVisible();
  await expect(page.getByText("Nie znaleziono strony")).toBeVisible();
});

test("language switcher keeps the page, saves the choice and sets hreflang", async ({ page }) => {
  const lesson = `/learn/${SUBJECT}/${first.module}/${first.topic.slug}/`;
  await page.goto(L("en", lesson));
  await expect(page.locator('link[rel="alternate"][hreflang="pl"]')).toHaveAttribute("href", new RegExp(`/pl${lesson}$`));
  await page.getByTestId("language-switcher").locator('[data-locale="pl"]').click();
  await expect(page).toHaveURL(new RegExp(`/pl${lesson}$`));
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  expect(await page.evaluate(() => localStorage.getItem("robot-dojo-locale"))).toBe("pl");
  // links stay in Polish
  await expect(page.locator('nav[aria-label="Główna nawigacja"] a').first()).toHaveAttribute("href", /^\/pl\//);
  await page.goto("/");
  await expect(page).toHaveURL(/\/pl\/$/);
});

test("curriculum lists 14 subjects, only Robot Dynamics active", async ({ page }) => {
  await page.goto("/en/curriculum/");
  await expect(page.locator("[data-subject]")).toHaveCount(14);
  await expect(page.locator('[data-status="active"]')).toHaveCount(1);
  await expect(page.locator('[data-subject="robot-dynamics"] a')).toHaveAttribute("href", /\/en\/learn\/robot-dynamics/);
});

for (const locale of LOCALES)
  test(`[${locale}] Ctrl+K palette jumps to a lesson with the keyboard`, async ({ page }) => {
    await page.goto(L(locale, "/"));
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    const input = page.getByRole("combobox");
    await expect(input).toBeFocused();
    await input.fill("T1.1");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/${locale}/learn/.*rotation-representations`));
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    await expect(page.getByTestId("command-palette")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("command-palette")).toHaveCount(0);
  });

test("theme choice persists without flash", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/en/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: /dark theme/i }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

for (const locale of LOCALES)
  test(`[${locale}] glossary is searchable`, async ({ page }) => {
    await page.goto(L(locale, "/glossary/"));
    const rows = page.locator("[data-term]");
    const before = await rows.count();
    await page.getByTestId("glossary-search").fill(locale === "pl" ? "jakobian" : "jacobian");
    await expect.poll(() => rows.count()).toBeLessThan(before);
    await expect(rows.first()).toBeVisible();
  });
