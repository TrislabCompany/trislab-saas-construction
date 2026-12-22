import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Every screen of the prototype opens in both languages with no WCAG 2.1 AA violation, in light and in dark, on a
// desktop and on a phone (the two projects of playwright.config.ts). No backend: the data is in src/mocks.

const LANGUAGES = [
  { name: "English", tag: "en-US" },
  { name: "Slovenian", tag: "sl-SI" },
] as const;

const SCREENS = [
  { name: "projects", path: "/projects", heading: { "en-US": "Projects", "sl-SI": "Projekti" } },
  {
    name: "project",
    path: "/projects/zupan-streha",
    heading: { "en-US": "Prenova strehe, Zupanova hiša", "sl-SI": "Prenova strehe, Zupanova hiša" },
  },
  {
    name: "review",
    path: "/projects/zupan-streha/review",
    heading: { "en-US": "Check the bill of quantities", "sl-SI": "Pregled popisa del" },
  },
] as const;

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`)).toEqual([]);
}

for (const language of LANGUAGES) {
  for (const screen of SCREENS) {
    test(`${screen.name} opens in ${language.name} without accessibility violations`, async ({ page }) => {
      await page.goto(`${screen.path}?culture=${language.tag}`);
      await expect(page.getByRole("heading", { level: 1, name: screen.heading[language.tag] })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", language.tag);
      await expectNoViolations(page);
    });
  }
}

test("the review screen has no violations in dark mode", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("tl.theme", "dark"));
  await page.goto("/projects/zupan-streha/review");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("heading", { level: 1, name: "Check the bill of quantities" })).toBeVisible();
  await expectNoViolations(page);
});

test("a quote cannot be created until every flagged line has been looked at", async ({ page }) => {
  await page.goto("/projects/zupan-streha/review");
  const create = page.getByRole("button", { name: "Create the quote" });
  await expect(create).toBeDisabled();
  await expect(page.getByText("3 lines need a look before you can create the quote.")).toBeVisible();

  await page.getByRole("button", { name: "Accept line 2.2" }).click();
  await page.getByRole("button", { name: "Accept line 3.2" }).click();
  await expect(create).toBeDisabled();
  await expect(page.getByText("1 line needs a look before you can create the quote.")).toBeVisible();

  // The line with no price in the price list takes a price by hand.
  const unpriced = page.locator("#line-l8");
  await unpriced.getByLabel("Or enter the unit price, excl. VAT").fill("38,50");
  await unpriced.getByRole("button", { name: "Use this price for line 4.1" }).click();

  await expect(page.getByText("Every line is checked. The quote can be created.")).toBeVisible();
  await expect(create).toBeEnabled();
});

test("the project list narrows by stage and by search, and says when nothing matches", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.getByText("6 projects")).toBeVisible();

  await page.getByRole("button", { name: "Quote sent" }).click();
  await expect(page.getByText("1 project", { exact: true })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search projects" }).fill("zzz");
  await expect(page.getByRole("heading", { name: "No project matches" })).toBeVisible();
  await page.getByRole("button", { name: "Show all projects" }).click();
  await expect(page.getByText("6 projects")).toBeVisible();
});
