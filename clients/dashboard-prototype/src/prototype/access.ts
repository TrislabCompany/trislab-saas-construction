// The tenant's people and what they may do, kept in the browser so a presentation can show it end to end: a tenant
// administrator invites a person, gives them a role or a group, and that person signs in with exactly those permissions.
// Users, roles and groups are the shapes of the Identity module (module-identity's pages read them through mock-api.ts).
// Example data: invented names, the one demo password is public by design.
import { ALL_PERMISSIONS, LEAVES, QUOTE_PRICE_READ, amountPermission, permissionName, withDerived, type ComponentScope } from "@/lib/permissions";
import { setRowScopeResolver, type RowScope } from "@/mocks/row-access";
import { WORKER_KEY } from "@/mocks/util";
import { record, setAuditActor } from "@/prototype/audit";

/** The password of every demo account (the sign-in page lists the accounts, so nobody types it). */
export const DEMO_PASSWORD = "Gradnja2026!";

export type Account = {
  id: string;
  userName: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  isActive: boolean;
  emailConfirmed: boolean;
  /** The worker of the HRM module this person is, so "my hours" are theirs; null for someone who is not on site. */
  workerId: string | null;
  /** The roles given to the person directly; the groups they are in give more. */
  roleIds: string[];
  imageUrl: string | null;
  locale: string | null;
  twoFactorEnabled: boolean;
  /** One line about the person's job, for the demo account picker. */
  job: string;
  /** Who the person is to the firm: staff, or an outside party the owner invited to some of the sites. */
  kind: AccountKind;
  /** The company of an outside party ("Arhitekturni biro Kocjan"); empty for staff. */
  company: string;
  /** The customer (investor) or engineer record the person is, so a chat or a customer row knows them; null for staff. */
  partyId: string | null;
  /** Row-level grants: the sites an outside party may see. Ignored for a role whose row scope is "all". */
  siteIds: string[];
};

export type AccountKind = "staff" | "investor" | "architect" | "supervisor";
export const EXTERNAL_KINDS: AccountKind[] = ["investor", "architect", "supervisor"];
export const isExternal = (a: Pick<Account, "kind">) => a.kind !== "staff";

/** The rows a role reaches: "all" (the firm's own staff) or "assigned" (only the sites given to the person). */
export type RowScopeMode = "all" | "assigned";
export type Role = { id: string; name: string; description: string; permissions: string[]; isSystem: boolean; rowScope: RowScopeMode };

export type Group = {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
  isSystemGroup: boolean;
  roleIds: string[];
  memberIds: string[];
  createdAt: string;
};

type State = { accounts: Account[]; roles: Role[]; groups: Group[]; currentId: string };

const KEY = "tl.prototype.access.v5";
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

const account = (id: string, firstName: string, lastName: string, workerId: string | null, phone: string, job: string, roleIds: string[] = []): Account => {
  const userName = firstName.toLowerCase();
  return {
    id,
    userName,
    email: `${userName}@example.com`,
    firstName,
    lastName,
    phoneNumber: phone,
    isActive: true,
    emailConfirmed: true,
    workerId,
    roleIds,
    imageUrl: null,
    locale: null,
    twoFactorEnabled: false,
    job,
    kind: "staff",
    company: "",
    partyId: null,
    siteIds: [],
  };
};

const ascii = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** An outside party: invited by the owner, given a role and the sites they may see (their row-level grants). */
const outsider = (id: string, kind: Exclude<AccountKind, "staff">, firstName: string, lastName: string, company: string, partyId: string, siteIds: string[], phone: string, job: string): Account => ({
  ...account(id, firstName, lastName, null, phone, job),
  userName: ascii(firstName),
  email: `${ascii(firstName)}.${ascii(lastName)}@example.com`,
  kind,
  company,
  partyId,
  siteIds,
});

const R_OWNER = "r-lastnik";
const R_LEAD = "r-vodja";
const R_OFFICE = "r-pisarna";
const R_WORKER = "r-delavec";

