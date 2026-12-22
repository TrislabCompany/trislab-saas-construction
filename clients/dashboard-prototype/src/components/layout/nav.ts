import { BookOpen, Clock, FolderOpen, Settings, Tags, type LucideIcon } from "lucide-react";
import type { ParseKeys } from "i18next";

// One list for both navigations: the bottom bar on a phone and the rail on a desktop.
export type NavItem = { to: string; label: ParseKeys<"common">; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { to: "/projects", label: "nav.projects", icon: FolderOpen },
  { to: "/price-list", label: "nav.priceList", icon: Tags },
  { to: "/hours", label: "nav.hours", icon: Clock },
  { to: "/diary", label: "nav.diary", icon: BookOpen },
  { to: "/settings", label: "nav.settings", icon: Settings },
];
