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

test("focus moves to the next line to check after a line is accepted", async ({ page }) => {
  await page.goto("/projects/zupan-streha/review");
  await page.getByRole("button", { name: "Accept line 2.2" }).click();
  await expect(page.locator("#line-l7 button").first()).toBeFocused();
});

test("a price that is not a number is explained, and a price in either habit is accepted", async ({ page }) => {
  await page.goto("/projects/zupan-streha/review");
  const unpriced = page.locator("#line-l8");
  const field = unpriced.getByLabel("Or enter the unit price, excl. VAT");
  const use = unpriced.getByRole("button", { name: "Use this price for line 4.1" });

  await field.fill("abc");
  await expect(unpriced.getByText("Enter a price above 0, for example 38,50.")).toBeVisible();
  await expect(use).toBeDisabled();

  await field.fill("1.234,50");
  await expect(unpriced.getByText("Enter a price above 0, for example 38,50.")).toBeHidden();
  await expect(use).toBeEnabled();
  await use.click();
  await expect(unpriced.getByText("€29,628.00")).toBeVisible();
});

test("every control is at least 44 px tall, for a hand with a glove on", async ({ page }) => {
  for (const path of ["/projects", "/projects/zupan-streha", "/projects/zupan-streha/review"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("button, a[href], select, input:not([type=radio]):not([type=checkbox])")]
        .map((element) => ({ element, box: element.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 1 && box.height > 1 && box.height < 43.5)
        .map(({ element, box }) => `${path}: ${element.tagName.toLowerCase()} "${(element.textContent || element.getAttribute("aria-label") || "").trim().slice(0, 40)}" is ${Math.round(box.height)} px`),
    );
    expect(small).toEqual([]);
  }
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