// A role is a list of permissions of the fixed tree (src/lib/permissions.ts). These helpers read like the sentence:
// `write("hrm", "hours", "leave")` is read and write of those two features, `read("crm", "*")` read of the whole module.
const features = (module: string, which: string[]) => [...new Set(LEAVES.filter((l) => l.module === module && (which[0] === "*" || which.includes(l.feature))).map((l) => l.feature))];
const read = (module: string, ...which: string[]) =>
  features(module, which).flatMap((f) => LEAVES.filter((l) => l.module === module && l.feature === f && l.kind === "read" && l.component === undefined).map((l) => l.name));
const write = (module: string, ...which: string[]) =>
  features(module, which).flatMap((f) => LEAVES.filter((l) => l.module === module && l.feature === f && l.component === undefined).map((l) => l.name));

/** The parts of pages that show money, given by name: read of the component. */
const amounts = (...scopes: ComponentScope[]) => scopes.map(amountPermission);

const R_INVESTOR = "r-investitor";
const R_ARCHITECT = "r-arhitekt";
const R_SUPERVISOR = "r-nadzornik";

/** The roles of the three kinds of outside party. Each reaches only the sites given to the person (row scope "assigned"):
 * the permission says WHAT they may do, the grants say on WHICH sites. All three register defects. */
const partnerRoles = (): Role[] => [
  {
    id: R_INVESTOR,
    name: "Investitor",
    description: "Samo svoja gradbišča: pregled gradbišča, dnevnik, terminski plan, obračun količin, ponudba in računi z zneski, svoja pogodba; lahko prijavi napake.",
    permissions: [
      ...read("construction", "sites", "diary", "measurements"),
      // The investor answers the extra works of their sites: approves or refuses them, with their price.
      ...write("construction", "defects", "extras"),
      ...read("schedule", "planner", "calendar"),
      ...read("quotes", "projects"),
      ...read("crm", "customers", "contracts"),
      ...read("finance", "invoices"),
      ...amounts("quotes.projects.price", "crm.contracts.amounts", "construction.measurements.amounts", "construction.extras.amounts", "finance.invoices.amounts"),
    ],
    isSystem: false,
    rowScope: "assigned",
  },
  {
    id: R_ARCHITECT,
    name: "Arhitekt",
    description: "Samo dodeljena gradbišča: gradbišče z načrti, dnevnik, obračun količin brez zneskov, terminski plan, imenik inženirjev; lahko prijavi napake.",
    permissions: [
      ...read("construction", "sites", "diary", "measurements", "tasks", "engineers"),
      ...write("construction", "defects"),
      ...read("schedule", "planner", "calendar"),
      ...read("quotes", "projects"),
    ],
    isSystem: false,
    rowScope: "assigned",
  },
  {
    id: R_SUPERVISOR,
    name: "Nadzornik",
    description: "Samo dodeljena gradbišča: gradbišče, vpis v gradbeni dnevnik, dobavnice brez zneskov, obračun količin z zneski, naloge in terminski plan; lahko prijavi napake.",
    permissions: [
      ...read("construction", "sites", "deliveries", "measurements", "orders", "engineers", "extras"),
      ...write("construction", "diary", "defects", "tasks"),
      ...read("schedule", "planner", "calendar"),
      ...amounts("construction.measurements.amounts"),
    ],
    isSystem: false,
    rowScope: "assigned",
  },
];

const seedRoles = (): Role[] => [...staffRoles().map((r) => ({ ...r, rowScope: "all" as const })), ...partnerRoles()];

