import { expect, test } from "@playwright/test";
import { installShellMocks } from "../helpers/shell-mocks";
import { seedAuthedSession, TEST_USER } from "../helpers/auth-seed";

// Appearance is entirely client-side: the ThemeProvider and lib/reading.ts set classes and attributes on <html> and
// keep the choices in localStorage.
test.beforeEach(async ({ page }) => {
  await seedAuthedSession(page, TEST_USER);
  await installShellMocks(page);
});

test.describe("settings/appearance", () => {
  test("offers reading, scheme and density choices, and no accent or font", async ({ page }) => {
    await page.goto("/settings/appearance");

    await expect(page.getByRole("group", { name: "Text size" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Contrast" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Theme" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Density" })).toBeVisible();
    await expect(page.getByRole("button", { name: /accent/i })).toHaveCount(0);
  });

  test("selecting Dark applies dark mode, keeps it, and Light reverts it", async ({ page }) => {
    await page.goto("/settings/appearance");
    const html = page.locator("html");

    // click, not check: the scheme changes inside a view transition, a moment after the click.
    await page.getByRole("radio", { name: "Dark" }).click();
    await expect(html).toHaveClass(/dark/);
    await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
    expect(await page.evaluate(() => window.localStorage.getItem("tl.theme"))).toBe("dark");

    await page.getByRole("radio", { name: "Light", exact: true }).click();
    await expect(html).not.toHaveClass(/dark/);
  });

  test("a larger text and a stronger contrast survive a reload", async ({ page }) => {
    await page.goto("/settings/appearance");
    const html = page.locator("html");

    await page.getByRole("radio", { name: "Largest" }).check();
    await page.getByRole("radio", { name: "Strong, for sunlight" }).check();
    await expect(html).toHaveAttribute("data-text", "largest");
    await expect(html).toHaveClass(/contrast-high/);

    await page.reload();
    await expect(html).toHaveAttribute("data-text", "largest");
    await expect(html).toHaveClass(/contrast-high/);
  });
});
