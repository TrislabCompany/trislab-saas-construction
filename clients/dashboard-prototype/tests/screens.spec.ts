import { test, expect, type Page } from "@playwright/test";

// Every screen of the prototype opens: its heading shows, no exception is uncaught and nothing is written with
// console.error, which also covers a call that src/prototype/mock-api.ts has no answer for. Only opening is checked:
// the data is an example and ships nowhere. A screen's flows and accessibility are tested in the real dashboard, by
// whoever moves it there (docs/prototypes.md).

const SCREENS: { name: string; path: string; heading: string }[] = [
  { name: "overview", path: "/overview", heading: "Overview" },
  { name: "customers", path: "/crm/customers", heading: "Customers" },
  { name: "dealers", path: "/crm/merchants", heading: "Dealers" },
  { name: "projects", path: "/quotes/projects", heading: "Projects" },
  { name: "project", path: "/quotes/projects/zupan-streha", heading: "Prenova strehe, Zupanova hiša" },
  { name: "review", path: "/quotes/projects/zupan-streha/review", heading: "Check the bill of quantities" },
  { name: "quote", path: "/quotes/projects/dolina-igrisce/quote", heading: "Quote, version 1" },
  { name: "price list", path: "/quotes/prices", heading: "Price list" },
  { name: "sites", path: "/construction/sites", heading: "Construction sites" },
  { name: "diary", path: "/construction/diary", heading: "Site diary" },
  { name: "delivery notes", path: "/construction/deliveries", heading: "Delivery notes" },
  { name: "defects", path: "/construction/defects", heading: "Defects" },
  { name: "planner", path: "/schedule/planner", heading: "Planner" },
  { name: "employees", path: "/hrm/employees", heading: "Employees" },
  { name: "hours", path: "/hrm/hours", heading: "Hours" },
  { name: "fleet", path: "/assets/fleet", heading: "Fleet" },
  { name: "tools", path: "/assets/tools", heading: "Tools" },
  { name: "invoices", path: "/finance/invoices", heading: "Invoices" },
  { name: "balance sheet", path: "/finance/balance-sheet", heading: "Balance sheet" },
  { name: "profile", path: "/settings/profile", heading: "Settings" },
  { name: "security", path: "/settings/security", heading: "Settings" },
  { name: "appearance", path: "/settings/appearance", heading: "Settings" },
  { name: "branding", path: "/settings/branding", heading: "Settings" },
  { name: "users", path: "/identity/users", heading: "Users" },
  { name: "groups", path: "/identity/groups", heading: "Groups" },
  { name: "roles", path: "/identity/roles", heading: "Roles and permissions" },
  { name: "event log", path: "/business/audit", heading: "Event log" },
  { name: "data protection", path: "/business/gdpr", heading: "Data protection" },
  { name: "enquiries", path: "/crm/enquiries", heading: "Enquiries" },
  { name: "measurements", path: "/construction/measurements", heading: "Measurements" },
  { name: "announcements", path: "/hrm/announcements", heading: "Announcements" },
  { name: "chat", path: "/hrm/chat", heading: "Chats" },
  { name: "extra works", path: "/construction/extras", heading: "Extra works" },
  { name: "income and expenses", path: "/finance/cashflow", heading: "Income and expenses" },
  { name: "hours of the firm", path: "/hrm/timesheets", heading: "Hours of the firm" },
  { name: "crm overview", path: "/crm/overview", heading: "Customers: overview" },
  { name: "setup of customers", path: "/crm/settings", heading: "Customers: setup" },
  { name: "setup of quotes", path: "/quotes/settings", heading: "Quotes: setup" },
  { name: "setup of construction", path: "/construction/settings", heading: "Construction: setup" },
  { name: "setup of the schedule", path: "/schedule/settings", heading: "Schedule: setup" },
  { name: "setup of HRM", path: "/hrm/settings", heading: "HRM: setup" },
  { name: "setup of assets", path: "/assets/settings", heading: "Assets: setup" },
  { name: "setup of finance", path: "/finance/settings", heading: "Finance: setup" },
  { name: "quotes overview", path: "/quotes/overview", heading: "Quotes: overview" },
  { name: "construction overview", path: "/construction/overview", heading: "Construction: overview" },
  { name: "schedule overview", path: "/schedule/overview", heading: "Schedule: overview" },
  { name: "hrm overview", path: "/hrm/overview", heading: "HRM: overview" },
  { name: "assets overview", path: "/assets/overview", heading: "Assets: overview" },
  { name: "finance overview", path: "/finance/overview", heading: "Finance: overview" },
  { name: "notification settings", path: "/settings/notifications", heading: "Settings" },
  { name: "calendar", path: "/schedule/calendar", heading: "Calendar" },
  { name: "tasks", path: "/construction/tasks", heading: "Tasks" },
  { name: "leave", path: "/hrm/leave", heading: "Leave" },
  { name: "pay", path: "/hrm/payroll", heading: "Pay" },
  { name: "forms", path: "/hrm/forms", heading: "Forms" },
  { name: "contracts", path: "/crm/contracts", heading: "Contracts" },
];