const staffRoles = (): Omit<Role, "rowScope">[] => [
  {
    id: R_OWNER,
    name: "Lastnik",
    description: "Vse: vsi moduli, njihove nastavitve, cene ponudb ter poslovanje podjetja (uporabniki, pravice, dnevnik dogodkov, varstvo podatkov).",
    permissions: LEAVES.map((l) => l.name),
    isSystem: true,
  },
  {
    id: R_LEAD,
    name: "Vodja gradbišč",
    description: "Gradbišča z denarjem gradnje (prihodki, odhodki, dobavnice, obračun), terminski plan in sredstva; ponudbe brez cen; kadri in stranke le za branje, brez financ.",
    permissions: [
      ...write("construction", "*"),
      // Money of the building is the site lead's: a site's income and expenses, delivery notes and measured quantities.
      ...amounts("construction.sites.finance", "construction.deliveries.amounts", "construction.measurements.amounts", "construction.extras.amounts"),
      ...write("schedule", "*"),
      ...write("assets", "*"),
      ...write("quotes", "projects"),
      ...read("quotes", "prices"),
      ...read("crm", "customers", "enquiries"),
      ...read("hrm", "employees", "subcontractors", "students", "timesheets", "leave"),
      ...write("hrm", "hours", "forms", "chat"),
      ...read("hrm", "announcements"),
      // The site lead plans the crew, so sees everyone's hours, leave and forms; the papers about a person (visa, medical) stay with the office.
      ...amounts("hrm.hours.everyone", "hrm.leave.everyone", "hrm.forms.everyone"),
    ].filter((p) => p !== QUOTE_PRICE_READ && p !== permissionName("quotes", "projects", "write", "price")),
    isSystem: false,
  },
  {
    id: R_OFFICE,
    name: "Pisarna in računovodstvo",
    description: "Stranke, finance in plače (z nastavitvami) z vsemi zneski; gradbišča in kadri le za branje, brez denarja gradnje.",
    permissions: [
      ...write("crm", "*"),
      ...write("finance", "*"),
      ...amounts("crm.customers.finance", "crm.contracts.amounts", "finance.invoices.amounts", "finance.cashflow.amounts", "finance.balance-sheet.amounts", "hrm.employees.rate", "hrm.hours.everyone", "hrm.leave.everyone", "hrm.employees.documents", "hrm.subcontractors.documents", "hrm.students.documents", "construction.extras.amounts"),
      ...read("hrm", "employees", "timesheets", "leave", "payroll", "announcements"),
      ...write("hrm", "hours", "chat"),
      ...read("construction", "sites", "diary", "deliveries", "measurements", "orders", "engineers", "extras"),
    ],
    isSystem: false,
  },
  {
    id: R_WORKER,
    name: "Delavec",
    description: "Gradbišče, terminski plan in sredstva za branje; svoje ure, dopust, obrazci in klepet. Brez financ, strank in ponudb.",
    permissions: [
      // A worker writes down an extra work seen on the site; the price and the sending are the lead's.
      ...write("construction", "diary", "defects", "tasks", "trips", "extras"),
      ...read("construction", "sites", "deliveries", "measurements", "orders", "engineers"),
      ...read("crm", "merchants"),
      ...read("schedule", "planner", "calendar"),
      ...read("assets", "fleet", "tools"),
      ...write("hrm", "hours", "leave", "forms", "chat"),
      ...read("hrm", "announcements"),
    ],
    isSystem: false,
  },
];

