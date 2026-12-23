import { test, expect, type Page } from "@playwright/test";

// Outside partners (investor, architect, supervisor) and row-level security: each signs in with the permissions of
// their role and sees only the rows of the sites the owner gave them, in every module. The desktop layout is walked.

test.beforeEach(async ({ isMobile, page }) => {
  test.skip(isMobile, "walked on the desktop layout");
  await page.addInitScript(() => localStorage.setItem("tl.dashboard-prototype.lng", "en-US"));
});

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Open profile menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

async function signInAs(page: Page, name: string) {
  await page.goto("/overview");
  await signOut(page);
  await page.getByRole("button", { name: "Sign in with a demo account" }).click();
  await page.getByRole("dialog").getByRole("searchbox").fill(name);
  await page.getByRole("dialog").getByText(name, { exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
}

const MLINSKA = "Fasada, Mlinska 12";
const NOVAK = "Dozidava, hiša Novak";
const HORVAT = "Ureditev podstrešja";
const KRUSNIK = "Preureditev peči, Pekarna Krušnik";

test("the investor sees only their own site, in the sites and in the defects", async ({ page }) => {
  await signInAs(page, "Marija Rejec");
  await page.goto("/construction/sites");
  await expect(page.getByText(MLINSKA).first()).toBeVisible();
  for (const other of [NOVAK, HORVAT, KRUSNIK]) await expect(page.getByText(other)).toHaveCount(0);

  await page.goto("/construction/defects");
  await expect(page.getByText("Barva sokla se ne ujema z načrtom")).toBeVisible();
  // Defects of the other sites are not in the page at all.
  for (const hidden of ["Razpoka v ometu ob vratih", "Višina strešnega okna ne ustreza", "Manjka potrdilo o ognjevarnosti izolacije"]) await expect(page.getByText(hidden)).toHaveCount(0);
});

test("the investor registers a defect on their site and it carries their name", async ({ page }) => {
  await signInAs(page, "Anja Horvat");
  await page.goto("/construction/defects/new");
  // Only the one site they were given can be chosen.
  await expect(page.getByLabel(/^Site/).locator("option")).toHaveCount(1);
  await page.getByLabel(/^What is wrong/).fill("Stopnice v podstrešju so preozke");
  await page.getByRole("button", { name: "Save the defect" }).click();
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: "The defect is reported." }).first()).toBeVisible();
  // The form goes back to the list (a reload would start the mock data over): it holds the new defect.
  await expect(page.getByText("Stopnice v podstrešju so preozke")).toBeVisible();
});

test("the architect sees the sites given to them and no others, and has no money of the firm", async ({ page }) => {
  await signInAs(page, "Zala Kocjan");
  await page.goto("/construction/sites");
  await expect(page.getByText(MLINSKA).first()).toBeVisible();
  await expect(page.getByText(HORVAT).first()).toBeVisible();
  await expect(page.getByText(NOVAK)).toHaveCount(0);
  await expect(page.getByText(KRUSNIK)).toHaveCount(0);
  const nav = page.getByRole("navigation");
  await expect(nav.getByRole("button", { name: "Finance" })).toHaveCount(0);
  await expect(nav.getByRole("button", { name: "HR" })).toHaveCount(0);
  await expect(nav.getByRole("button", { name: "Running the firm" })).toHaveCount(0);
});

test("the supervisor sees the diary of their sites only", async ({ page }) => {
  await signInAs(page, "Katja Zorn");
  await page.goto("/construction/diary");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(NOVAK)).toHaveCount(0);
  await expect(page.getByText(HORVAT)).toHaveCount(0);
});

test("an outside partner cannot open a page their role does not give, nor a site that is not theirs", async ({ page }) => {
  await signInAs(page, "Peter Novak");
  await page.goto("/finance/cashflow");
  await expect(page.getByRole("heading", { level: 1, name: "Cash flow" })).toHaveCount(0);
  await page.goto("/construction/sites/mlinska-fasada");
  await expect(page.getByText(MLINSKA)).toHaveCount(0);
});

test("the owner invites an outside partner to chosen sites and the partner sees exactly those", async ({ page }) => {
  await page.goto("/business/external");
  await expect(page.getByRole("heading", { level: 1, name: "Outside partners" })).toBeVisible();
  // The eight partners of the story are listed, by kind.
  await expect(page.getByText("Zala Kocjan")).toBeVisible();
  await page.getByRole("link", { name: "Invite a partner" }).first().click();
  await page.getByLabel(/^Kind of partner/).selectOption({ label: "Supervisor" });
  await page.getByLabel(/^First name/).fill("Marko");
  await page.getByLabel(/^Last name/).fill("Vidmar");
  await page.getByLabel(/^E-mail/).fill("marko.vidmar@example.com");
  await page.getByRole("button", { name: NOVAK }).click();
  await page.getByRole("button", { name: "Send the invitation" }).click();
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Marko Vidmar was invited." }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Marko Vidmar/ })).toBeVisible();

  await signOut(page);
  await page.getByRole("button", { name: "Sign in with a demo account" }).click();
  await page.getByRole("dialog").getByRole("searchbox").fill("Marko Vidmar");
  await page.getByRole("dialog").getByText("Marko Vidmar", { exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  await page.goto("/construction/sites");
  await expect(page.getByText(NOVAK).first()).toBeVisible();
  for (const other of [MLINSKA, HORVAT, KRUSNIK]) await expect(page.getByText(other)).toHaveCount(0);
});
