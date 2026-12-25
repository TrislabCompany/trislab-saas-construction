// The permissions of Construction, fixed in the code: nobody makes or changes one, a role only collects some of them and
// a group is given roles. They are a tree of four levels: module > feature (a page area) > component (a part of a
// page, such as the prices of a quote) > access type (read or write). Write includes read. The menu, the route guards,
// the pages and the roles page all read this one tree, so a page is never open to someone whose menu hides it.
// The names follow the framework's `Permissions.<Resource>.<Action>`: `Permissions.Quotes.Projects.Price.Read`.

export const MODULES = ["crm", "quotes", "construction", "schedule", "hrm", "assets", "finance"] as const;
export type ModuleId = (typeof MODULES)[number];

type Titled = { en: string; sl: string };
export type PermComponent = Titled & { id: string };
export type PermFeature = Titled & {
  /** The menu address segment (`/quotes/projects` is `projects`), so a page finds its permission by its path. */
  id: string;
  components?: PermComponent[];
  /** A permission the framework's pages and endpoints name themselves, in place of the generated one. */
  read?: string;
  write?: string;
  /** The feature has no read (or no write) of its own, such as "invite people". */
  noRead?: boolean;
  noWrite?: boolean;
  /** The feature shows people's personal data: opening it is logged for the data-protection record. */
  personal?: boolean;
};
export type PermModule = Titled & { id: string; resource: string; features: PermFeature[] };

const settings: PermFeature = { id: "settings", en: "Setup", sl: "Nastavitve" };
/** The papers and dates a firm keeps about a person (work visa, medical, files): need-to-know, not for everyone who may see the name. */
const DOCUMENTS: PermComponent = { id: "documents", en: "Documents, dates and files of a person", sl: "Dokumenti, datumi in datoteke osebe" };

