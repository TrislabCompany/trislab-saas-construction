import {
  BookOpenText,
  Boxes,
  CalendarDays,
  CalendarOff,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  FilePlus2,
  FileSignature,
  ListChecks,
  Wallet,
  Contact,
  FolderKanban,
  Funnel,
  GraduationCap,
  HardHat,
  Handshake,
  Landmark,
  LayoutDashboard,
  MapPin,
  Megaphone,
  MessageSquare,
  NotebookPen,
  PackageCheck,
  Receipt,
  Route,
  Ruler,
  Store,
  UserSearch,
  Scale,
  LockKeyhole,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Timer,
  TrendingUp,
  Truck,
  UserRound,
  UserRoundCheck,
  UsersRound,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { ParseKeys, TFunction } from "i18next";
import { isGranted, type RouteGate } from "@/auth/route-gate";
import { permissionName, permissionOf } from "@/lib/permissions";

// The menu of Construction, in the shape of the dashboard's own nav-data.ts (the sidebar, the phone menu, the command
// palette and the route guards read the same exports). It is the whole product on one page, grouped by the business
// module a page belongs to, and every address is `/<module>/<feature>`: `/crm/customers`, `/construction/sites`. A page
// that is planned and not built yet is in the menu too and opens a "not built yet" page (`planned: true`). Settings is
// not here: it is in the profile menu of the top bar, the one place for it.
//
// A module is a unit of the backend (docs/prototypes.md, "Menu and modules"). A page of one module reads another
// module's data only through what that module published: a snapshot it keeps and the events that update it (the skill
// `module-link`).

export type NavSpec = {
  to: string;
  /** `common` namespace key resolved at render time (labels localize live). */
  labelKey: ParseKeys<"common">;
  /** Set on the items the dashboard's modules bring; the prototype's own are all in `common`. */
  ns?: "modules";
  icon: LucideIcon;
  perm?: string;
  anyPerm?: readonly string[];
  /** Not built yet: the route shows the "not built yet" page, with `hintKey` saying what it will do. */
  planned?: boolean;
  hintKey?: ParseKeys<"common">;
};

export type NavSection = {
  id: string;
  captionKey: ParseKeys<"common">;
  ns?: "modules";
  icon: LucideIcon;
  items: NavSpec[];
};

/** The dashboard's `navText`, which its sidebar and bottom bar call: every text of the prototype's menu is in `common`. */
export function navText(t: TFunction<"common">, key: ParseKeys<"common">, ns?: "modules"): string {
  if (ns) return (t as unknown as (k: string, o: { ns: string }) => string)(key, { ns });
  return t(key);
}

/** The owner's dashboard: not a module, the view over all of them. */
export const topNavTop: NavSpec[] = [{ to: "/overview", labelKey: "nav.overview", icon: LayoutDashboard }];

export const topNavBottom: NavSpec[] = [];

const moduleSections: NavSection[] = [
  {
    id: "crm",
    captionKey: "nav.section.crm",
    icon: Contact,
    items: [
      { to: "/crm/overview", labelKey: "nav.overviewOf", icon: LayoutDashboard },
      { to: "/crm/customers", labelKey: "nav.customers", icon: Users },
      { to: "/crm/merchants", labelKey: "nav.merchants", icon: Store },
      { to: "/crm/enquiries", labelKey: "nav.enquiries", icon: Funnel },
      { to: "/crm/contracts", labelKey: "nav.contracts", icon: FileSignature },
      { to: "/crm/settings", labelKey: "nav.setup", icon: SlidersHorizontal },
    ],
  },
  {
    id: "quotes",
    captionKey: "nav.section.quotes",
    icon: Handshake,
    items: [
      { to: "/quotes/overview", labelKey: "nav.overviewOf", icon: LayoutDashboard },
      { to: "/quotes/projects", labelKey: "nav.projects", icon: FolderKanban },
      { to: "/quotes/prices", labelKey: "nav.priceList", icon: BookOpenText },
      { to: "/quotes/settings", labelKey: "nav.setup", icon: SlidersHorizontal },
    ],
  },
  {
    id: "construction",
    captionKey: "nav.section.construction",
    icon: HardHat,
    items: [
      { to: "/construction/overview", labelKey: "nav.overviewOf", icon: LayoutDashboard },
      { to: "/construction/sites", labelKey: "nav.sites", icon: MapPin },
      { to: "/construction/diary", labelKey: "nav.diary", icon: NotebookPen },
      { to: "/construction/deliveries", labelKey: "nav.deliveries", icon: PackageCheck },
      { to: "/construction/defects", labelKey: "nav.defects", icon: ShieldAlert },
      { to: "/construction/extras", labelKey: "nav.extras", icon: FilePlus2 },
      { to: "/construction/measurements", labelKey: "nav.measurements", icon: Ruler },
      { to: "/construction/tasks", labelKey: "nav.tasks", icon: ListChecks },
      { to: "/construction/orders", labelKey: "nav.orders", icon: ClipboardList },
      { to: "/construction/trips", labelKey: "nav.trips", icon: Route },
      { to: "/construction/engineers", labelKey: "nav.engineers", icon: UserSearch },
      { to: "/construction/settings", labelKey: "nav.setup", icon: SlidersHorizontal },
    ],
  },
  {
    id: "schedule",
    captionKey: "nav.section.schedule",
    icon: CalendarRange,
    items: [
      { to: "/schedule/overview", labelKey: "nav.overviewOf", icon: LayoutDashboard },
      { to: "/schedule/planner", labelKey: "nav.planner", icon: CalendarRange },
      { to: "/schedule/calendar", labelKey: "nav.calendar", icon: CalendarDays },
      { to: "/schedule/settings", labelKey: "nav.setup", icon: SlidersHorizontal },
    ],
  },
  {
    id: "hrm",
    captionKey: "nav.section.hrm",
    icon: UsersRound,
    items: [
      { to: "/hrm/overview", labelKey: "nav.overviewOf", icon: LayoutDashboard },
      { to: "/hrm/employees", labelKey: "nav.employees", icon: UserRound },
      { to: "/hrm/subcontractors", labelKey: "nav.subcontractors", icon: Wrench },
      { to: "/hrm/students", labelKey: "nav.students", icon: GraduationCap },
      { to: "/hrm/hours", labelKey: "nav.hours", icon: Timer },
      { to: "/hrm/timesheets", labelKey: "nav.timesheets", icon: ClipboardList },
      { to: "/hrm/leave", labelKey: "nav.leave", icon: CalendarOff },
      { to: "/hrm/payroll", labelKey: "nav.payroll", icon: Wallet },
      { to: "/hrm/forms", labelKey: "nav.forms", icon: ClipboardCheck },
      { to: "/hrm/announcements", labelKey: "nav.announcements", icon: Megaphone },
      { to: "/hrm/chat", labelKey: "nav.chat", icon: MessageSquare },
      { to: "/hrm/settings", labelKey: "nav.setup", icon: SlidersHorizontal },
    ],
  },
  {
    id: "assets",
    captionKey: "nav.section.assets",
    icon: Boxes,
    items: [
      { to: "/assets/overview", labelKey: "nav.overviewOf", icon: LayoutDashboard },
      { to: "/assets/fleet", labelKey: "nav.fleet", icon: Truck },
      { to: "/assets/tools", labelKey: "nav.tools", icon: Wrench },
      { to: "/assets/settings", labelKey: "nav.setup", icon: SlidersHorizontal },
    ],
  },
  {
    id: "finance",
    captionKey: "nav.section.finance",
    icon: Landmark,
    items: [
      { to: "/finance/overview", labelKey: "nav.overviewOf", icon: LayoutDashboard },
      { to: "/finance/invoices", labelKey: "nav.invoices", icon: Receipt },
      { to: "/finance/cashflow", labelKey: "nav.cashflow", icon: TrendingUp },
      { to: "/finance/balance-sheet", labelKey: "nav.balanceSheet", icon: Scale },
      { to: "/finance/settings", labelKey: "nav.setup", icon: SlidersHorizontal },
    ],
  },
];

/** The owner's place, the running of the firm: who is in the company, in which groups, what each role may do, who did
 *  what and when (the event log), and how personal data is kept (GDPR). The people, groups and roles are pages of the
 *  Identity module; the log and the data-protection page are the product's own. Each item has its own permission, so a
 *  role can give a person one of them and not the rest. */
const businessSection: NavSection = {
  id: "business",
  captionKey: "nav.section.business",
  icon: ShieldCheck,
  items: [
    { to: "/identity/users", labelKey: "nav.users", icon: Users, perm: "Permissions.Users.Update" },
    { to: "/identity/groups", labelKey: "nav.groups", icon: UsersRound, perm: "Permissions.Groups.Update" },
    { to: "/identity/roles", labelKey: "nav.roles", icon: ShieldCheck, perm: "Permissions.Roles.Update" },
    { to: "/business/external", labelKey: "nav.external", icon: UserRoundCheck, perm: permissionName("business", "external", "read") },
    { to: "/business/audit", labelKey: "nav.audit", icon: ScrollText, perm: permissionName("business", "audit", "read") },
    { to: "/business/gdpr", labelKey: "nav.gdpr", icon: LockKeyhole, perm: permissionName("business", "gdpr", "read") },
  ],
};

/** Every page of a module needs the module's `View`, its setup page the module's `Manage` (src/lib/permissions.ts). */
export const sections: NavSection[] = [
  ...moduleSections.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, perm: i.perm ?? permissionOf(i.to) })) })),
  businessSection,
];

