import { test, expect } from "@playwright/test";

// The app on a phone's home screen: it can be installed, and it opens where there is no signal.
test.use({ serviceWorkers: "allow" });

test("the app has what a phone needs to install it", async ({ page, request }) => {
  await page.goto("/overview");
  const href = await page.locator("link[rel='manifest']").getAttribute("href");
  const manifest = (await (await request.get(href ?? "")).json()) as { display: string; start_url: string; icons: { src: string; sizes: string; purpose?: string }[] };
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBeTruthy();
  for (const size of ["192x192", "512x512"]) expect(manifest.icons.some((icon) => icon.sizes === size), size).toBe(true);
  expect(manifest.icons.some((icon) => icon.purpose?.includes("maskable"))).toBe(true);
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
});

test("without a connection the app opens, in the person's language, and says so", async ({ page, context }) => {
  await page.goto("/overview?culture=de-DE");
  await expect(page.getByRole("heading", { level: 1, name: "Übersicht" })).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  await context.setOffline(true);
  await page.goto("/construction/sites");
  await expect(page.getByRole("heading", { level: 1, name: "Baustellen" })).toBeVisible();
  await expect(page.getByText(/Keine Verbindung/)).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText(/Keine Verbindung/)).toHaveCount(0);
});