export const TREE: PermModule[] = [
  {
    id: "crm", resource: "Crm", en: "Customers", sl: "Stranke",
    features: [
      { id: "customers", en: "Customers", sl: "Seznam strank", personal: true, components: [{ id: "finance", en: "Quotes and invoices of a customer", sl: "Ponudbe in računi stranke" }] },
      { id: "merchants", en: "Dealers", sl: "Trgovci" },
      { id: "enquiries", en: "Enquiries", sl: "Povpraševanja", personal: true },
      { id: "contracts", en: "Contracts", sl: "Pogodbe", components: [{ id: "amounts", en: "Contract amounts", sl: "Zneski pogodb" }] },
      settings,
    ],
  },
  {
    id: "quotes", resource: "Quotes", en: "Quotes", sl: "Ponudbe",
    features: [
      { id: "projects", en: "Projects and quotes", sl: "Projekti in ponudbe", components: [{ id: "price", en: "Prices and amounts", sl: "Cene in zneski" }] },
      { id: "prices", en: "Price list", sl: "Cenik" },
      settings,
    ],
  },
  {
    id: "construction", resource: "Construction", en: "Construction", sl: "Gradnja",
    features: [
      { id: "sites", en: "Sites", sl: "Gradbišča", components: [{ id: "finance", en: "Income and expenses of a site", sl: "Prihodki in odhodki gradbišča" }] },
      { id: "diary", en: "Site diary", sl: "Gradbeni dnevnik" },
      { id: "deliveries", en: "Delivery notes", sl: "Dobavnice", components: [{ id: "amounts", en: "Amounts of delivery notes", sl: "Zneski dobavnic" }] },
      { id: "defects", en: "Defects", sl: "Napake" },
      { id: "measurements", en: "Measurements", sl: "Obračun količin", components: [{ id: "amounts", en: "Prices and amounts of measures", sl: "Cene in zneski obračuna" }] },
      { id: "tasks", en: "Tasks", sl: "Naloge" },
      { id: "orders", en: "Orders", sl: "Naročila" },
      { id: "trips", en: "Trip orders", sl: "Potni nalogi" },
      { id: "extras", en: "Extra works", sl: "Dodatna dela", components: [{ id: "amounts", en: "Prices and amounts of extra works", sl: "Cene in zneski dodatnih del" }] },
      { id: "engineers", en: "Engineers register", sl: "Imenik inženirjev" },
      settings,
    ],
  },
  {
    id: "schedule", resource: "Schedule", en: "Schedule", sl: "Terminski plan",
    features: [{ id: "planner", en: "Planner", sl: "Planer" }, { id: "calendar", en: "Calendar", sl: "Koledar" }, settings],
  },
  {
    id: "hrm", resource: "Hrm", en: "HR", sl: "Kadri",
    features: [
      { id: "employees", en: "Employees", sl: "Zaposleni", personal: true, components: [{ id: "rate", en: "Hourly rate", sl: "Urna postavka" }, DOCUMENTS] },
      { id: "subcontractors", en: "Subcontractors", sl: "Podizvajalci", personal: true, components: [DOCUMENTS] },
      { id: "students", en: "Students", sl: "Študenti", personal: true, components: [DOCUMENTS] },
      { id: "hours", en: "Hours", sl: "Ure", components: [{ id: "everyone", en: "Hours of everyone (without it: only your own)", sl: "Ure vseh (brez tega: samo lastne)" }] },
      { id: "timesheets", en: "Timesheets of the firm", sl: "Evidenca ur podjetja", personal: true },
      { id: "leave", en: "Leave", sl: "Dopust", personal: true, components: [{ id: "everyone", en: "Leave of everyone (without it: only your own)", sl: "Dopust vseh (brez tega: samo lasten)" }] },
      { id: "payroll", en: "Pay", sl: "Plače", personal: true },
      { id: "forms", en: "Forms", sl: "Obrazci", personal: true, components: [{ id: "everyone", en: "Forms of everyone (without it: only your own)", sl: "Obrazci vseh (brez tega: samo lastni)" }] },
      { id: "announcements", en: "Announcements", sl: "Obvestila" },
      { id: "chat", en: "Chat", sl: "Klepet" },
      settings,
    ],
  },
  {
    id: "assets", resource: "Assets", en: "Assets", sl: "Sredstva",
    features: [{ id: "fleet", en: "Vehicles", sl: "Vozila" }, { id: "tools", en: "Tools", sl: "Orodje" }, settings],
  },
  {
    id: "finance", resource: "Finance", en: "Finance", sl: "Finance",
    features: [
      { id: "invoices", en: "Invoices", sl: "Računi", components: [{ id: "amounts", en: "Invoice amounts", sl: "Zneski računov" }] },
      { id: "cashflow", en: "Cash flow", sl: "Denarni tok", components: [{ id: "amounts", en: "Income, expenses and result", sl: "Prihodki, odhodki in rezultat" }] },
      { id: "balance-sheet", en: "Balance sheet", sl: "Bilanca", components: [{ id: "amounts", en: "Balance sheet amounts", sl: "Zneski bilance" }] },
      settings,
    ],
  },
  {
    id: "business", resource: "Business", en: "Running the firm", sl: "Poslovanje",
    features: [
      { id: "external", en: "Outside partners (investors, architects, supervisors)", sl: "Zunanji sodelavci (investitorji, arhitekti, nadzorniki)", personal: true },
      { id: "users", en: "People", sl: "Uporabniki", write: "Permissions.Users.Update", noRead: true, personal: true },
      { id: "groups", en: "Groups", sl: "Skupine", write: "Permissions.Groups.Update", noRead: true },
      { id: "roles", en: "Roles and permissions", sl: "Vloge in pravice", write: "Permissions.Roles.Update", noRead: true },
      { id: "sessions", en: "Sign-ins of the firm", sl: "Prijave v podjetju", read: "Permissions.Sessions.ViewAll", noWrite: true },
      { id: "branding", en: "Name, logo and colours", sl: "Ime, logotip in barve", write: "Permissions.Tenants.UpdateTheme", noRead: true },
      { id: "billing", en: "Subscription and invoices", sl: "Naročnina in računi", read: "Permissions.Billing.View", noWrite: true },
      { id: "api-keys", en: "API keys", sl: "Ključi API", read: "Permissions.ServiceAccounts.View", noWrite: true },
      { id: "audit", en: "Event log", sl: "Dnevnik dogodkov", noWrite: true },
      { id: "gdpr", en: "Data protection (GDPR)", sl: "Varstvo osebnih podatkov (GDPR)" },
    ],
  },
];

