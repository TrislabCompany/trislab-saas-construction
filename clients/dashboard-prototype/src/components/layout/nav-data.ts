import {
  BookOpenText,
  CalendarRange,
  Contact,
  FolderKanban,
  Funnel,
  HardHat,
  LayoutDashboard,
  MapPin,
  Megaphone,
  MessageSquare,
  FileText,
  Receipt,
  Ruler,
  Timer,
  Truck,
  UserRound,
  UsersRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { ParseKeys } from "i18next";
import { isGranted, type RouteGate } from "@/auth/route-gate";

// The menu of Construction, in the shape of the dashboard's own nav-data.ts (the sidebar, the phone menu, the command
// palette and the route guards read the same exports). It is the whole product on one page: the menu is grouped by
// the business module a page belongs to (CRM, Construction, HRM, Finance), and a page that is planned and not built
// yet is in the menu too and opens a "not built yet" page (`planned: true`). Settings is not here: it is in the profile
// menu of the top bar, the one place for it.
//
// The modules are the units the backend is made of (docs/prototypes.md, "Menu and modules"): a page of one module reads
// another module's data only through its Contracts, as a project reads its client from CRM.

export type NavSpec = {
  to: string;
  /** `common` namespace key resolved at render time (labels localize live). */
  labelKey: ParseKeys<"common">;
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
  icon: LucideIcon;
  items: NavSpec[];
};

export const topNavTop: NavSpec[] = [
  { to: "/overview", labelKey: "nav.overview", icon: LayoutDashboard, planned: true, hintKey: "planned.overview" },
];

export const topNavBottom: NavSpec[] = [];

export const sections: NavSection[] = [
  {
    id: "crm",
    captionKey: "nav.section.crm",
    icon: Contact,
    items: [
      { to: "/clients", labelKey: "nav.clients", icon: Users, planned: true, hintKey: "planned.clients" },
      { to: "/enquiries", labelKey: "nav.enquiries", icon: Funnel, planned: true, hintKey: "planned.enquiries" },
    ],
  },
  {
    id: "construction",
    captionKey: "nav.section.construction",
    icon: HardHat,
    items: [
      { to: "/projects", labelKey: "nav.projects", icon: FolderKanban },
      { to: "/quotes", labelKey: "nav.quotes", icon: FileText, planned: true, hintKey: "planned.quotes" },
      { to: "/sites", labelKey: "nav.sites", icon: MapPin, planned: true, hintKey: "planned.sites" },
      { to: "/diary", labelKey: "nav.diary", icon: HardHat },
      { to: "/prices", labelKey: "nav.priceList", icon: BookOpenText },
      { to: "/schedule", labelKey: "nav.schedule", icon: CalendarRange, planned: true, hintKey: "planned.schedule" },
      { to: "/measurements", labelKey: "nav.measurements", icon: Ruler, planned: true, hintKey: "planned.measurements" },
      { to: "/equipment", labelKey: "nav.equipment", icon: Truck, planned: true, hintKey: "planned.equipment" },
    ],
  },
  {
    id: "hrm",
    captionKey: "nav.section.hrm",
    icon: UsersRound,
    items: [
      { to: "/employees", labelKey: "nav.employees", icon: UserRound, planned: true, hintKey: "planned.employees" },
      { to: "/hours", labelKey: "nav.hours", icon: Timer },
      { to: "/announcements", labelKey: "nav.announcements", icon: Megaphone, planned: true, hintKey: "planned.announcements" },
      { to: "/chat", labelKey: "nav.chat", icon: MessageSquare, planned: true, hintKey: "planned.chat" },
    ],
  },
  {
    id: "finance",
    captionKey: "nav.section.finance",
    icon: Receipt,
    items: [{ to: "/invoices", labelKey: "nav.invoices", icon: Receipt, planned: true, hintKey: "planned.invoices" }],
  },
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

/** Construction has its own colour and type: a person chooses the scheme, density and motion, a tenant its brand. */
export const APPEARANCE_CHOICES = { accent: false, font: false };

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