const seedAccounts = (): Account[] => [
  account("u-luka", "Luka", "Kranjc", "w-luka", "+386 41 000 201", "Direktor in vodja gradbišč", [R_OWNER]),
  account("u-maja", "Maja", "Rupnik", "w-maja", "+386 41 000 202", "Vodja gradbišča"),
  account("u-dejan", "Dejan", "Jovanović", "w-dejan", "+386 41 000 203", "Zidar"),
  account("u-bojan", "Bojan", "Hribar", "w-bojan", "+386 41 000 204", "Pomočnik"),
  account("u-nika", "Nika", "Šinkovec", "w-nika", "+386 41 000 205", "Študentka"),
  account("u-tim", "Tim", "Ažman", "w-tim", "+386 41 000 206", "Študent"),
  account("u-tina", "Tina", "Zupančič", null, "+386 41 000 207", "Računovodkinja"),
  // Outside parties the owner invited. Their grants (siteIds) are the row-level security: each sees only these sites.
  outsider("u-marija", "investor", "Marija", "Rejec", "Stanovanjska skupnost Mlinska 12", "c-mlinska", ["mlinska-fasada"], "+386 31 000 103", "Investitor, upravnica skupnosti"),
  outsider("u-anja", "investor", "Anja", "Horvat", "", "c-horvat", ["horvat-podstresje"], "+386 31 000 105", "Investitor, ureditev podstrešja"),
  outsider("u-peter", "investor", "Peter", "Novak", "", "c-novak", ["novak-dozidava"], "+386 31 000 107", "Investitor, dozidava hiše"),
  outsider("u-roman", "investor", "Roman", "Krušnik", "Pekarna Krušnik d.o.o.", "c-krusnik", ["krusnik-pekarna"], "+386 31 000 104", "Investitor, preureditev peči"),
  outsider("u-zala", "architect", "Zala", "Kocjan", "Arhitekturni biro Kocjan", "eng-1", ["mlinska-fasada", "horvat-podstresje"], "+386 41 000 301", "Arhitektka, Mlinska 12 in podstrešje"),
  outsider("u-gregor", "architect", "Gregor", "Horvat", "Horvat arhitekti", "eng-10", ["novak-dozidava", "krusnik-pekarna"], "+386 41 000 302", "Arhitekt, dozidava in pekarna"),
  outsider("u-katja", "supervisor", "Katja", "Zorn", "Nadzor Zorn s.p.", "eng-5", ["mlinska-fasada", "krusnik-pekarna"], "+386 41 000 303", "Nadzornica, Mlinska 12 in pekarna"),
  outsider("u-primoz", "supervisor", "Primož", "Rupnik", "Gradbeni nadzor Rupnik", "eng-6", ["novak-dozidava", "horvat-podstresje"], "+386 41 000 304", "Nadzornik, dozidava in podstrešje"),
];

const seedGroups = (): Group[] => [
  { id: "g-vsi", name: "Vsi člani", description: "Vsak nov član pride sem; sama po sebi ne daje pravic do modulov.", isDefault: true, isSystemGroup: true, roleIds: [], memberIds: seedAccounts().map((a) => a.id), createdAt: ago(300) },
  { id: "g-uprava", name: "Uprava", description: "Lastnik in direktor podjetja.", isDefault: false, isSystemGroup: false, roleIds: [R_OWNER], memberIds: ["u-luka"], createdAt: ago(300) },
  { id: "g-vodje", name: "Vodje gradbišč", description: "Vodijo gradbišča in ekipe.", isDefault: false, isSystemGroup: false, roleIds: [R_LEAD], memberIds: ["u-maja"], createdAt: ago(280) },
  { id: "g-pisarna", name: "Pisarna", description: "Stranke, ponudbe in računovodstvo.", isDefault: false, isSystemGroup: false, roleIds: [R_OFFICE], memberIds: ["u-tina"], createdAt: ago(280) },
  { id: "g-teren", name: "Ekipa na terenu", description: "Zidarji, pomočniki in študenti na gradbiščih.", isDefault: false, isSystemGroup: false, roleIds: [R_WORKER], memberIds: ["u-dejan", "u-bojan", "u-nika", "u-tim"], createdAt: ago(260) },
  { id: "g-investitorji", name: "Investitorji", description: "Naročniki del. Vidijo samo svoja gradbišča.", isDefault: false, isSystemGroup: false, roleIds: [R_INVESTOR], memberIds: ["u-marija", "u-anja", "u-peter", "u-roman"], createdAt: ago(120) },
  { id: "g-arhitekti", name: "Arhitekti", description: "Projektanti zunaj podjetja. Vidijo samo dodeljena gradbišča.", isDefault: false, isSystemGroup: false, roleIds: [R_ARCHITECT], memberIds: ["u-zala", "u-gregor"], createdAt: ago(120) },
  { id: "g-nadzorniki", name: "Nadzorniki", description: "Gradbeni nadzor zunaj podjetja. Vidijo samo dodeljena gradbišča.", isDefault: false, isSystemGroup: false, roleIds: [R_SUPERVISOR], memberIds: ["u-katja", "u-primoz"], createdAt: ago(120) },
];

function load(): State {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
    if (stored && Array.isArray(stored.accounts) && Array.isArray(stored.roles) && Array.isArray(stored.groups) && stored.accounts.some((a) => a.id === stored.currentId)) {
      // The owner role always holds every permission of the tree, also those added after this browser saved its state.
      return { ...stored, roles: stored.roles.map((r) => (r.isSystem ? { ...r, permissions: LEAVES.map((l) => l.name) } : r)) };
    }
  } catch {
    // A blocked or damaged storage: the example people start again.
  }
  return { accounts: seedAccounts(), roles: seedRoles(), groups: seedGroups(), currentId: "u-luka" };
}

