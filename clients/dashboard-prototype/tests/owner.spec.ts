import { test, expect, type Page } from "@playwright/test";

// The owner's whole job, from a new customer to a closed site, walked through the menu as the owner does it (a reload
// would start the example data over). The money of the site is checked after every step that changes it.

test.beforeEach(async ({ isMobile, page }) => {
  test.skip(isMobile, "the walk is done on the desktop layout");
  await page.addInitScript(() => localStorage.setItem("tl.dashboard-prototype.lng", "en-US"));
});

const toast = (page: Page, text: string | RegExp) => expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();

async function goTo(page: Page, section: string, link: string) {
  const nav = page.getByRole("navigation").first();
  const target = nav.getByRole("link", { name: link, exact: true }).first();
  if (!(await target.isVisible())) await nav.getByRole("button", { name: section, exact: true }).click();
  await target.click();
}

const SITE = "Kopalnica, Lipova 7";

async function openSite(page: Page) {
  await goTo(page, "Construction", "Sites");
  await page.getByRole("link", { name: new RegExp(SITE) }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: SITE })).toBeVisible();
}

/** The number under a figure of the site's money block, in euro. */
async function figure(page: Page, label: string): Promise<number> {
  const block = page.getByRole("region", { name: "Income and expenses of the site" });
  // The tile holds its hint, which has amounts of its own, so read the figure itself.
  const tile = block.getByText(label, { exact: true }).first().locator("xpath=ancestor::div[1]");
  const value = /€[\d,]+\.\d\d/.exec((await tile.locator(".tabular-nums").first().textContent()) ?? "")?.[0] ?? "";
  return Number(value.replace(/[€,]/g, ""));
}

const money = async (page: Page) => ({
  expected: await figure(page, "Expected income"),
  income: await figure(page, "Income"),
  spent: await figure(page, "Expenses"),
});

async function number(page: Page, label: string | RegExp, value: string) {
  const field = page.getByLabel(label).first();
  await field.fill(value);
  await field.blur();
}

