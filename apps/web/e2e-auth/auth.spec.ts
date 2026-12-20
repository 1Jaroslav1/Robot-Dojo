/** Accounts against the Firebase emulators. The addresses and passwords below exist only there. */
import { test, expect, type Page } from "@playwright/test";

const PROJECT = "demo-robot-dojo";
const AUTH = "http://127.0.0.1:9099";
const FIRESTORE = "http://127.0.0.1:8080";
const EMAIL = "learner@example.test";
const PASSWORD = "emulator-only-password";
const KEY = "robot-dojo-progress";

test.beforeEach(async ({ request }) => {
  await request.delete(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`);
  await request.delete(`${FIRESTORE}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`);
});

const passedTasks = (page: Page) =>
  page.evaluate((key) => Object.keys((JSON.parse(localStorage.getItem(key) ?? "{}") as { state?: { tasks?: object } }).state?.tasks ?? {}), KEY);

async function open(page: Page) {
  await page.getByTestId("account-button").click();
  await expect(page.getByTestId("account-dialog")).toBeVisible();
}

test("progress follows the learner to a clean browser and is deleted with the account", async ({ page, browser, request }) => {
  // progress made before there is an account
  await page.goto("/en/");
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ state: { tasks: { "e2e.task": { passed: true, failedSubmits: 0, at: 1 } } }, version: 1 })), KEY);
  await page.reload();

  await open(page);
  await page.getByTestId("to-create").click();
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByTestId("submit-email").click();
  await expect(page.getByTestId("verify-notice")).toBeVisible();

  // open the link from the verification email
  const codes = (await (await request.get(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()) as { oobCodes: { oobLink: string }[] };
  await request.get(codes.oobCodes[0].oobLink);
  await page.getByTestId("verified").click();
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-status", "saved");

  await page.getByTestId("sign-out").click();
  await expect(page.getByTestId("account-button")).toHaveText("Sign in");
  expect(await passedTasks(page)).toEqual([]);

  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto("/en/");
  await open(other);
  await other.getByLabel("Email").fill(EMAIL);
  await other.getByLabel("Password").fill(PASSWORD);
  await other.getByTestId("submit-email").click();
  await expect(other.getByTestId("sync-status")).toHaveAttribute("data-status", "saved");
  expect(await passedTasks(other)).toEqual(["e2e.task"]);

  await other.getByTestId("delete-account").click();
  await other.getByLabel("Password").fill(PASSWORD);
  await other.getByTestId("confirm-delete-account").click();
  await expect(other.getByTestId("account-button")).toHaveText("Sign in");
  expect(await passedTasks(other)).toEqual([]);
  await context.close();
});

test("a wrong password shows an error", async ({ page }) => {
  await page.goto("/pl/");
  await open(page);
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Hasło").fill("not-the-password");
  await page.getByTestId("submit-email").click();
  await expect(page.getByText("Błędny adres e-mail lub hasło.")).toBeVisible();
});

test("Google sign-in saves to the account", async ({ page }) => {
  await page.goto("/en/");
  await open(page);
  const popup = page.waitForEvent("popup");
  await page.getByTestId("google-sign-in").click();
  const google = await popup;
  // the emulator's own account chooser; its scripts attach after the markup, so retry until the form opens
  await expect(async () => {
    await google.locator("#add-account-button").click();
    await expect(google.locator("#autogen-button")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await google.locator("#autogen-button").click();
  await google.getByRole("button", { name: /sign in with google/i }).click();
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-status", "saved");
});

for (const locale of ["en", "pl"])
  test(`[${locale}] the header with the account button fits a narrow screen`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(`/${locale}/`);
    await expect(page.getByTestId("account-button")).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId("language-switcher")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("header nav a").first()).toBeInViewport({ ratio: 1 });
    await expect(page.locator("header button").last()).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: `test-results/header-${locale}.png` });
  });