const pascal = (id: string) =>
  id
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");

export type Kind = "read" | "write";
export type Leaf = { name: string; module: string; feature: string; component?: string; kind: Kind };

const nameOf = (m: PermModule, f: PermFeature, c: PermComponent | undefined, kind: Kind): string => {
  if (!c && kind === "read" && f.read) return f.read;
  if (!c && kind === "write" && f.write) return f.write;
  return `Permissions.${m.resource}.${pascal(f.id)}${c ? `.${pascal(c.id)}` : ""}.${kind === "read" ? "Read" : "Write"}`;
};

/** Every permission of the product that a role can hold, in the order of the tree. */
export const LEAVES: Leaf[] = TREE.flatMap((m) =>
  m.features.flatMap((f) => {
    const rows: Leaf[] = [];
    const add = (c: PermComponent | undefined, noRead?: boolean, noWrite?: boolean) => {
      if (!noRead) rows.push({ name: nameOf(m, f, c, "read"), module: m.id, feature: f.id, component: c?.id, kind: "read" });
      if (!noWrite) rows.push({ name: nameOf(m, f, c, "write"), module: m.id, feature: f.id, component: c?.id, kind: "write" });
    };
    add(undefined, f.noRead, f.noWrite);
    for (const c of f.components ?? []) add(c);
    return rows;
  }),
);

export const permissionName = (module: string, feature: string, kind: Kind, component?: string): string | undefined =>
  LEAVES.find((l) => l.module === module && l.feature === feature && l.component === component && l.kind === kind)?.name;

/** What every member of the tenant holds, whatever the roles: their inbox, chat, files, the user pickers, their sessions. */
export const BASIC_PERMISSIONS = [
  "Permissions.Notifications.Inbox.View",
  "Permissions.Chat.Channels.View",
  "Permissions.Files.Upload",
  "Permissions.Users.View",
  "Permissions.Users.Pick",
  "Permissions.Sessions.View",
  "Permissions.Impersonation.Respond",
  "Permissions.Tenants.ViewTheme",
] as const;

/** What belongs to running the firm: people, groups, roles, brand, billing, keys, the event log, data protection. */
export const ADMIN_PERMISSIONS: readonly string[] = LEAVES.filter((l) => l.module === "business").map((l) => l.name);

const RESOURCE = Object.fromEntries(TREE.map((m) => [m.id, m.resource])) as Record<string, string>;

/** Derived, never given: the module's pages open (`View`, any permission of the module) and its setup may change (`Manage`). */
export const viewOf = (module: ModuleId) => `Permissions.${RESOURCE[module]}.View`;
export const manageOf = (module: ModuleId) => `Permissions.${RESOURCE[module]}.Manage`;

/** The permissions a person holds: the ones given (write includes read), what every member holds, and the derived `View` and `Manage`. */
export function withDerived(given: readonly string[]): string[] {
  const all = new Set<string>([...BASIC_PERMISSIONS, ...given]);
  for (const l of LEAVES) {
    if (l.kind !== "write" || !all.has(l.name)) continue;
    const read = permissionName(l.module, l.feature, "read", l.component);
    if (read) all.add(read);
  }
  for (const module of MODULES) {
    if (LEAVES.some((l) => l.module === module && all.has(l.name))) all.add(viewOf(module));
    const setup = permissionName(module, "settings", "write");
    if (setup && all.has(setup)) all.add(manageOf(module));
  }
  return [...all];
}

