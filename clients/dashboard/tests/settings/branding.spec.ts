import { expect, test, type Page } from "@playwright/test";
import { installShellMocks } from "../helpers/shell-mocks";
import { mockJsonResponse, mockProblemDetails } from "../helpers/api-mocks";
import { seedAuthedSession, TEST_USER } from "../helpers/auth-seed";

// A full TenantThemeDto the GET /theme mock returns. Palette values are the
// framework light/dark defaults; typography + layout are inert here (the
// editor omits them) but must be present so the DTO round-trips.
const THEME = {
  lightPalette: {
    primary: "#2563EB", secondary: "#0F172A", tertiary: "#6366F1",
    background: "#F8FAFC", surface: "#FFFFFF", error: "#DC2626",
    warning: "#F59E0B", success: "#16A34A", info: "#0284C7",
  },
  darkPalette: {
    primary: "#38BDF8", secondary: "#94A3B8", tertiary: "#818CF8",
    background: "#0B1220", surface: "#111827", error: "#F87171",
    warning: "#FBBF24", success: "#22C55E", info: "#38BDF8",
  },
  brandAssets: { logoUrl: null, logoDarkUrl: null, faviconUrl: null },
  typography: { fontFamily: "Inter", headingFontFamily: "Inter", fontSizeBase: 16, lineHeightBase: 1.5 },
  layout: { borderRadius: "0.5rem", defaultElevation: 1 },
  isDefault: true,
} as const;

/** Grant the branding permissions the tab + endpoints gate on. */
async function grantBrandingPerms(page: Page) {
  await mockJsonResponse(page, "**/api/v1/identity/permissions", [
    "Permissions.Tenants.ViewTheme",
    "Permissions.Tenants.UpdateTheme",
  ]);
}

test.beforeEach(async ({ page }) => {
  await seedAuthedSession(page, TEST_USER);
  await installShellMocks(page);
});

test.describe("settings/branding — tenant theme editor", () => {
  test("renders the editor and saves an edited palette via PUT", async ({ page }) => {
    await grantBrandingPerms(page);
    await mockJsonResponse(page, "**/api/v1/tenants/theme", THEME);

    // Capture the PUT body while answering it 204.
    let putBody: unknown = null;
    await page.route("**/api/v1/tenants/theme", async (route) => {
      if (route.request().method() !== "PUT") return route.fallback();
      putBody = route.request().postDataJSON();
      await route.fulfill({ status: 204, body: "" });
    });

    await page.goto("/settings/branding");

    await expect(page.getByRole("heading", { name: "Name and logo" })).toBeVisible();

    // One colour: the app works the others out. Editing it enables Save.
    await expect(page.getByRole("button", { name: "Save branding" })).toBeDisabled();
    await page.getByLabel("Colour code").fill("#123ABC");

    await page.getByRole("button", { name: "Save branding" }).click();

    await expect(page.getByText("Branding saved")).toBeVisible();
    expect(putBody).not.toBeNull();
    expect((putBody as { lightPalette: { primary: string } }).lightPalette.primary).toBe("#123ABC");
  });

  test("a firm on the default look that saves only a name keeps the product's colour", async ({ page }) => {
    await grantBrandingPerms(page);
    await mockJsonResponse(page, "**/api/v1/tenants/theme", THEME);

    let putBody: unknown = null;
    await page.route("**/api/v1/tenants/theme", async (route) => {
      if (route.request().method() !== "PUT") return route.fallback();
      putBody = route.request().postDataJSON();
      await route.fulfill({ status: 204, body: "" });
    });

    await page.goto("/settings/branding");
    await page.locator("#brand-name").fill("Gradnje Example");
    await page.getByRole("button", { name: "Save branding" }).click();

    await expect(page.getByText("Branding saved")).toBeVisible();
    expect(putBody).toMatchObject({
      lightPalette: { primary: "#005387" },
      typography: { fontFamily: "Atkinson Hyperlegible Next" },
      layout: { borderRadius: "8px" },
      brandAssets: { displayName: "Gradnje Example" },
    });
  });

  test("the app takes the colour a firm saved", async ({ page }) => {
    await mockJsonResponse(page, "**/api/v1/tenants/theme", {
      ...THEME,
      lightPalette: { ...THEME.lightPalette, primary: "#8a1538" },
      isDefault: false,
    });

    await page.goto("/");

    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--tenant-primary").trim()))
      .toBe("#8a1538");
  });

  test("reset posts to /theme/reset", async ({ page }) => {
    await grantBrandingPerms(page);
    await mockJsonResponse(page, "**/api/v1/tenants/theme", THEME);

    let resetCalled = false;
    await page.route("**/api/v1/tenants/theme/reset", async (route) => {
      resetCalled = true;
      await route.fulfill({ status: 204, body: "" });
    });

    await page.goto("/settings/branding");
    // The saved theme is the default here, so there is something to reset only after a change.
    await page.getByLabel("Colour code").fill("#123ABC");
    await page.getByRole("button", { name: "Reset to defaults" }).click();

    await expect(page.getByText("Branding reset to defaults")).toBeVisible();
    expect(resetCalled).toBe(true);
  });

  test("hides the Branding tab for users without UpdateTheme", async ({ page }) => {
    // Default permissions ([]) — no re-mock. Land on another settings tab.
    await page.goto("/settings/profile");

    await expect(page.getByRole("link", { name: /Profile/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Branding/ })).toHaveCount(0);
  });

  test("shows an error toast and keeps the draft when PUT is rejected 403", async ({ page }) => {
    await grantBrandingPerms(page);
    await mockJsonResponse(page, "**/api/v1/tenants/theme", THEME);
    // 403 only on the PUT; GET must still succeed so the editor renders.
    await page.route("**/api/v1/tenants/theme", async (route) => {
      if (route.request().method() !== "PUT") return route.fallback();
      await route.fulfill({
        status: 403,
        headers: { "Content-Type": "application/problem+json" },
        body: JSON.stringify({
          type: "https://httpstatuses.io/403",
          title: "Forbidden",
          status: 403,
          detail: "You lack permission to update the theme.",
        }),
      });
    });

    await page.goto("/settings/branding");
    await page.getByLabel("Colour code").fill("#123ABC");
    await page.getByRole("button", { name: "Save branding" }).click();

    await expect(page.getByText("Save failed")).toBeVisible();
    // Draft preserved — the edited value is still in the input.
    await expect(page.getByLabel("Colour code")).toHaveValue("#123ABC");
  });

  test("shows an error band when the theme fails to load", async ({ page }) => {
    await grantBrandingPerms(page);
    await mockProblemDetails(page, "**/api/v1/tenants/theme", 500, {
      title: "Server error",
      detail: "Could not load theme.",
    });

    await page.goto("/settings/branding");

    // The GET retries twice (query-client retry policy) before the error state
    // lands, so allow past the default 5s window.
    await expect(page.getByText(/Failure/)).toBeVisible({ timeout: 12_000 });
    await expect(page.getByText("Could not load theme.")).toBeVisible();
  });
});