// Pages that hold a form or one record: they open with any h1.
const RECORD_PAGES: [string, string][] = [
  ["customer", "/crm/customers/c-zupan"],
  ["new customer", "/crm/customers/new"],
  ["new project", "/quotes/projects/new"],
  ["site", "/construction/sites/mlinska-fasada"],
  ["new site", "/construction/sites/new"],
  ["new diary entry", "/construction/diary/new"],
  ["new delivery note", "/construction/deliveries/new"],
  ["new defect", "/construction/defects/new"],
  ["new extra work", "/construction/extras/new"],
  ["an extra work that waits", "/construction/extras/ex-venec"],
  ["an approved extra work", "/construction/extras/ex-police"],
  ["new trip order", "/construction/trips/new"],
  ["new planner step", "/schedule/planner/new"],
  ["employee", "/hrm/employees/w-luka"],
  ["new employee", "/hrm/employees/new"],
  ["new vehicle", "/assets/fleet/new"],
  ["new invoice", "/finance/invoices/new"],
  ["new price", "/quotes/prices/new"],
  ["new closed period", "/schedule/calendar/new"],
  ["new task", "/construction/tasks/new"],
  ["new leave request", "/hrm/leave/new"],
  ["new form of an employee", "/hrm/forms/new?kind=newEmployee"],
  ["a signed form", "/hrm/forms/fm1"],
  ["new contract", "/crm/contracts/new"],
  ["a contract with its documents", "/crm/contracts/ct1"],
  ["cover sheet of the diary", "/construction/diary/intro?site=mlinska-fasada"],
  ["vehicle with its documents", "/assets/fleet/a-van"],
];

const NOT_FOUND = "/no-such-page";

// The routes of src/routes.tsx without a parameter that are in neither list above; they open with any h1. A new route
// is added here, or to one of the lists.
const OTHER_PAGES: [string, string][] = [
  ["new enquiry", "/crm/enquiries/new"],
  ["new dealer", "/crm/merchants/new"],
  ["orders", "/construction/orders"],
  ["new order", "/construction/orders/new"],
  ["trip orders", "/construction/trips"],
  ["engineers", "/construction/engineers"],
  ["new announcement", "/hrm/announcements/new"],
  ["subcontractors", "/hrm/subcontractors"],
  ["new subcontractor", "/hrm/subcontractors/new"],
  ["students", "/hrm/students"],
  ["new student", "/hrm/students/new"],
  ["new tool", "/assets/tools/new"],
  ["new role", "/identity/roles/new"],
  ["outside partners", "/business/external"],
  ["new outside partner", "/business/external/new"],
  ["API keys", "/settings/api-keys"],
  ["a page that does not exist", NOT_FOUND],
];