/** Every permission of the product, in the order the roles page lists them. */
export const ALL_PERMISSIONS: readonly string[] = [...LEAVES.map((l) => l.name), ...BASIC_PERMISSIONS];

/** The module a menu address belongs to (`/hrm/hours` is `hrm`), or null for an address outside the modules. */
export function moduleOf(path: string): ModuleId | null {
  const first = path.split("/")[1];
  return (MODULES as readonly string[]).includes(first ?? "") ? (first as ModuleId) : null;
}

/** The feature of a menu address (`/hrm/hours/new` is `hours`), or null for an overview and for an address outside the modules. */
export function featureOf(path: string): { module: ModuleId; feature: string } | null {
  const module = moduleOf(path);
  const feature = path.split("/")[2];
  if (module === null || !feature) return null;
  return TREE.find((m) => m.id === module)?.features.some((f) => f.id === feature) ? { module, feature } : null;
}

/** The permission a menu address needs: the feature's read, and for an overview any permission of the module. */
export function permissionOf(path: string): string | undefined {
  const module = moduleOf(path);
  if (module === null) return undefined;
  const f = featureOf(path);
  return f ? permissionName(f.module, f.feature, "read") : viewOf(module);
}

/** The write permission of the feature a path belongs to; undefined for an address that has none (an overview). */
export function writePermissionOf(path: string): string | undefined {
  const parts = path.split("/");
  if (parts[1] === "business") return permissionName("business", parts[2] ?? "", "write");
  const f = featureOf(path);
  return f ? permissionName(f.module, f.feature, "write") : undefined;
}

/** True when the page at `path` shows personal data, so the data-protection record logs who opened it. */
export function isPersonalPath(path: string): boolean {
  const f = featureOf(path);
  if (f) return TREE.find((m) => m.id === f.module)?.features.find((x) => x.id === f.feature)?.personal === true;
  return path.startsWith("/identity/users");
}

/** The permission that shows the prices and amounts of a quote. */
export const QUOTE_PRICE_READ = permissionName("quotes", "projects", "read", "price") ?? "";

/** A part of a page that shows money. Each is a component permission of the tree, so a role can give a page and keep its amounts back. */
export const AMOUNT_SCOPES = [
  "quotes.projects.price",
  "crm.customers.finance",
  "crm.contracts.amounts",
  "construction.sites.finance",
  "construction.deliveries.amounts",
  "construction.measurements.amounts",
  "construction.extras.amounts",
  "hrm.employees.rate",
  "finance.invoices.amounts",
  "finance.cashflow.amounts",
  "finance.balance-sheet.amounts",
] as const;
export type AmountScope = (typeof AMOUNT_SCOPES)[number];

/** A part of a page that shows other people's data: without it a person sees their own only (GDPR data minimisation). */
export const PEOPLE_SCOPES = [
  "hrm.hours.everyone",
  "hrm.leave.everyone",
  "hrm.forms.everyone",
  "hrm.employees.documents",
  "hrm.subcontractors.documents",
  "hrm.students.documents",
] as const;
export type PeopleScope = (typeof PEOPLE_SCOPES)[number];
export type ComponentScope = AmountScope | PeopleScope;

/** The read permission of a component scope (`construction.sites.finance`). */
export function amountPermission(scope: ComponentScope): string {
  const [module = "", feature = "", component = ""] = scope.split(".");
  return permissionName(module, feature, "read", component) ?? "";
}

/** True when a person holding `permissions` may open the page at `path` (its menu item's permission); an address outside the modules is not decided here. */
export function canOpen(permissions: readonly string[], path: string): boolean {
  const needed = permissionOf(path.split("?")[0] ?? path);
  return needed === undefined || permissions.includes(needed);
}
