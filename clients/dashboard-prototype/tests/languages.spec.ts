import { test, expect } from "@playwright/test";

// The six languages. English and Slovenian are walked screen by screen in screens.spec.ts; here the other four open the
// pages that a person on a site uses most, with their own words, dates and numbers, and with no text left out.
const LANGUAGES = [
  { tag: "sr-Latn-RS", overview: "Pregled", sites: "Gradilišta", hours: "Sati", add: "Dodaj" },
  { tag: "hr-HR", overview: "Pregled", sites: "Gradilišta", hours: "Sati", add: "Dodaj" },
  { tag: "it-IT", overview: "Panoramica", sites: "Cantieri", hours: "Ore", add: "Aggiungi" },
  { tag: "de-DE", overview: "Übersicht", sites: "Baustellen", hours: "Stunden", add: "Neu" },
] as const;

for (const language of LANGUAGES) {
  test(`the app speaks ${language.tag}`, async ({ page, isMobile }) => {
    const missing: string[] = [];
    page.on("console", (message) => {
      if (/missing key/i.test(message.text())) missing.push(message.text());
    });
    for (const [path, heading] of [
      ["/overview", language.overview],
      ["/construction/sites", language.sites],
      ["/hrm/hours", language.hours],
    ] as const) {
      await page.goto(`${path}?culture=${language.tag}`);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", language.tag);
    }
    if (isMobile) await expect(page.locator("[data-bottom-nav]").getByRole("button", { name: language.add })).toBeVisible();
    expect(missing).toEqual([]);
  });
}
