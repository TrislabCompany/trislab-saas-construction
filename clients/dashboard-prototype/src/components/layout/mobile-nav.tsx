import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SidebarNavBody } from "@/components/layout/sidebar";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { findSectionForPath } from "@/components/layout/nav-data";
import { cn } from "@/lib/cn";
import { MobileNavContext, useMobileNav } from "@/components/layout/mobile-nav-context";

// The dashboard's menu drawer, with one change: the brand row is the sidebar's own (the firm's name and logo, else
// "Construction"), so the phone and the desktop say the same, and the "v0.1 · dashboard" footer is gone.

export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);
  return <MobileNavContext.Provider value={value}>{children}</MobileNavContext.Provider>;
}

/** The drawer itself: mount it once inside the provider. It closes on a route change. */
export function MobileNavRoot() {
  const { t } = useTranslation("common");
  const { open, setOpen } = useMobileNav();
  const location = useLocation();

  const [openSection, setOpenSection] = useState<string | null>(() => findSectionForPath(location.pathname));

  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    setOpenSection(findSectionForPath(location.pathname));
  }

  useEffect(() => {
    setOpen(false);
    // Only a change of the path closes the drawer, not a new setOpen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="flex flex-col p-0">
        <DialogTitle className="sr-only">{t("nav.primary")}</DialogTitle>
        <DialogDescription className="sr-only">{t("nav.primaryDescription")}</DialogDescription>
        <div className="flex h-14 shrink-0 items-center border-b border-[var(--color-border)] pl-4 pr-12">
          <SidebarBrand collapsed={false} />
        </div>

        <SidebarNavBody
          collapsed={false}
          openSection={openSection}
          setOpenSection={setOpenSection}
          onNavigate={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  );
}

/** The hamburger button, shown below `md`: the first child of the top bar. */
export function MobileNavTrigger({ className }: { className?: string }) {
  const { t } = useTranslation("common");
  const { setOpen } = useMobileNav();
  const onClick = useCallback(() => setOpen(true), [setOpen]);
  return (
    <button
      type="button"
      aria-label={t("nav.openMenu")}
      onClick={onClick}
      className={cn(
        "grid h-9 w-9 cursor-pointer place-items-center rounded-md md:hidden",
        "text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)] hover:text-[var(--color-foreground)]",
        "transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out-cubic)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
        className,
      )}
    >
      <Menu className="h-4 w-4" aria-hidden />
    </button>
  );
}
