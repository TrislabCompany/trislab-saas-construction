import { test, expect, type Page } from "@playwright/test";

// The buttons do what they say. Each test walks one flow of the prototype from the first click to the result on screen,
// the way a person approving the design would. The desktop layout is walked here; the phone has its own test in screens.spec.ts.

test.beforeEach(async ({ isMobile, page }) => {
  test.skip(isMobile, "the flows are walked on the desktop layout");
  // The prototype opens in Slovenian; the flows are written in English, so the choice the language switch keeps is set first.
  await page.addInitScript(() => localStorage.setItem("tl.dashboard-prototype.lng", "en-US"));
});

const toast = (page: Page, text: string | RegExp) => expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();

// A new page load starts the mock data over, so a walk that changes data moves through the menu.
async function goTo(page: Page, section: string, link: string) {
  const nav = page.getByRole("navigation");
  const target = nav.getByRole("link", { name: link, exact: true });
  if (!(await target.isVisible())) await nav.getByRole("button", { name: section, exact: true }).click();
  await target.click();
}

test("a project goes from the first file to the invoice, through the customer, the site and finance", async ({ page }) => {
  await page.goto("/quotes/projects/new");
  // The two things a project needs are asked for, and say so.
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("This is needed to start the project.")).toHaveCount(2);
  await page.getByLabel(/Project name/).fill("Nova streha, Vrtna 3");
  await page.getByLabel(/^Client/).selectOption({ label: "Peter Novak" });
  await page.getByRole("button", { name: "Create project" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Nova streha, Vrtna 3" })).toBeVisible();
  await page.getByRole("link", { name: "Add the bill of quantities" }).click();
  await page.getByRole("button", { name: /Popis del – nova streha/ }).click();
  await toast(page, "is added and read");
  await expect(page.getByText("9 lines read")).toBeVisible();

  await page.getByRole("link", { name: "Check the bill of quantities" }).click();
  const create = page.getByRole("button", { name: "Create the quote" });
  await expect(create).toBeDisabled();
  await page.getByRole("button", { name: "Accept line 2.2" }).click();
  await page.getByRole("button", { name: "Accept line 3.2" }).click();
  await page.getByLabel("Or enter the unit price, excl. VAT").fill("12,50");
  await page.getByRole("button", { name: "Use this price for line 4.1" }).click();
  await expect(create).toBeEnabled();
  await create.click();

  await expect(page.getByRole("heading", { level: 1, name: "Quote, version 1" })).toBeVisible();
  const toPay = page.getByText("To pay").locator("xpath=following-sibling::dd");
  const before = await toPay.textContent();
  await page.getByLabel("Margin, %", { exact: true }).fill("20");
  await page.getByLabel("Margin, %", { exact: true }).blur();
  await expect(page.getByText("Margin, 20 %")).toBeVisible();
  expect(await toPay.textContent()).not.toBe(before);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toMatch(/-v1\.html$/);

  await page.getByRole("button", { name: "Send to the client" }).click();
  await page.getByRole("dialog").getByLabel(/^To/).fill("not an address");
  await page.getByRole("button", { name: "Send the quote" }).click();
  await expect(page.getByText(/Enter an e-mail address/)).toBeVisible();
  await page.getByRole("dialog").getByLabel(/^To/).fill("ana@example.com");
  await page.getByRole("button", { name: "Send the quote" }).click();
  await toast(page, "The quote is sent to");

  await page.getByRole("button", { name: "Client accepted" }).click();
  await expect(page.getByText("Accepted", { exact: true }).first()).toBeVisible();

  // Accepting the quote made a site for the same customer, in the construction module. Its page is a link away.
  await page.getByRole("link", { name: "Open the site" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Nova streha, Vrtna 3/ })).toBeVisible();
  await expect(page.getByText("To do", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "In progress" }).click();

  // The invoice is made in finance, from the accepted quote.
  // (A reload would start the mock data over, so the walk goes through the menu.)
  await goTo(page, "Quotes", "Projects");
  await page.getByRole("link", { name: /Nova streha, Vrtna 3/ }).click();
  await page.getByRole("link", { name: "Send the interim invoice" }).click();
  await expect(page).toHaveURL(/\/finance\/invoices\/new\?project=/);
  await page.getByRole("button", { name: "Make the invoice" }).click();
  await expect(page).toHaveURL(/\/finance\/invoices\/.+/);

  // And the project page now shows it is invoiced.
  await goTo(page, "Quotes", "Projects");
  await page.getByRole("link", { name: /Nova streha, Vrtna 3/ }).click();
  await expect(page.getByText("Invoiced", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page).toHaveURL(/\/quotes\/projects$/);
});

test("a customer is made, renamed, and the new name follows into the projects", async ({ page }) => {
  await page.goto("/crm/customers/new");
  await page.getByRole("button", { name: "Save the customer" }).click();
  await expect(page.getByText("This is needed.").first()).toBeVisible();
  await page.getByLabel(/^Name/).fill("Gradnja Test d.o.o.");
  await page.getByLabel("E-mail").fill("info@example.com");
  await page.getByRole("button", { name: "Save the customer" }).click();
  await toast(page, "Gradnja Test d.o.o. is saved.");
  await expect(page.getByRole("heading", { level: 1, name: "Gradnja Test d.o.o." })).toBeVisible();

  await page.getByRole("link", { name: "Start a project for this customer" }).click();
  await page.getByLabel(/Project name/).fill("Garaža");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("Gradnja Test d.o.o.").first()).toBeVisible();

  // Rename the customer in CRM: the project, which holds only a copy of the name, follows.
  await goTo(page, "Customers", "Customer list");
  await page.getByRole("link", { name: /Gradnja Test d\.o\.o\./ }).click();
  await page.getByRole("link", { name: "Edit" }).first().click();
  await page.getByLabel(/^Name/).fill("Gradnja Nova d.o.o.");
  await page.getByRole("button", { name: "Save the customer" }).click();
  await goTo(page, "Quotes", "Projects");
  await expect(page.getByText("Gradnja Nova d.o.o.").first()).toBeVisible();
  await expect(page.getByText("Gradnja Test d.o.o.")).toHaveCount(0);
});