test("the owner takes a job from a new customer to a closed site", async ({ page }) => {
  test.setTimeout(120_000);

  // 1. The customer.
  await page.goto("/crm/customers/new");
  await page.getByLabel(/^Name/).fill("Družina Test");
  await page.getByLabel("E-mail").fill("test@example.com");
  await page.getByLabel(/^Address/).fill("Lipova ulica 7, Ajdovščina");
  await page.getByRole("button", { name: "Save the customer" }).click();
  await toast(page, "Družina Test is saved.");

  // 2. The quote, from the bill of quantities to the customer's yes.
  await page.getByRole("link", { name: "Start a project for this customer" }).click();
  await page.getByLabel(/Project name/).fill(SITE);
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("link", { name: "Add the bill of quantities" }).click();
  await page.getByRole("button", { name: /Popis del/ }).first().click();
  await page.getByRole("link", { name: "Check the bill of quantities" }).click();
  await page.getByRole("button", { name: "Accept line 2.2" }).click();
  await page.getByRole("button", { name: "Accept line 3.2" }).click();
  await page.getByLabel("Or enter the unit price, excl. VAT").fill("12,50");
  await page.getByRole("button", { name: "Use this price for line 4.1" }).click();
  await page.getByRole("button", { name: "Create the quote" }).click();
  await page.getByRole("button", { name: "Send to the client" }).click();
  await page.getByRole("button", { name: "Send the quote" }).click();
  await page.getByRole("button", { name: "Client accepted" }).click();
  await expect(page.getByText("Accepted", { exact: true }).first()).toBeVisible();

  // 3. The accepted quote made the site. Its expected income is the quote; nothing is in or out yet.
  await page.getByRole("link", { name: "Open the site" }).click();
  await expect(page.getByRole("heading", { level: 1, name: SITE })).toBeVisible();
  await page.getByRole("button", { name: "In progress" }).click();
  const start = await money(page);
  expect(start.expected).toBeGreaterThan(0);
  expect(start).toMatchObject({ income: 0, spent: 0 });

  // 4. The plan.
  await page.getByRole("link", { name: "Schedule: Plan a step for this site" }).click();
  await page.getByLabel(/^What is done/).fill("Rušenje in estrih");
  await page.getByRole("group", { name: "People" }).getByRole("button", { name: /Maja/ }).click();
  await page.getByRole("button", { name: "Save the step" }).click();
  await toast(page, "The step is saved.");
  await expect(page.getByRole("heading", { level: 1, name: SITE })).toBeVisible();

  // 5. A day in the diary: the hours of the crew cost money.
  await page.getByRole("link", { name: "Site diary: Write today" }).click();
  await page.getByLabel(/^Work done/).fill("Odstranjene stare ploščice.");
  await page.getByRole("group", { name: "People on site" }).getByRole("button", { name: /Maja/ }).click();
  await page.getByRole("button", { name: "Save the entry" }).click();
  await openSite(page);
  const afterDiary = await money(page);
  expect(afterDiary.spent).toBeGreaterThan(0);

  // 6. A delivery note counts at once, paid or not.
  await page.getByRole("link", { name: "Delivery notes: Add" }).click();
  await page.getByLabel(/^Note number/).fill("DN-9001");
  await page.getByLabel(/^Supplier/).fill("Gradbeni center Vipava d.o.o.");
  await page.getByLabel("Item 1", { exact: true }).fill("Ploščice");
  await number(page, "Amount without VAT, EUR", "400");
  await page.getByRole("button", { name: "Save the delivery note" }).click();
  await openSite(page);
  const afterDelivery = await money(page);
  expect(afterDelivery.spent).toBeCloseTo(afterDiary.spent + 400, 2);

  // 7. A trip order: kilometres and other costs.
  await page.getByRole("link", { name: "Trip orders: New trip" }).click();
  await page.getByLabel(/^What the trip is for/).fill("Dvig ploščic");
  await page.getByRole("group", { name: /Who goes/ }).getByRole("button", { name: /Maja/ }).click();
  await number(page, "Kilometres, there and back", "100");
  await number(page, "Other costs (tolls, parking), EUR", "7");
  await page.getByRole("button", { name: "Save the trip order" }).click();
  await openSite(page);
  const afterTrip = await money(page);
  expect(afterTrip.spent).toBeCloseTo(afterDelivery.spent + 43 + 7, 2);

  // 8. An extra work: written down, sent, approved on the site, done and billed. Only the approval raises the expected income.
  await page.getByRole("link", { name: "Extra works: New extra work" }).click();
  await page.getByLabel(/^Short name/).fill("Talno gretje");
  await page.getByLabel(/^Why it is needed/).fill("Stranka želi talno gretje.");
  await page.getByLabel("Item 1", { exact: true }).fill("Talno gretje, komplet");
  await number(page, "Price per unit of item 1, EUR", "900");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Talno gretje" })).toBeVisible();
  await page.getByRole("button", { name: "Send to the investor" }).click();
  await openSite(page);
  expect((await money(page)).expected).toBeCloseTo(start.expected, 2);
  await page.getByRole("link", { name: /^Extra works .*waits for approval/ }).click();
  await page.getByRole("link", { name: /Talno gretje/ }).click();
  await page.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("button", { name: "Mark as done" }).click();
  await page.getByRole("button", { name: "Prepare the invoice" }).click();
  await expect(page.getByRole("link", { name: "Open the invoice" })).toBeVisible();
  await page.getByRole("link", { name: "Open the invoice" }).click();
  await expect(page.getByText(/Extra works: DD-\d{4}-\d{3}, Talno gretje/)).toBeVisible();
  await page.getByRole("button", { name: "Send the invoice" }).click();
  await page.getByRole("button", { name: "Mark as paid" }).click();
  await openSite(page);
  const afterExtra = await money(page);
  expect(afterExtra.expected).toBeCloseTo(start.expected + 900, 2);
  expect(afterExtra.income).toBeCloseTo(900, 2);

  // 9. The invoice of the quote, sent and paid.
  await goTo(page, "Finance", "Invoices");
  await page.getByRole("link", { name: "New invoice" }).first().click();
  await expect(page.getByRole("button", { name: "Make the invoice" })).toBeVisible();
  const quote = page.getByRole("combobox", { name: /^Accepted quote/ });
  await quote.selectOption({ label: `${SITE}, Družina Test` });
  await number(page, "Part of the quote, %", "100");
  await page.getByRole("button", { name: "Make the invoice" }).click();
  await page.getByRole("button", { name: "Send the invoice" }).click();
  await page.getByRole("button", { name: "Mark as paid" }).click();

  // 10. Handover: a defect is found, fixed and confirmed; then the site is closed.
  await openSite(page);
  await page.getByRole("button", { name: "Handover" }).click();
  await page.getByRole("link", { name: "Defects: Report" }).click();
  await page.getByLabel(/^What is wrong/).fill("Fuga ob vratih");
  await page.getByRole("button", { name: "Save the defect" }).click();
  await page.getByRole("link", { name: /Fuga ob vratih/ }).click();
  await page.getByRole("combobox", { name: /^State|^Status/ }).selectOption({ label: "Fixed" });
  await page.getByRole("button", { name: "Save the defect" }).click();
  await page.getByRole("button", { name: "Confirm “Fuga ob vratih” as fixed" }).click();
  await toast(page, "The defect is confirmed.");
  await openSite(page);
  await page.getByRole("button", { name: "Closed" }).click();
  const closed = await money(page);
  expect(closed.income).toBeCloseTo(closed.expected, 2);
  expect(closed.spent).toBeCloseTo(afterTrip.spent, 2);
});

test("the investor approves an extra work of their site in the app", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("button", { name: "Open profile menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Sign in with a demo account" }).click();
  await page.getByRole("dialog").getByRole("searchbox").fill("Marija Rejec");
  await page.getByRole("dialog").getByText("Marija Rejec", { exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();

  await goTo(page, "Construction", "Extra works");
  await page.getByRole("link", { name: /Dodatna izolacija podstrešnega venca/ }).click();
  await expect(page.getByText("€1,608.00").first()).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  await toast(page, "The extra work is approved.");
  await expect(page.getByText(/Approved by Marija Rejec on .*in the app/)).toBeVisible();
  // Approved is final for the investor: nothing to edit, finish or bill.
  for (const action of ["Approve", "Mark as done", "Prepare the invoice"]) await expect(page.getByRole("button", { name: action })).toHaveCount(0);
});