// The pages of somebody who is not signed in.
const SIGNED_OUT_PAGES: [string, string][] = [
  ["sign-in", "/login"],
  ["forgotten password", "/forgot-password"],
  ["password reset", "/reset-password"],
];

// The screens a foreman reaches for on a phone.
const PHONE_SCREENS = ["overview", "customers", "projects", "quote", "sites", "diary", "tasks", "hours", "planner", "invoices"];

// What screens write with console.error today and is no fault of theirs, each with its reason. Keep it short.
const KNOWN_ERRORS: { text: RegExp; reason: string }[] = [
  { text: /No live connection in the prototype/, reason: "the mock refuses the live connections: there is no server" },
];

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(`uncaught: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error" && !KNOWN_ERRORS.some((known) => known.text.test(message.text()))) errors.push(message.text());
  });
  // The prototype opens in Slovenian; the headings here are English.
  await page.addInitScript(() => localStorage.setItem("tl.dashboard-prototype.lng", "en-US"));
});

/** The screen shows its heading, its calls have ended and nothing has failed. */
async function expectOpens(page: Page, path: string, heading?: string) {
  await page.goto(path);
  const h1 = heading ? page.getByRole("heading", { level: 1, name: heading, exact: true }) : page.locator("h1").first();
  await expect(h1).toBeVisible();
  // A settings tab loads under the layout's heading, and loading its code is no call: wait until its fallback is gone.
  await expect(page.locator('[role="status"][aria-busy="true"]')).toHaveCount(0);
  // One call can start the next, so the page is quiet only when none has been on its way for a moment.
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolve) => {
        const busy = () => document.documentElement.hasAttribute("data-mock-calls");
        if (busy()) resolve(false);
        else setTimeout(() => resolve(!busy()), 150);
      }),
  );
  // "Not found" and "no access" have an h1 too, and a redirect ends on another screen's.
  const url = new URL(page.url());
  expect(url.pathname, path).toBe(new URL(path, url).pathname);
  await expect(page.getByTestId("forbidden")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "This page does not exist" })).toHaveCount(path === NOT_FOUND ? 1 : 0);
  expect(errors, path).toEqual([]);
}

test("a call that the mock has no answer for is written as an error", async ({ page }) => {
  await page.goto("/overview");
  await page.evaluate(() => fetch("/api/v1/no-such-call"));
  await expect.poll(() => errors).toContainEqual(expect.stringContaining("mock-api: no answer for /api/v1/no-such-call"));
});

test("PROBE slow tab", async ({ page }) => {
  let held = 0;
  await page.route(/\/api-keys-[^/]*\.js$/, async (route) => {
    held++;
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.continue();
  });
  await expectOpens(page, "/settings/api-keys");
  expect(held).toBeGreaterThan(0);
  expect(await page.locator("main h2").count()).toBeGreaterThan(0);
});

for (const screen of SCREENS) {
  test(`${screen.name} opens`, async ({ page }) => {
    await expectOpens(page, screen.path, screen.heading);
  });
}

for (const [name, path] of [...RECORD_PAGES, ...OTHER_PAGES]) {
  test(`${name} opens`, async ({ page }) => {
    await expectOpens(page, path);
  });
}

for (const [name, path] of SIGNED_OUT_PAGES) {
  test(`${name} opens signed out`, async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("tl.prototype.signed-in", "false"));
    await expectOpens(page, path);
  });
}

for (const screen of SCREENS.filter((s) => PHONE_SCREENS.includes(s.name))) {
  test(`${screen.name} opens on a phone and does not scroll sideways`, { tag: "@phone" }, async ({ page }) => {
    await expectOpens(page, screen.path, screen.heading);
    // The shell clips what is too wide, so the document never grows: the page's own width is read in <main>.
    const wider = await page.locator("main").evaluate((main) => Math.max(main.scrollWidth - main.clientWidth, document.documentElement.scrollWidth - window.innerWidth));
    expect(wider, "pixels wider than the screen").toBeLessThanOrEqual(0);
  });
}