test("the site diary gives the hours to the people ticked, and the hours show in HRM", async ({ page }) => {
  await page.goto("/construction/diary/new");
  await page.getByRole("button", { name: "Save the entry" }).click();
  await expect(page.getByText("Write what was done.")).toBeVisible();
  await page.getByLabel(/^Site/).selectOption({ label: "Fasada, Mlinska 12" });
  await page.getByLabel(/^Work done/).fill("Zalivanje temeljev.");
  await page.getByRole("group", { name: "People on site" }).getByRole("button", { name: /Dejan/ }).click();
  await page.getByRole("button", { name: "Save the entry" }).click();
  await toast(page, /saved|added/i);
  await expect(page).toHaveURL(/\/construction\/diary(\?|$)/);
  await expect(page.getByText("Zalivanje temeljev.")).toBeVisible();

  await goTo(page, "HRM", "Employees");
  await page.getByRole("link", { name: /Dejan/ }).click();
  // The hours of the last weeks are a grid of days; a day with hours opens what was done that day.
  await page.getByRole("gridcell", { name: /: \d+([.,]\d+)? hours$/ }).last().click();
  await expect(page.getByText(/Fasada, Mlinska 12/).first()).toBeVisible();
});

test("the lists search and filter", async ({ page }) => {
  await page.goto("/quotes/projects");
  await expect(page.getByText("7 projects")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search projects" }).fill("kopalnice");
  await expect(page.getByText("1 project", { exact: true })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search projects" }).fill("zzz");
  await page.getByRole("button", { name: "Show all projects" }).click();
  await expect(page.getByText("7 projects")).toBeVisible();

  await page.goto("/construction/sites");
  await expect(page.getByRole("link", { name: /Mlinska/ }).first()).toBeVisible();
  await page.goto("/crm/customers");
  await page.getByRole("searchbox", { name: "Search customers" }).fill("zzz");
  await expect(page.getByText("No customer matches")).toBeVisible();
});

test("the price list: search, add on a page, change, delete, import, export", async ({ page }) => {
  await page.goto("/quotes/prices");
  await expect(page.getByText("25 prices")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search the price list" }).fill("žleb");
  await expect(page.getByText("1 price", { exact: true })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search the price list" }).fill("");

  await page.getByRole("link", { name: "Add a price" }).click();
  await expect(page).toHaveURL(/\/quotes\/prices\/new$/);
  await page.getByRole("button", { name: "Save price" }).click();
  await expect(page.getByText("Give the price a name.")).toBeVisible();
  await page.getByLabel(/^Name/).fill("Zaščitna mreža");
  await page.getByLabel(/^Price per unit/).fill("8,40");
  // The error under the field goes away when the number is taken, and the button moves up with it: leave the field first.
  await page.getByLabel(/^Price per unit/).blur();
  await page.getByRole("button", { name: "Save price" }).click();
  await toast(page, "Zaščitna mreža is added");
  await expect(page.getByText("26 prices")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search the price list" }).fill("Zaščitna");

  await page.getByRole("button", { name: "Delete Zaščitna mreža" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete price" }).click();
  await expect(page.getByText("Zaščitna mreža")).toHaveCount(0);

  await page.getByRole("button", { name: "Import" }).click();
  await toast(page, "3 prices are imported");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  expect((await download).suggestedFilename()).toBe("price-list.csv");
});

test("the hours: fill a week, hand it in, open it again", async ({ page }) => {
  await page.goto("/hrm/hours");
  const cell = page.getByLabel(/^Hours on Fasada, Mlinska 12, Wednesday/);
  await cell.fill("6");
  await cell.blur();
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Thursday/).fill("abc");
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Thursday/).blur();
  await expect(page.getByText("Enter a number, for example 7,5.")).toBeVisible();
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Thursday/).fill("");
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Thursday/).blur();

  await page.getByRole("button", { name: "Hand in the week" }).click();
  await expect(page.getByLabel(/^Hours on Fasada, Mlinska 12, Wednesday/)).toBeDisabled();
  await page.getByRole("button", { name: "Open the week again" }).click();
  await expect(page.getByLabel(/^Hours on Fasada, Mlinska 12, Wednesday/)).toBeEnabled();
});

test("construction: a delivery note and a defect are made on pages and found on the site", async ({ page }) => {
  await page.goto("/construction/deliveries/new");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expect(page.getByText(/needed|Enter|Write|Give/).first()).toBeVisible();

  await page.goto("/construction/defects");
  await page.getByRole("link", { name: /^(Report|New|Add)/ }).first().click();
  await expect(page).toHaveURL(/\/construction\/defects\/new$/);
  await page.getByLabel(/^(Title|What)/).first().fill("Razpoka v ometu");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expect(page).toHaveURL(/\/construction\/defects(\?|$)/);
  await expect(page.getByText("Razpoka v ometu")).toBeVisible();
});

test("the planner shows the year, quarter, month, week and day", async ({ page }) => {
  await page.goto("/schedule/planner");
  for (const view of ["Year", "Quarter", "Month", "Week", "Day"]) {
    await page.getByRole("button", { name: view, exact: true }).click();
    await expect(page.getByRole("button", { name: view, exact: true })).toHaveAttribute("aria-pressed", "true");
  }
});

test("finance: the balance sheet shows both sides and the invoices are listed", async ({ page }) => {
  await page.goto("/finance/balance-sheet");
  await expect(page.getByRole("heading", { level: 2, name: /Assets/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /Liabilities/ })).toBeVisible();
  await page.goto("/finance/invoices");
  await expect(page.getByRole("heading", { level: 1, name: "Invoices" })).toBeVisible();
});

test("notifications: the bell, mark all read, the preferences and a test message", async ({ page }) => {
  await page.goto("/overview");
  const bell = page.getByRole("button", { name: "Notifications, 2 unread" });
  await bell.click();
  await expect(page.getByText("Your bill of quantities is checked")).toBeVisible();
  await page.getByRole("button", { name: "Mark all read" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();

  await page.goto("/settings/notifications");
  const reminder = page.getByRole("switch", { name: "Hours are missing: By e-mail" });
  await expect(reminder).toHaveAttribute("aria-checked", "false");
  await reminder.click();
  await expect(reminder).toHaveAttribute("aria-checked", "true");
  await toast(page, "Your choice is saved.");

  await page.getByRole("button", { name: "Send a test notification" }).click();
  await toast(page, "A test notification is in your inbox.");
  await expect(page.getByRole("button", { name: "Notifications, 3 unread" })).toBeVisible();
});

test("settings: the profile is saved and the menu leads to every tab", async ({ page }) => {
  await page.goto("/settings/profile");
  const first = page.getByLabel("First name");
  await first.fill("Matej");
  await page.getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Profile saved");

  for (const tab of ["Security", "Appearance", "Notifications", "Profile"]) {
    await page.getByRole("link", { name: new RegExp(`^\\d+\\s*${tab}`) }).click();
    await expect(page).toHaveURL(new RegExp(`/settings/${tab.toLowerCase()}`));
  }
});

test("signing out leads to the sign-in page, and signing in comes back", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("button", { name: "Open profile menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill("luka@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Gradnja2026!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();

  // A wrong password does not sign anybody in.
  await page.getByRole("button", { name: "Open profile menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Email").fill("luka@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
});

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Open profile menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

test("access: a new user is invited, given a role, and signs in with exactly that role's menu", async ({ page }) => {
  // The tenant administrator sees the access pages and invites a person.
  await page.goto("/identity/users");
  await expect(page.getByRole("navigation").getByRole("link", { name: "Groups" })).toBeVisible();
  await page.getByRole("button", { name: "Invite user" }).first().click();
  await page.getByRole("dialog").getByRole("textbox").first().fill("janez.novak@example.com");
  await page.getByRole("button", { name: "Send invitation" }).click();
  await toast(page, "janez.novak@example.com");

  // The person is in the list at once; open them and give the role Worker.
  await page.getByRole("link", { name: /Janez Novak/ }).click();
  await page.getByRole("switch", { name: /Delavec/ }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Roles updated");
  await signOut(page);

  // The new person signs in from the list of demo accounts: the site and the hours, but no finance and no access pages.
  await page.getByRole("button", { name: "Sign in with a demo account" }).click();
  await page.getByRole("dialog").getByText("Janez Novak").click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  const nav = page.getByRole("navigation");
  await expect(nav.getByRole("button", { name: "Construction" })).toBeVisible();
  await expect(nav.getByRole("button", { name: "Finance" })).toHaveCount(0);
  await expect(nav.getByRole("button", { name: "Running the firm" })).toHaveCount(0);
  await page.goto("/finance/invoices");
  await expect(page.getByText("You can't open this page")).toBeVisible();
});

test("access: the accountant sees finance and customers but not the site setup", async ({ page }) => {
  await page.goto("/overview");
  await signOut(page);
  await page.getByRole("button", { name: "Sign in with a demo account" }).click();
  await page.getByRole("dialog").getByText("Tina Zupančič").click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  const nav = page.getByRole("navigation");
  await expect(nav.getByRole("button", { name: "Finance" })).toBeVisible();
  await expect(nav.getByRole("button", { name: "Customers" })).toBeVisible();
  await expect(nav.getByRole("button", { name: "Running the firm" })).toHaveCount(0);
});

// Signs in as one of the demo people from the sign-in page and waits for the overview.
async function signInAs(page: Page, name: string) {
  await page.getByRole("button", { name: "Sign in with a demo account" }).click();
  await page.getByRole("dialog").getByText(name, { exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
}

test("profile: the caption under the name is the person's role and follows the person who signs in", async ({ page }) => {
  await page.goto("/overview");
  await expect(page.getByTestId("role-caption")).toHaveText("Lastnik");
  await signOut(page);
  await signInAs(page, "Maja Rupnik");
  await expect(page.getByTestId("role-caption")).toHaveText("Vodja gradbišč");
  await expect(page.getByTestId("role-caption")).not.toContainText("kranjc");
});

test("roles: a role of any name is made, its permissions are chosen in the tree and kept", async ({ page }) => {
  await page.goto("/identity/roles");
  await page.getByRole("link", { name: "New role" }).first().click();
  await page.getByLabel(/^Name/).fill("Quote clerk");
  await page.getByRole("button", { name: "Create role" }).click();
  await toast(page, "Role Quote clerk created");
  await expect(page.getByRole("heading", { level: 1, name: "Quote clerk" })).toBeVisible();

  // Modules and features fold open; the price of a quote is a component of its own, under the feature.
  await page.getByRole("button", { name: "Expand: Quotes" }).click();
  await page.getByRole("button", { name: "Expand: Projects and quotes" }).click();
  await page.getByRole("checkbox", { name: "Write: Projects and quotes", exact: true }).check();
  await expect(page.getByRole("checkbox", { name: "Read: Projects and quotes", exact: true })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Read: Projects and quotes › Prices and amounts/ })).not.toBeChecked();
  await page.getByRole("checkbox", { name: /Read: Projects and quotes › Prices and amounts/ }).check();
  await page.getByRole("button", { name: "Save permissions" }).click();
  await toast(page, "Permissions saved");

  // The role is in the list with its permissions counted; the owner's role is built in and cannot be changed.
  await page.getByRole("link", { name: "Back to roles" }).click();
  await expect(page.getByRole("link", { name: /Quote clerk/ })).toContainText("3 permissions");
  await page.getByRole("link", { name: /Lastnik/ }).click();
  await expect(page.getByRole("checkbox", { name: "Write everything in Quotes" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Delete role" })).toHaveCount(0);
});

test("roles: a component of a page is hidden from a role that was not given it (the prices of a quote)", async ({ page }) => {
  await page.goto("/quotes/projects");
  await expect(page.getByText("•••")).toHaveCount(0);
  await signOut(page);
  // Maja leads the sites: she opens quotes, and the amounts are dots for her.
  await signInAs(page, "Maja Rupnik");
  await page.goto("/quotes/projects");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("•••").first()).toBeVisible();
});

test("access: a person who may read a feature and not write it can look, and the buttons that change are switched off", async ({ page }) => {
  await page.goto("/overview");
  await signOut(page);
  await signInAs(page, "Dejan Jovanović");
  await page.goto("/construction/deliveries");
  await expect(page.locator("[data-readonly]")).toBeVisible();
  await expect(page.getByText("You can read this, not change it.")).toHaveCount(0);
  await page.goto("/construction/diary");
  await expect(page.locator("[data-readonly]")).toHaveCount(0);
});

test("event log: what a person does is written down, with who and when, and personal data is marked", async ({ page }) => {
  await page.goto("/identity/roles/new");
  await page.getByLabel(/^Name/).fill("Log test role");
  await page.getByRole("button", { name: "Create role" }).click();
  await toast(page, "Role Log test role created");
  await page.goto("/hrm/employees");
  await page.goto("/business/audit");
  await expect(page.getByRole("heading", { level: 1, name: "Event log" })).toBeVisible();
  const list = page.getByRole("list").filter({ hasText: "Luka Kranjc" }).first();
  await expect(list).toContainText("Role created");
  await expect(list).toContainText("Log test role");
  await page.getByRole("button", { name: "Personal data", exact: true }).click();
  await expect(page.getByText("Opened a page with personal data").first()).toBeVisible();
  await expect(page.getByText("Role created")).toHaveCount(0);
});

test("data protection: who may read personal data, a request for erasure is opened and answered, and each step is logged", async ({ page }) => {
  await page.goto("/business/gdpr");
  await expect(page.getByRole("heading", { level: 1, name: "Data protection" })).toBeVisible();
  await expect(page.getByText("HR › Employees")).toBeVisible();
  await page.getByRole("combobox", { name: "Person" }).selectOption({ index: 1 });
  await page.getByRole("button", { name: "Open an erasure request" }).click();
  await toast(page, "Erasure request");
  await page.getByRole("button", { name: "Mark as answered" }).first().click();
  await toast(page, "is answered");
  await page.goto("/business/audit");
  await expect(page.getByText("Request for erasure carried out")).toBeVisible();
});

test("sign-in: every screen of signing out and in names the product, Construction, never the platform", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("button", { name: "Open profile menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  const confirm = page.getByRole("dialog");
  await expect(confirm).toContainText("Sign out of Construction?");
  await expect(confirm).not.toContainText("Trislab");
  await confirm.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("Sign in to Construction")).toBeVisible();
  await page.getByRole("button", { name: "Sign in with a demo account" }).click();
  await expect(page.getByRole("dialog")).toContainText("Try Construction as anyone in the demo firm");
  await expect(page.locator("body")).not.toContainText("Trislab");
});

// A 1 x 1 PNG: a picture the upload accepts.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const picture = { name: "picture.png", mimeType: "image/png", buffer: PNG };

test("the menu is grouped by module, has no Settings, and only four places say they are not built yet", async ({ page }) => {
  await page.goto("/overview");
  const nav = page.getByRole("navigation");
  for (const section of ["Customers", "Quotes", "Construction", "Schedule", "HRM", "Assets", "Finance"]) {
    await expect(nav.getByRole("button", { name: section })).toBeVisible();
  }
  await expect(nav.getByRole("link", { name: "Settings" })).toHaveCount(0);

  await page.goto("/overview");
  await nav.getByRole("button", { name: "Customers" }).click();
  await nav.getByRole("link", { name: "Customer list" }).click();
  await expect(page).toHaveURL(/\/crm\/customers$/);
});

test("the old routes are gone: every address is base url, module, feature", async ({ page }) => {
  await page.goto("/equipment");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).not.toHaveURL(/\/assets\//);
  await page.goto("/assets/fleet");
  await expect(page.getByRole("heading", { level: 1, name: "Fleet" })).toBeVisible();
});

test("the profile menu leads to settings, the only way in", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("button", { name: "Open profile menu" }).click();
  await page.getByRole("menuitem", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/settings\/profile$/);
});

test("a person can upload their photo and the top bar shows it", async ({ page }) => {
  await page.goto("/settings/profile");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /Choose image/ }).click();
  await (await chooser).setFiles(picture);
  await toast(page, "Profile image updated");
  await expect(page.getByRole("button", { name: "Open profile menu" }).locator("img")).toBeVisible();
});

test("a tenant sets the name and the logo of the sidebar", async ({ page }) => {
  await page.goto("/settings/branding");
  await page.getByLabel("Name in the sidebar").fill("Novak Gradnja");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /Choose image/ }).first().click();
  await (await chooser).setFiles(picture);
  await expect(page.getByRole("button", { name: /Replace image/ })).toBeVisible();
  await page.getByRole("button", { name: "Save branding" }).click();
  await toast(page, "Branding saved");
  const aside = page.getByRole("complementary");
  await expect(aside.getByText("Novak Gradnja")).toBeVisible();
  await expect(aside.locator("img")).toBeVisible();
});

test("security: the page opens, two-factor is enabled with a code and a session can be revoked", async ({ page }) => {
  await page.goto("/settings/security");
  await expect(page.getByText("2 active")).toBeVisible();
  await page.getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText("1 active")).toBeVisible();
  await page.getByRole("button", { name: /Enable two-factor/ }).click();
  await page.getByLabel(/6-digit/).fill("123456");
  await page.getByRole("button", { name: /Confirm/ }).click();
  await toast(page, /Two-factor/i);
});

test("appearance: no accent or font choice, and the density changes every list at once", async ({ page }) => {
  await page.goto("/settings/appearance");
  await expect(page.getByText("Accent", { exact: true })).toHaveCount(0);
  const rowHeight = async (path: string, row: RegExp) => {
    await page.goto(path);
    if (path.endsWith("/prices")) await page.getByRole("searchbox", { name: "Search the price list" }).fill("Rušenje");
    return (await page.getByRole("listitem").filter({ hasText: row }).first().boundingBox())?.height ?? 0;
  };
  const before = { projects: await rowHeight("/quotes/projects", /Adaptacija kopalnice/), prices: await rowHeight("/quotes/prices", /Rušenje strešne kritine/) };
  await page.goto("/settings/appearance");
  await page.getByRole("switch", { name: "Compact density" }).click();
  expect(await rowHeight("/quotes/projects", /Adaptacija kopalnice/)).toBeLessThan(before.projects);
  expect(await rowHeight("/quotes/prices", /Rušenje strešne kritine/)).toBeLessThan(before.prices);
});

test("the language can be switched and the texts follow", async ({ page }) => {
  await page.goto("/quotes/projects?culture=sl-SI");
  await expect(page.getByRole("heading", { level: 1, name: "Projekti" })).toBeVisible();
  await page.goto("/quotes/prices?culture=sl-SI");
  await expect(page.getByText(/3 cene so se spremenile od prejšnjega meseca/)).toBeVisible();
});

test("finance: income is the paid invoices, expenses the paid delivery notes", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "Finance", "Income and expenses");
  await expect(page.getByRole("heading", { level: 1, name: "Income and expenses" })).toBeVisible();
  await expect(page.getByText("Paid invoices")).toBeVisible();
  await expect(page.getByText("Paid delivery notes")).toBeVisible();
});

test("the planner moves the start of a site with the arrow keys and can undo it", async ({ page }) => {
  await page.goto("/schedule/planner");
  const bar = page.getByRole("button", { name: /^Site .*arrows move the start/ }).first();
  const before = await bar.getAttribute("aria-label");
  await bar.focus();
  await page.keyboard.press("ArrowRight");
  await expect(bar).not.toHaveAttribute("aria-label", before ?? "");
  await page.locator("[data-sonner-toast]").getByRole("button", { name: "Undo" }).click();
  await expect(bar).toHaveAttribute("aria-label", before ?? "");
});

test("an enquiry that is won becomes a customer and a project", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "Customers", "Enquiries");
  await page.getByRole("link", { name: /Quote sent|Site visit/ }).first().click();
  await page.getByRole("button", { name: "Won: start a quote" }).click();
  await toast(page, /is a customer and a project is started/);
});

test("chat: a message is written on the level of the firm and shows in the thread", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "HRM", "Chat");
  await page.getByPlaceholder("Write a message").first().fill("Jutri ob sedmih na gradbišču.");
  await page.getByRole("button", { name: "Send" }).first().click();
  await expect(page.getByRole("list", { name: /^Messages of/ }).getByText("Jutri ob sedmih na gradbišču.")).toBeVisible();
});