let state = load();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.setItem(WORKER_KEY, currentAccount().workerId ?? "w-luka");
  } catch {
    // The choices then last until the page is closed.
  }
}

function change(next: Partial<State>) {
  state = { ...state, ...next };
  persist();
}

export const accounts = () => state.accounts;
export const roles = () => state.roles;
export const groups = () => state.groups;
export const accountById = (id: string) => state.accounts.find((a) => a.id === id);
export const roleById = (id: string) => state.roles.find((r) => r.id === id);
export const groupById = (id: string) => state.groups.find((g) => g.id === id);
export const currentAccount = () => accountById(state.currentId) ?? state.accounts[0]!;
export const fullName = (a: Pick<Account, "firstName" | "lastName">) => `${a.firstName} ${a.lastName}`.trim();

// The event log names the signed-in person as the actor of every line it writes.
setAuditActor(() => {
  const a = currentAccount();
  return { id: a.id, name: fullName(a) };
});
const BUSINESS = "business";

/** Every role a person has: the ones given to them and the ones of the groups they are in. */
const rolesIn = (st: State, id: string): Role[] => {
  const a = st.accounts.find((x) => x.id === id);
  if (!a) return [];
  const ids = new Set(a.roleIds);
  for (const g of st.groups) if (g.memberIds.includes(id)) for (const r of g.roleIds) ids.add(r);
  return st.roles.filter((r) => ids.has(r.id));
};
const permissionsIn = (st: State, id: string): string[] => {
  const given = new Set<string>();
  for (const r of rolesIn(st, id)) for (const p of r.permissions) given.add(p);
  return withDerived([...given]);
};

export const effectiveRoles = (id: string): Role[] => rolesIn(state, id);

/** Row-level security: WHICH rows a person reaches. The firm's staff (a role with row scope "all") reach every row; anyone
 * else reaches only the rows of the sites they were given. No role at all means the grants only, default deny. */
const scopeOf = (st: State, id: string): RowScope => {
  const a = st.accounts.find((x) => x.id === id);
  if (!a) return { unrestricted: false, siteIds: [], customerIds: [] };
  if (rolesIn(st, id).some((r) => r.rowScope === "all")) return { unrestricted: true, siteIds: [], customerIds: [] };
  return { unrestricted: false, siteIds: a.siteIds, customerIds: a.kind === "investor" && a.partyId ? [a.partyId] : [] };
};
export const rowScopeOf = (id: string): RowScope => scopeOf(state, id);
setRowScopeResolver(() => scopeOf(state, state.currentId));

/** What a person may do: what every member may, and what each of their roles gives. */
export const effectivePermissions = (id: string): string[] => permissionsIn(state, id);

/** True when an edit would leave the signed-in person unable to open the access pages again (they would be locked out). */
export function wouldLockOut(edit: (s: State) => State): boolean {
  const next = edit(state);
  const before = permissionsIn(state, state.currentId);
  const after = permissionsIn(next, next.currentId);
  // Every page of the "Running the firm" section: the person may not lose one they open now.
  const gates = ["Permissions.Users.Update", "Permissions.Groups.Update", "Permissions.Roles.Update", permissionName("business", "audit", "read"), permissionName("business", "gdpr", "read")];
  return gates.some((g) => g !== undefined && before.includes(g) && !after.includes(g));
}

