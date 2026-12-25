import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu, Plus } from "lucide-react";
import { useAuth } from "@/auth/use-auth";
import { useMobileNav } from "@/components/layout/mobile-nav-context";
import { allItems, visibleItems, type NavSpec } from "@/components/layout/nav-data";
import { QuickAdd, useQuickActions } from "@/components/layout/quick-add";
import { cn } from "@/lib/cn";

// The bar at the thumb on a phone and a tablet: the three places a person goes to most, Add in the middle, and the whole
// menu. Which three follows what the person may open: a worker gets the sites and the hours, an accountant the invoices
// and the customers.
const PLACES = ["/overview", "/construction/sites", "/hrm/hours", "/finance/invoices", "/crm/customers", "/construction/defects", "/construction/tasks"];

// The size of the word follows the width of the screen, so "Baustellen" fits a small phone also with the largest text.
const CELL = "flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-px text-[min(0.75rem,3.4vw)] font-semibold";

export function BottomNav() {
  const { t } = useTranslation("common");
  const { user } = useAuth();
  const { open, setOpen } = useMobileNav();
  const [adding, setAdding] = useState(false);
  const canAdd = useQuickActions().length > 0;
  const places = visibleItems(
    PLACES.map((to) => allItems.find((i) => i.to === to)).filter((i): i is NavSpec => i !== undefined),
    user?.permissions ?? [],
  ).slice(0, 3);
  const before = places.slice(0, 2);
  const after = places.slice(2);

  return (
    <div data-bottom-nav data-app-chrome className="shrink-0 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden">
      <nav aria-label={t("nav.quick")} className="mx-auto flex max-w-xl items-stretch">
        {before.map((item) => (
          <Place key={item.to} item={item} />
        ))}
        {canAdd && (
          <button type="button" onClick={() => setAdding(true)} aria-haspopup="dialog" className={cn(CELL, "text-foreground")}>
            <span className="grid h-8 w-14 place-items-center rounded-full bg-primary text-primary-foreground">
              <Plus className="size-6" aria-hidden="true" />
            </span>
            {t("add.button")}
          </button>
        )}
        {after.map((item) => (
          <Place key={item.to} item={item} />
        ))}
        <button type="button" onClick={() => setOpen(true)} aria-label={t("nav.openMenu")} aria-haspopup="dialog" aria-expanded={open} className={cn(CELL, "text-muted-foreground")}>
          <span className="grid h-8 place-items-center">
            <Menu className="size-6" aria-hidden="true" />
          </span>
          {t("nav.menu")}
        </button>
      </nav>
      <QuickAdd open={adding} onOpenChange={setAdding} />
    </div>
  );
}

function Place({ item }: { item: NavSpec }) {
  const { t } = useTranslation("common");
  const Icon = item.icon;
  return (
    <NavLink to={item.to} className={({ isActive }) => cn(CELL, isActive ? "text-primary-text" : "text-muted-foreground")}>
      {({ isActive }) => (
        <>
          <span className={cn("grid h-8 w-14 place-items-center rounded-full", isActive && "bg-primary-soft")}>
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <span className="max-w-full truncate">{t(item.labelKey)}</span>
        </>
      )}
    </NavLink>
  );
}