/** Every place of the menu, in order. */
export const allItems: NavSpec[] = [...topNavTop, ...sections.flatMap((s) => s.items), ...topNavBottom];

function isNavItemVisible(item: NavSpec, permissions: readonly string[]): boolean {
  return isGranted(item, permissions);
}

/** The Branding tab of Settings: the permission the tenant /theme endpoints enforce. */
export const BRANDING_GATE: RouteGate = { perm: "Permissions.Tenants.UpdateTheme" };

/** The API keys settings tab: the tenant's service accounts, which their own endpoints gate the same way. */
export const API_KEYS_GATE: RouteGate = { perm: "Permissions.ServiceAccounts.View" };

/** The name in the sidebar until the tenant sets its own (Settings, Branding), and no "Dashboard" caption under it. */
export const PRODUCT_BRAND = { name: "Construction", caption: false };

/** The bottom bar of a phone shows the first three of these that the person may open. */
export const BOTTOM_NAV_PLACES: readonly string[] = ["/overview", "/construction/sites", "/hrm/hours", "/finance/invoices", "/crm/customers", "/construction/defects", "/construction/tasks"];

/** The gate of the page at `to`: its menu item's. Throws for a path without a menu item. */
export function navGate(to: string): RouteGate {
  const item = allItems.find((i) => i.to === to);
  if (!item) throw new Error(`No menu item for ${to}`);
  return { perm: item.perm, anyPerm: item.anyPerm };
}

export function visibleSections(permissions: readonly string[]): NavSection[] {
  return sections
    .map((s) => ({ ...s, items: s.items.filter((i) => isNavItemVisible(i, permissions)) }))
    .filter((s) => s.items.length > 0);
}

export function visibleItems(items: NavSpec[], permissions: readonly string[]): NavSpec[] {
  return items.filter((i) => isNavItemVisible(i, permissions));
}

export function findSectionForPath(pathname: string): string | null {
  let bestId: string | null = null;
  let bestLen = 0;
  for (const s of sections) {
    for (const item of s.items) {
      if (pathname.startsWith(item.to) && item.to.length > bestLen) {
        bestLen = item.to.length;
        bestId = s.id;
      }
    }
  }
  return bestId;
}

/** The section that holds the item at `to`, for the "not built yet" page. */
export function sectionOf(to: string): NavSection | undefined {
  return sections.find((s) => s.items.some((i) => i.to === to));
}
