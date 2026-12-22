import { BookOpenText, FolderKanban, HardHat, Settings, Timer } from "lucide-react";
import type { ParseKeys } from "i18next";
import { isGranted, type RouteGate } from "@/auth/route-gate";

// The menu of Construction, in the shape of the dashboard's own nav-data.ts (the sidebar, the phone menu, the command
// palette and the route guards read the same exports). The product has few places, so there are no sections: four
// things a builder does every week, and Settings at the foot.

export type NavSpec = {
  to: string;
  /** `common` namespace key resolved at render time (labels localize live). */
  labelKey: ParseKeys<"common">;
  icon: React.ComponentType<{ className?: string }>;
  perm?: string;
  anyPerm?: readonly string[];
};

export type NavSection = {
  id: string;
  captionKey: ParseKeys<"common">;
  icon: React.ComponentType<{ className?: string }>;
  items: NavSpec[];
};

export const topNavTop: NavSpec[] = [
  { to: "/projects", labelKey: "nav.projects", icon: FolderKanban },
  { to: "/prices", labelKey: "nav.priceList", icon: BookOpenText },
  { to: "/hours", labelKey: "nav.hours", icon: Timer },
  { to: "/diary", labelKey: "nav.diary", icon: HardHat },
];

export const topNavBottom: NavSpec[] = [{ to: "/settings", labelKey: "nav.settings", icon: Settings }];

export const sections: NavSection[] = [];

function isNavItemVisible(item: NavSpec, permissions: readonly string[]): boolean {
  return isGranted(item, permissions);
}

/** The Branding tab of Settings: the permission the tenant /theme endpoints enforce. */
export const BRANDING_GATE: RouteGate = { perm: "Permissions.Tenants.UpdateTheme" };

/** The API keys settings tab: the tenant's service accounts, which their own endpoints gate the same way. */
export const API_KEYS_GATE: RouteGate = { perm: "Permissions.ServiceAccounts.View" };

/** The gate of the page at `to`: its menu item's. Throws for a path without a menu item. */
export function navGate(to: string): RouteGate {
  const item = [...topNavTop, ...topNavBottom, ...sections.flatMap((s) => s.items)].find((i) => i.to === to);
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
