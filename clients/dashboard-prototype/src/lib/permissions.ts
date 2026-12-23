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

export const TREE: PermModule[] = [
  {
    id: "crm", resource: "Crm", en: "Customers", sl: "Stranke",
    features: [
      { id: "customers", en: "Customers", sl: "Seznam strank", personal: true },
      { id: "enquiries", en: "Enquiries", sl: "Povpraševanja", personal: true },
      { id: "contracts", en: "Contracts", sl: "Pogodbe" },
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
      { id: "sites", en: "Sites", sl: "Gradbišča" },
      { id: "diary", en: "Site diary", sl: "Gradbeni dnevnik" },
      { id: "deliveries", en: "Delivery notes", sl: "Dobavnice" },
      { id: "defects", en: "Defects", sl: "Napake" },
      { id: "measurements", en: "Measurements", sl: "Obračun količin" },
      { id: "tasks", en: "Tasks", sl: "Naloge" },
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
      { id: "employees", en: "Employees", sl: "Zaposleni", personal: true },
      { id: "subcontractors", en: "Subcontractors", sl: "Podizvajalci", personal: true },
      { id: "students", en: "Students", sl: "Študenti", personal: true },
      { id: "hours", en: "Hours", sl: "Ure" },
      { id: "timesheets", en: "Timesheets of the firm", sl: "Evidenca ur podjetja", personal: true },
      { id: "leave", en: "Leave", sl: "Dopust", personal: true },
      { id: "payroll", en: "Pay", sl: "Plače", personal: true },
      { id: "forms", en: "Forms", sl: "Obrazci", personal: true },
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
      { id: "invoices", en: "Invoices", sl: "Računi" },
      { id: "cashflow", en: "Cash flow", sl: "Denarni tok" },
      { id: "balance-sheet", en: "Balance sheet", sl: "Bilanca" },
      settings,
    ],
  },
  {
    id: "business", resource: "Business", en: "Running the firm", sl: "Poslovanje",
    features: [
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