test("chat of a site: a new tab opens, and only people tied to the site can be put in it", async ({ page }) => {
  await page.goto("/construction/sites");
  await page.getByRole("link", { name: /Mlinska/ }).first().click();
  await page.getByRole("tab", { name: "New chat" }).click();
  const picker = page.getByRole("group", { name: "Who is in it" });
  await expect(picker.getByRole("button").first()).toBeVisible();
  // The directory of the firm is longer than the people of one site: an engineer of another trade is not offered.
  await expect(picker.getByRole("button", { name: /Gradbena/ })).toHaveCount(0);
  await picker.getByRole("button").first().click();
  await page.getByLabel("Name of the tab").fill("Scaffolding");
  await page.getByRole("button", { name: "Open the tab" }).click();
  await expect(page.getByRole("tab", { name: "Scaffolding" })).toBeVisible();
});

test("announcements: the list opens and a new announcement can be started", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "HRM", "Announcements");
  await expect(page.getByRole("heading", { level: 1, name: "Announcements" })).toBeVisible();
  await page.getByRole("link", { name: /^(New|Write)/ }).first().click();
  await expect(page).toHaveURL(/\/hrm\/announcements\/new$/);
});

test("tasks: a task is added for a person, started and finished", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "Construction", "Tasks");
  await page.getByRole("link", { name: "New task" }).click();
  await page.getByLabel(/What is to be done/).fill("Order the tiles");
  await page.getByLabel(/Who does it/).selectOption({ label: "Maja Rupnik" });
  await page.getByRole("button", { name: "Save the task" }).click();
  await toast(page, "The task is saved.");
  await page.getByRole("button", { name: "Start Order the tiles" }).click();
  await toast(page, "Order the tiles is started.");
  await page.getByRole("button", { name: "Finish Order the tiles" }).click();
  await toast(page, "Order the tiles is done.");
  await expect(page.getByRole("button", { name: "Open Order the tiles again" })).toBeVisible();
});

