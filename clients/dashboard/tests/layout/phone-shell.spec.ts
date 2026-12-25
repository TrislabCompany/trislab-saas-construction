import { expect, test } from "@playwright/test";
import { installShellMocks } from "../helpers/shell-mocks";
import { seedAuthedSession, TEST_USER } from "../helpers/auth-seed";

test.use({ viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await seedAuthedSession(page, TEST_USER);
  await installShellMocks(page);
});

test("a phone has a bottom bar whose menu opens and leads to a page", async ({ page }) => {
  await page.goto("/");

  const bar = page.getByRole("navigation", { name: "Main pages" });
  await expect(bar).toBeVisible();
  await bar.getByRole("button", { name: "Open navigation menu" }).click();

  const menu = page.getByRole("dialog");
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "Overview" }).click();
  await expect(menu).toBeHidden();
});
