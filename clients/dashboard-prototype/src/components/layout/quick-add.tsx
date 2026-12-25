import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { ParseKeys } from "i18next";
import { ClipboardList, Clock, FilePlus2, FolderPlus, HardHat, ListChecks, NotebookPen, PackageCheck, Receipt, ShieldAlert, type LucideIcon } from "lucide-react";
import { useAuth } from "@/auth/use-auth";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCanOpen } from "@/hooks/use-can-open";
import { writePermissionOf } from "@/lib/permissions";

type Action = { to: string; icon: LucideIcon; labelKey: ParseKeys<"common">; /** The form can start with the site the person is looking at. */ onSite?: boolean };

// What a person adds, most often first: what happens on a site every day, then the office work.
const ACTIONS: Action[] = [
  { to: "/construction/diary/new", icon: NotebookPen, labelKey: "add.diary", onSite: true },
  { to: "/hrm/hours", icon: Clock, labelKey: "add.hours" },
  { to: "/construction/defects/new", icon: ShieldAlert, labelKey: "add.defect", onSite: true },
  { to: "/construction/tasks/new", icon: ListChecks, labelKey: "add.task", onSite: true },
  { to: "/construction/extras/new", icon: FilePlus2, labelKey: "add.extra", onSite: true },
  { to: "/construction/deliveries/new", icon: PackageCheck, labelKey: "add.delivery", onSite: true },
  { to: "/construction/orders/new", icon: ClipboardList, labelKey: "add.order", onSite: true },
  { to: "/quotes/projects/new", icon: FolderPlus, labelKey: "add.project" },
  { to: "/construction/sites/new", icon: HardHat, labelKey: "add.site" },
  { to: "/finance/invoices/new", icon: Receipt, labelKey: "add.invoice" },
];

/** The actions the signed-in person may do. */
// eslint-disable-next-line react-refresh/only-export-components -- the bar shows its button only when there is one
export function useQuickActions(): Action[] {
  const { user } = useAuth();
  const can = useCanOpen();
  return ACTIONS.filter(({ to }) => {
    const needed = writePermissionOf(to);
    return can(to) && (needed === undefined || (user?.permissions.includes(needed) ?? false));
  });
}

/** The one place to add something from anywhere: large rows of an icon and plain words. On the page of a site the form opens for that site. */
export function QuickAdd({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const actions = useQuickActions();
  const site = /^\/construction\/sites\/([^/]+)/.exec(pathname)?.[1];
  const query = site && site !== "new" ? `?site=${site}` : "";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("add.title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("add.hint")}</DialogDescription>
        </DialogHeader>
        <ul className="px-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {actions.map(({ to, icon: Icon, labelKey, onSite }) => (
            <li key={to}>
              <Link to={onSite ? to + query : to} onClick={() => onOpenChange(false)} className="flex min-h-[calc(var(--control-h)+0.25rem)] items-center gap-4 rounded-[var(--radius)] px-3 text-[length:var(--type-row)] font-semibold hover:bg-accent">
                <Icon className="size-6 shrink-0 text-primary-text" aria-hidden="true" />
                {t(labelKey)}
              </Link>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