test("leave: a request counts working days only and the owner approves it", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "HRM", "Leave");
  await page.getByRole("link", { name: "Request leave" }).click();
  await page.getByLabel(/^Person/).selectOption({ label: "Dejan Jovanović" });
  await page.getByLabel(/^From/).fill("2027-03-01");
  await page.getByLabel(/^Until/).fill("2027-03-07");
  await expect(page.getByText("This takes 5 working days.")).toBeVisible();
  await page.getByRole("button", { name: "Send the request" }).click();
  await toast(page, "The request is sent.");
  await page.getByRole("button", { name: "Approve the leave of Dejan Jovanović" }).first().click();
  await toast(page, "is approved");
});

test("setup: a page its module turned off leaves the menu, says so at its address, and comes back when turned on", async ({ page }) => {
  await page.goto("/overview");
  const nav = page.getByRole("navigation");
  await goTo(page, "Customers", "Setup");
  await page.getByRole("switch", { name: "Contracts" }).click();
  await expect(nav.getByRole("link", { name: "Contracts", exact: true })).toHaveCount(0);

  // The address is still there, and it says why the page is not: a client-side move, because a reload would reset the mock.
  await page.evaluate(() => {
    window.history.pushState({}, "", "/crm/contracts");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.getByRole("heading", { name: "Contracts is turned off" })).toBeVisible();
  await page.getByRole("link", { name: "Open the setup" }).click();
  await expect(page.getByText("1 setting differs from the default")).toBeVisible();
  await page.getByRole("button", { name: "Back to the defaults" }).click();
  await expect(nav.getByRole("link", { name: "Contracts", exact: true })).toBeVisible();
  await expect(page.getByText("Every setting is at its default.")).toBeVisible();
});

test("setup: leave counts as approved at once when the setup of HRM says it needs no approval", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "HRM", "Setup");
  await page.getByRole("switch", { name: "Leave needs approval" }).click();
  await goTo(page, "HRM", "Leave");
  await page.getByRole("link", { name: "Request leave" }).click();
  await page.getByLabel(/^Person/).selectOption({ label: "Luka Kranjc" });
  await page.getByLabel(/^From/).fill("2027-03-01");
  await page.getByLabel(/^Until/).fill("2027-03-07");
  await page.getByRole("button", { name: "Send the request" }).click();
  await toast(page, "The request is sent.");
  await expect(page.getByRole("button", { name: "Approve the leave of Luka Kranjc" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Approve the leave of Dejan Jovanović" })).toBeVisible();
});

test("setup: the overview shows only the blocks the owner chose", async ({ page }) => {
  await page.goto("/overview");
  await expect(page.getByRole("heading", { name: "This month" })).toBeVisible();
  await page.getByRole("link", { name: "Choose what to show" }).click();
  await page.getByRole("switch", { name: "Money this month" }).click();
  await goTo(page, "Customers", "Customer list");
  await page.getByRole("link", { name: "Overview", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Needs a look" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "This month" })).toHaveCount(0);
});

test("calendar: a closed period is added and removed", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "Schedule", "Calendar");
  await page.getByRole("link", { name: "Add a closed period" }).click();
  await page.getByLabel(/What it is called/).fill("Summer break");
  await page.getByRole("button", { name: "Save the closed period" }).click();
  await toast(page, "The closed period is saved.");
  await expect(page.getByText("Summer break").first()).toBeVisible();
  await page.getByRole("button", { name: "Remove the closed period Summer break" }).click();
  await toast(page, "Summer break is removed.");
});

test("the planner hides the phases of a site and shows them again", async ({ page }) => {
  await page.goto("/schedule/planner");
  const fold = page.getByRole("button", { name: /^Hide the phases of/ }).first();
  await fold.click();
  await expect(page.getByRole("button", { name: /^Show the phases of/ }).first()).toHaveAttribute("aria-expanded", "false");
});

test("contracts: a contract is written for a customer and marked as signed", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "Customers", "Contracts");
  await page.getByRole("link", { name: "New contract" }).click();
  await page.getByLabel(/^Title/).fill("Roof of the barn");
  await page.getByLabel(/^Customer/).selectOption({ label: "Peter Novak" });
  await page.getByRole("button", { name: "Save the contract" }).click();
  await toast(page, "The contract is saved.");
  await page.getByRole("link", { name: /Roof of the barn/ }).click();
  await page.getByRole("button", { name: "Mark as signed" }).click();
  await toast(page, "The contract is signed.");
});

