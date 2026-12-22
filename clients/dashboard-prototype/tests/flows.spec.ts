import { test, expect, type Page } from "@playwright/test";

// The buttons do what they say. Each test walks one flow of the prototype from the first click to the result on screen,
// the way a person approving the design would. The desktop layout is walked here; the phone has its own test at the end.

test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, "the flows are walked on the desktop layout");
});

const toast = (page: Page, text: string | RegExp) => expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();

test("a project goes from the first file to the invoice", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).click();
  // The two things a project needs are asked for, and say so.
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("This is needed to start the project.")).toHaveCount(2);
  await page.getByLabel(/Project name/).fill("Nova streha, Vrtna 3");
  await page.getByLabel(/^Client/).first().fill("Ana Vidmar");
  await page.getByLabel(/Client's e-mail/).fill("ana@example.com");
  await page.getByRole("button", { name: "Create project" }).click();

  // The project page: nothing to read yet, so the next step is to add the bill of quantities.
  await expect(page.getByRole("heading", { level: 1, name: "Nova streha, Vrtna 3" })).toBeVisible();
  await expect(page.getByText("Add the bill of quantities your client sent")).toBeVisible();
  await page.getByRole("button", { name: "Add the bill of quantities" }).click();
  await page.getByRole("button", { name: /Popis del – nova streha/ }).click();
  await toast(page, "is added and read");
  await expect(page.getByText("9 lines read")).toBeVisible();

  // Check the lines: three need a look, the quote cannot be made before.
  await page.getByRole("link", { name: "Check the bill of quantities" }).click();
  const create = page.getByRole("button", { name: "Create the quote" });
  await expect(create).toBeDisabled();
  await page.getByRole("button", { name: "Accept line 2.2" }).click();
  await page.getByRole("button", { name: "Accept line 3.2" }).click();
  await page.getByLabel("Or enter the unit price, excl. VAT").fill("12,50");
  await page.getByRole("button", { name: "Use this price for line 4.1" }).click();
  await expect(create).toBeEnabled();
  await create.click();

  // The quote: change the margin, add a line, preview, send.
  await expect(page.getByRole("heading", { level: 1, name: "Quote, version 1" })).toBeVisible();
  await expect(page.getByText("Margin, 10 %")).toBeVisible();
  const toPay = page.getByText("To pay").locator("xpath=following-sibling::dd");
  const before = await toPay.textContent();
  await page.getByLabel("Margin, %", { exact: true }).fill("20");
  await page.getByLabel("Margin, %", { exact: true }).blur();
  await expect(page.getByText("Margin, 20 %")).toBeVisible();
  expect(await toPay.textContent()).not.toBe(before);

  await page.getByRole("button", { name: "Add a line" }).click();
  await page.getByRole("button", { name: "Add line" }).click();
  await expect(page.getByText("Enter a price above 0.")).toBeVisible();
  await page.getByLabel(/^Description/).fill("Dodatno delo: čiščenje strehe");
  await page.getByLabel("Unit price, excl. VAT", { exact: true }).fill("150");
  await page.getByRole("button", { name: "Add line" }).click();
  await expect(page.getByText("Dodatno delo: čiščenje strehe")).toBeVisible();

  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByRole("dialog", { name: "Preview" })).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).first().click();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toMatch(/-v1\.html$/);

  await page.getByRole("button", { name: "Send to the client" }).click();
  await page.getByRole("dialog").getByLabel(/^To/).fill("not an address");
  await page.getByRole("button", { name: "Send the quote" }).click();
  await expect(page.getByText(/Enter an e-mail address/)).toBeVisible();
  await page.getByRole("dialog").getByLabel(/^To/).fill("ana@example.com");
  await page.getByRole("button", { name: "Send the quote" }).click();
  await toast(page, "The quote is sent to Ana Vidmar");

  // Back on the project: sent, waiting for the answer. The client declines, a new version is made, the client accepts.
  await expect(page.getByText("Waiting for the answer of Ana Vidmar")).toBeVisible();
  await page.getByRole("button", { name: "Client declined" }).click();
  await expect(page.getByText(/declined\. Make a new version/)).toBeVisible();
  await page.getByRole("button", { name: "Make a new version" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Quote, version 2" })).toBeVisible();
  await page.getByRole("button", { name: "Send to the client" }).click();
  await page.getByRole("button", { name: "Send the quote" }).click();
  await page.getByRole("button", { name: "Client accepted" }).click();
  await expect(page.getByText("Accepted", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Start the work on site" }).first().click();
  await expect(page.getByText("On site", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Send the interim invoice" }).click();
  await expect(page.getByText("Invoiced", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Nothing to do")).toBeVisible();

  // And the project can be deleted, after a question.
  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByText("Nova streha, Vrtna 3")).toHaveCount(0);
});

test("the projects list searches and filters", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.getByText("6 projects")).toBeVisible();
  await page.getByRole("button", { name: "On site" }).click();
  await expect(page.getByText("1 project", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search projects" }).fill("kopalnice");
  await expect(page.getByText("1 project", { exact: true })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search projects" }).fill("zzz");
  await page.getByRole("button", { name: "Show all projects" }).click();
  await expect(page.getByText("6 projects")).toBeVisible();
});

test("files can be added to and removed from a project", async ({ page }) => {
  await page.goto("/projects/kovac-kopalnica");
  await page.getByRole("button", { name: "Add a file" }).click();
  await page.getByRole("button", { name: /Fotografija objekta/ }).click();
  const files = page.getByRole("region", { name: "Files" });
  await expect(files.getByText("Fotografija objekta.jpg")).toBeVisible();
  await page.getByRole("button", { name: "Remove Fotografija objekta.jpg" }).click();
  await expect(files.getByText("Fotografija objekta.jpg")).toHaveCount(0);
});

test("the price list: search, filter, add, change, delete, import, export, mark as seen", async ({ page }) => {
  await page.goto("/prices");
  await expect(page.getByText("25 prices")).toBeVisible();
  await expect(page.getByText(/3 prices changed since last month/)).toBeVisible();

  await page.getByRole("searchbox", { name: "Search the price list" }).fill("žleb");
  await expect(page.getByText("1 price", { exact: true })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search the price list" }).fill("");
  await page.getByRole("button", { name: "Tiling" }).click();
  await expect(page.getByText("4 prices")).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();

  await page.getByRole("button", { name: "Add a price" }).click();
  await page.getByRole("button", { name: "Save price" }).click();
  await expect(page.getByText("Give the price a name.")).toBeVisible();
  await page.getByLabel(/^Name/).fill("Zaščitna mreža");
  await page.getByLabel(/^Price per unit/).fill("8,40");
  await page.getByRole("button", { name: "Save price" }).click();
  await toast(page, "Zaščitna mreža is added");
  await expect(page.getByText("26 prices")).toBeVisible();

  await page.getByRole("button", { name: "Edit Zaščitna mreža" }).click();
  await page.getByLabel(/^Price per unit/).fill("9");
  await page.getByRole("button", { name: "Save price" }).click();
  await expect(page.getByText("was €8.40")).toBeVisible();

  await page.getByRole("button", { name: "Delete Zaščitna mreža" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete price" }).click();
  await expect(page.getByText("Zaščitna mreža")).toHaveCount(0);

  await page.getByRole("button", { name: "Import" }).click();
  await toast(page, "3 prices are imported");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  expect((await download).suggestedFilename()).toBe("price-list.csv");

  await page.getByRole("button", { name: "I have seen them" }).click();
  await expect(page.getByText(/prices changed since last month/)).toHaveCount(0);
});

test("the hours: fill a week, hand it in, open it again", async ({ page }) => {
  await page.goto("/hours");
  await expect(page.getByText("Open", { exact: true })).toBeVisible();
  const total = page.getByText(/h this week$/);
  const before = await total.textContent();
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Wednesday/).fill("6");
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Wednesday/).blur();
  await expect(total).not.toHaveText(before ?? "");
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Thursday/).fill("abc");
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Thursday/).blur();
  await expect(page.getByText("Enter a number, for example 7,5.")).toBeVisible();
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Thursday/).fill("");
  await page.getByLabel(/^Hours on Fasada, Mlinska 12, Thursday/).blur();

  await page.getByRole("button", { name: "Hand in the week" }).click();
  await expect(page.getByText("Handed in", { exact: true })).toBeVisible();
  await expect(page.getByLabel(/^Hours on Fasada, Mlinska 12, Wednesday/)).toBeDisabled();
  await page.getByRole("button", { name: "Open the week again" }).click();
  await expect(page.getByLabel(/^Hours on Fasada, Mlinska 12, Wednesday/)).toBeEnabled();

  // Another week: empty, with a way to copy the one before; a project is added to it.
  await page.getByRole("button", { name: "Next week" }).click();
  await expect(page.getByText("No hours this week")).toBeVisible();
  await page.getByRole("button", { name: "Previous week" }).click();
  await page.getByRole("button", { name: "Previous week" }).click();
  await page.getByRole("button", { name: "This week" }).click();
  await page.getByLabel("Add a project to this week").selectOption({ label: "Adaptacija kopalnice" });
  await page.getByRole("button", { name: "Add project" }).click();
  await expect(page.getByText("Adaptacija kopalnice")).toBeVisible();
});

test("the diary: add, change and delete an entry, and filter by project", async ({ page }) => {
  await page.goto("/diary");
  await page.getByRole("button", { name: "New entry" }).click();
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("Write what was done.")).toBeVisible();
  await page.getByRole("button", { name: "Rain" }).click();
  await page.getByLabel(/^Work done/).fill("Zalivanje temeljev, dež je prekinil delo ob 14. uri.");
  await page.getByLabel("Problems").fill("Beton je prispel z zamudo.");
  await page.getByRole("button", { name: "Add a photo" }).click();
  await expect(page.getByRole("dialog").getByText("1 photo")).toBeVisible();
  await page.getByRole("button", { name: "Save entry" }).click();
  await toast(page, "The entry is added");
  await expect(page.getByText("Zalivanje temeljev")).toBeVisible();
  await expect(page.getByText("Beton je prispel z zamudo.")).toBeVisible();

  await page.getByRole("button", { name: /^Edit the entry of/ }).first().click();
  await page.getByLabel(/^Work done/).fill("Zalivanje temeljev, končano.");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("Zalivanje temeljev, končano.")).toBeVisible();

  await page.getByRole("button", { name: /^Delete the entry of/ }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete entry" }).click();
  await expect(page.getByText("Zalivanje temeljev, končano.")).toHaveCount(0);

  await page.getByLabel("Project").selectOption({ label: "Preureditev peči, Pekarna Krušnik" });
  await expect(page.getByText("Ogled stare peči")).toBeVisible();
  await expect(page.getByText("Montaža izolacije")).toHaveCount(0);
});

test("notifications: the bell, mark all read, the preferences and a test message", async ({ page }) => {
  await page.goto("/projects");
  const bell = page.getByRole("button", { name: "Notifications, 2 unread" });
  await bell.click();
  await expect(page.getByText("Your bill of quantities is checked")).toBeVisible();
  await page.getByRole("button", { name: "Mark all read" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();

  await page.goto("/settings/notifications");
  await expect(page.getByRole("heading", { name: /Settings/ })).toBeVisible();
  const reminder = page.getByRole("switch", { name: "Hours are missing: By e-mail" });
  await expect(reminder).toHaveAttribute("aria-checked", "false");
  await reminder.click();
  await expect(reminder).toHaveAttribute("aria-checked", "true");
  await toast(page, "Your choice is saved.");

  await page.getByRole("button", { name: "Send a test notification" }).click();
  await toast(page, "A test notification is in your inbox.");
  // The page was loaded again on the way to the settings, so the mock inbox started over: two unread, plus the test one.
  await expect(page.getByRole("button", { name: "Notifications, 3 unread" })).toBeVisible();
});

test("settings: the profile is saved, the appearance changes and the menu leads to every tab", async ({ page }) => {
  await page.goto("/settings/profile");
  const first = page.getByLabel("First name");
  await first.fill("Matej");
  await page.getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Profile saved");
  await expect(first).toHaveValue("Matej");

  for (const tab of ["Security", "Appearance", "Notifications", "Profile"]) {
    await page.getByRole("link", { name: new RegExp(`^\\d+\\s*${tab}`) }).click();
    await expect(page).toHaveURL(new RegExp(`/settings/${tab.toLowerCase()}`));
  }
});

test("signing out leads to the sign-in page, and signing in comes back", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("button", { name: "Open profile menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill("marko@example.com");
  await page.getByLabel("Password", { exact: true }).fill("anything");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
});

// A 1 x 1 PNG: a picture the upload accepts.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const picture = { name: "picture.png", mimeType: "image/png", buffer: PNG };

test("the menu is grouped by module, has no Settings, and every planned place says it is not built yet", async ({ page }) => {
  await page.goto("/projects");
  const nav = page.getByRole("navigation");
  for (const section of ["CRM", "Construction", "HRM", "Finance"]) {
    await expect(nav.getByRole("button", { name: section })).toBeVisible();
  }
  await expect(nav.getByRole("link", { name: "Settings" })).toHaveCount(0);

  const planned: [string, string][] = [
    ["/overview", "Overview"],
    ["/clients", "Clients"],
    ["/enquiries", "Enquiries"],
    ["/quotes", "Quotes"],
    ["/sites", "Sites"],
    ["/schedule", "Schedule"],
    ["/measurements", "Measurements"],
    ["/equipment", "Fleet and tools"],
    ["/employees", "Employees"],
    ["/announcements", "Announcements"],
    ["/chat", "Chat"],
    ["/invoices", "Invoices"],
  ];
  for (const [path, name] of planned) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "This page is not built yet" })).toBeVisible();
  }

  // The menu leads there too: open a section, take a place.
  await page.goto("/projects");
  await nav.getByRole("button", { name: "CRM" }).click();
  await nav.getByRole("link", { name: "Clients" }).click();
  await expect(page).toHaveURL(/\/clients$/);
});

test("the profile menu leads to settings, the only way in", async ({ page }) => {
  await page.goto("/projects");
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
  await page.goto("/projects");
  await expect(page.getByRole("complementary").getByText("Construction", { exact: true }).first()).toBeVisible();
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

test("security: two-factor is enabled with a code and a session can be revoked", async ({ page }) => {
  await page.goto("/settings/security");
  await expect(page.getByText("2 active")).toBeVisible();
  await page.getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText("1 active")).toBeVisible();

  await page.getByRole("button", { name: /Enable two-factor/ }).click();
  await page.getByLabel(/6-digit/).fill("123456");
  await page.getByRole("button", { name: /Confirm/ }).click();
  await toast(page, /Two-factor/i);
  await expect(page.getByText("enabled", { exact: true })).toBeVisible();
});

test("appearance: no accent or font choice, and the density changes every list at once", async ({ page }) => {
  await page.goto("/settings/appearance");
  await expect(page.getByText("Density", { exact: true })).toBeVisible();
  await expect(page.getByText("Accent", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Font", { exact: true })).toHaveCount(0);

  const rowHeight = async (path: string, row: RegExp) => {
    await page.goto(path);
    return (await page.getByRole("listitem").filter({ hasText: row }).first().boundingBox())?.height ?? 0;
  };
  const before = { projects: await rowHeight("/projects", /Adaptacija kopalnice/), prices: await rowHeight("/prices", /Rušenje strešne kritine/), diary: await rowHeight("/diary", /Lepljenje izolacije/) };
  await page.goto("/settings/appearance");
  await page.getByRole("switch", { name: "Compact density" }).click();
  expect(await rowHeight("/projects", /Adaptacija kopalnice/)).toBeLessThan(before.projects);
  expect(await rowHeight("/prices", /Rušenje strešne kritine/)).toBeLessThan(before.prices);
  expect(await rowHeight("/diary", /Lepljenje izolacije/)).toBeLessThan(before.diary);
});

test("the lists of projects, price list and diary are made of the same parts", async ({ page }) => {
  for (const path of ["/projects", "/prices", "/diary"]) {
    await page.goto(path);
    await expect(page.getByRole("searchbox")).toBeVisible();
    await expect(page.locator("ul.divide-y").first()).toBeVisible();
  }
});

test("the language can be switched and the texts follow", async ({ page }) => {
  await page.goto("/projects?culture=sl-SI");
  await expect(page.getByRole("heading", { level: 1, name: "Projekti" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Cenik" })).toBeVisible();
  await page.goto("/prices?culture=sl-SI");
  await expect(page.getByText(/3 cene so se spremenile od prejšnjega meseca/)).toBeVisible();
});