/** A key no earlier role or group used, also after others were deleted. */
const freshId = (prefix: string, name: string) => `${prefix}-${slug(name) || "nova"}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export type { State as AccessState };

export type Credentials = { ok: true; account: Account } | { ok: false; reason: "unknown" | "inactive" };

export function checkCredentials(email: string, password: string): Credentials {
  const found = state.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  if (!found || password !== DEMO_PASSWORD) return { ok: false, reason: "unknown" };
  return found.isActive ? { ok: true, account: found } : { ok: false, reason: "inactive" };
}

/** Signs a person in. Someone else than before needs a fresh start: "mine" in the pages is read once (mocks/hrm.ts). */
export function signInAs(id: string): { personChanged: boolean } {
  const before = state.currentId;
  change({ currentId: id });
  const who = accountById(id);
  if (who) record({ action: "signIn", actor: { id: who.id, name: fullName(who) } });
  return { personChanged: before !== id };
}

/** The person signs out: one line in the event log (the page then shows the sign-in again). */
export function signedOut() {
  record({ action: "signOut" });
}

export function updateAccount(id: string, patch: Partial<Account>) {
  const before = accountById(id);
  change({ accounts: state.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  if (before && patch.isActive !== undefined && patch.isActive !== before.isActive) {
    record({ action: patch.isActive ? "userActivated" : "userDeactivated", module: BUSINESS, feature: "users", target: fullName(before), personal: true });
  }
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const capital = (text: string) => (text ? text[0]!.toUpperCase() + text.slice(1) : text);

/** A person invited to the tenant: in the real product they get an e-mail link; here they can sign in at once. */
export function inviteAccount(input: { email: string; firstName?: string; lastName?: string }): Account | "exists" {
  const email = input.email.trim().toLowerCase();
  if (state.accounts.some((a) => a.email.toLowerCase() === email)) return "exists";
  const local = email.split("@")[0] ?? email;
  const [first = local, ...rest] = local.split(/[._-]+/);
  let id = `u-${slug(local) || "novi"}`;
  while (state.accounts.some((a) => a.id === id)) id += "x";
  const created: Account = {
    id,
    userName: local,
    email,
    firstName: input.firstName?.trim() || capital(first),
    lastName: input.lastName?.trim() || capital(rest.join(" ")),
    phoneNumber: null,
    isActive: true,
    emailConfirmed: true,
    workerId: null,
    roleIds: [],
    imageUrl: null,
    locale: null,
    twoFactorEnabled: false,
    job: "Novi uporabnik",
    kind: "staff",
    company: "",
    partyId: null,
    siteIds: [],
  };
  change({
    accounts: [...state.accounts, created],
    // A new member joins the default groups, as the framework does.
    groups: state.groups.map((g) => (g.isDefault ? { ...g, memberIds: [...g.memberIds, id] } : g)),
  });
  record({ action: "userInvited", module: BUSINESS, feature: "users", target: fullName(created) || email, personal: true });
  return created;
}

const GROUP_OF: Record<Exclude<AccountKind, "staff">, string> = { investor: "g-investitorji", architect: "g-arhitekti", supervisor: "g-nadzorniki" };

/** The owner invites an outside party (investor, architect, supervisor) to some sites: the person joins the group of their
 * kind, which gives the role, and the sites are their row-level grants. In the product they get an e-mail link. */
export function inviteExternal(input: { email: string; firstName: string; lastName: string; company: string; kind: Exclude<AccountKind, "staff">; siteIds: string[] }): Account | "exists" {
  const made = inviteAccount({ email: input.email, firstName: input.firstName, lastName: input.lastName });
  if (made === "exists") return made;
  const group = GROUP_OF[input.kind];
  const created: Account = { ...made, kind: input.kind, company: input.company.trim(), job: input.company.trim() || made.job, siteIds: input.siteIds };
  change({
    accounts: state.accounts.map((a) => (a.id === created.id ? created : a)),
    groups: state.groups.map((g) => (g.id === group ? { ...g, memberIds: [...g.memberIds, created.id] } : g)),
  });
  record({ action: "externalInvited", module: BUSINESS, feature: "external", target: `${fullName(created)}, ${input.kind}`, personal: true });
  return created;
}

/** The owner changes which sites an outside party may see (their row-level grants). */
export function setAccountSites(id: string, siteIds: string[]) {
  const who = accountById(id);
  updateAccount(id, { siteIds });
  if (who) record({ action: "siteAccessChanged", module: BUSINESS, feature: "external", target: `${fullName(who)}, ${siteIds.length}`, personal: true });
}

export function removeAccount(id: string) {
  const gone = accountById(id);
  if (gone) record({ action: "userRemoved", module: BUSINESS, feature: "users", target: fullName(gone), personal: true });
  change({
    accounts: state.accounts.filter((a) => a.id !== id),
    groups: state.groups.map((g) => ({ ...g, memberIds: g.memberIds.filter((m) => m !== id) })),
  });
}

export function setAccountRoles(id: string, roleIds: string[]) {
  const who = accountById(id);
  updateAccount(id, { roleIds });
  if (who) record({ action: "userRolesChanged", module: BUSINESS, feature: "users", target: fullName(who), personal: true });
}

export function saveRole(input: { id?: string; name: string; description?: string; rowScope?: RowScopeMode }): Role {
  const existing = input.id ? roleById(input.id) : undefined;
  if (existing) {
    const next = { ...existing, name: input.name, description: input.description ?? existing.description, rowScope: existing.isSystem ? "all" as const : (input.rowScope ?? existing.rowScope) };
    change({ roles: state.roles.map((r) => (r.id === existing.id ? next : r)) });
    record({ action: "roleChanged", module: BUSINESS, feature: "roles", target: next.name });
    return next;
  }
  const created: Role = { id: freshId("r", input.name), name: input.name, description: input.description ?? "", permissions: [], isSystem: false, rowScope: input.rowScope ?? "assigned" };
  change({ roles: [...state.roles, created] });
  record({ action: "roleCreated", module: BUSINESS, feature: "roles", target: created.name });
  return created;
}

export function setRolePermissions(id: string, permissions: string[]) {
  const known = new Set(ALL_PERMISSIONS);
  const role = roleById(id);
  change({ roles: state.roles.map((r) => (r.id === id ? { ...r, permissions: permissions.filter((p) => known.has(p)) } : r)) });
  if (role) record({ action: "rolePermissionsChanged", module: BUSINESS, feature: "roles", target: role.name });
}

export function removeRole(id: string) {
  const role = roleById(id);
  if (role) record({ action: "roleRemoved", module: BUSINESS, feature: "roles", target: role.name });
  change({
    roles: state.roles.filter((r) => r.id !== id),
    accounts: state.accounts.map((a) => ({ ...a, roleIds: a.roleIds.filter((r) => r !== id) })),
    groups: state.groups.map((g) => ({ ...g, roleIds: g.roleIds.filter((r) => r !== id) })),
  });
}

export function saveGroup(id: string | null, input: { name: string; description?: string; isDefault?: boolean; roleIds?: string[] }): Group {
  const existing = id ? groupById(id) : undefined;
  if (existing) {
    const next: Group = { ...existing, name: input.name, description: input.description ?? existing.description, isDefault: input.isDefault ?? existing.isDefault, roleIds: input.roleIds ?? existing.roleIds };
    change({ groups: state.groups.map((g) => (g.id === existing.id ? next : g)) });
    record({ action: "groupChanged", module: BUSINESS, feature: "groups", target: next.name });
    return next;
  }
  const created: Group = {
    id: freshId("g", input.name),
    name: input.name,
    description: input.description ?? "",
    isDefault: input.isDefault ?? false,
    isSystemGroup: false,
    roleIds: input.roleIds ?? [],
    memberIds: [],
    createdAt: new Date().toISOString(),
  };
  change({ groups: [...state.groups, created] });
  record({ action: "groupCreated", module: BUSINESS, feature: "groups", target: created.name });
  return created;
}

export function removeGroup(id: string) {
  const group = groupById(id);
  if (group) record({ action: "groupRemoved", module: BUSINESS, feature: "groups", target: group.name });
  change({ groups: state.groups.filter((g) => g.id !== id) });
}

export function setGroupMembers(id: string, memberIds: string[]) {
  const group = groupById(id);
  change({ groups: state.groups.map((g) => (g.id === id ? { ...g, memberIds } : g)) });
  if (group) record({ action: "groupMembersChanged", module: BUSINESS, feature: "groups", target: group.name, personal: true });
}

// The first load writes the state and the signed-in worker, so the pages read the right "me" from the start.
persist();