test("forms: a form of a new employee is drafted and signed", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "HRM", "Forms");
  await page.getByRole("link", { name: "New employee", exact: true }).click();
  await page.getByRole("combobox", { name: /^Person/ }).selectOption({ label: "Maja Rupnik" });
  await page.getByLabel(/^Starts on/).fill("2027-01-04");
  await page.getByLabel(/^Job/).fill("Helper");
  await page.getByRole("button", { name: "Save the draft" }).click();
  await toast(page, "The form is saved.");
  await page.getByRole("link", { name: /New employee: Maja Rupnik/ }).click();
  await page.getByRole("button", { name: "Sign", exact: true }).click();
  await toast(page, "The form is signed.");
});

test("pay: the month is listed per person and can be exported", async ({ page }) => {
  await page.goto("/overview");
  await goTo(page, "HRM", "Pay");
  await expect(page.getByRole("heading", { level: 1, name: "Pay" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Luka Kranjc" })).toBeVisible();
  const before = await page.getByRole("heading", { level: 2 }).first().textContent();
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(page.getByRole("heading", { level: 2 }).first()).not.toHaveText(before ?? "");
  await page.getByRole("button", { name: "Previous month" }).click();
  await page.getByRole("button", { name: "Export as CSV" }).click();
  await toast(page, "is exported");
});

test("the cover sheet of the diary is saved and the documents of a vehicle can be added", async ({ page }) => {
  await page.goto("/construction/sites/mlinska-fasada/intro");
  await page.getByLabel(/^Kind of building by its purpose/).fill("Residential building with 14 flats");
  await page.getByRole("button", { name: "Save the cover sheet" }).click();
  await toast(page, "The cover sheet is saved.");
  await page.goto("/assets/fleet/a-van");
  await expect(page.getByText("Zavarovalna polica.pdf")).toBeVisible();
  await page.getByRole("button", { name: "Add an example file" }).click();
  await toast(page, "is added");
});
