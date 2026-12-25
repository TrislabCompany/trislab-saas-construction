import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { InstallApp } from "@/components/install-app";
import { Sheet, SheetContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SidebarNavBody } from "@/components/layout/sidebar";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { findSectionForPath } from "@/components/layout/nav-data";
import { MobileNavContext, useMobileNav } from "@/components/layout/mobile-nav-context";

// The whole menu on a phone and a tablet: it fills the screen, with the same modules and words as the sidebar and rows a
// glove can hit. The bottom bar opens it (bottom-nav.tsx).

export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);
  return <MobileNavContext.Provider value={value}>{children}</MobileNavContext.Provider>;
}

/** The menu itself: mount it once inside the provider. It closes on a route change. */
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
    // Only a change of the path closes the menu, not a new setOpen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="w-full border-0 p-0 pt-[env(safe-area-inset-top)] sm:w-96 sm:border-r">
        <DialogTitle className="sr-only">{t("nav.primary")}</DialogTitle>
        <DialogDescription className="sr-only">{t("nav.primaryDescription")}</DialogDescription>
        <div className="flex h-16 shrink-0 items-center pl-5 pr-16">
          <SidebarBrand collapsed={false} />
        </div>
        <SidebarNavBody openSection={openSection} setOpenSection={setOpenSection} onNavigate={() => setOpen(false)} />
        <div className="border-t border-border px-5 pb-[env(safe-area-inset-bottom)] empty:hidden">
          <InstallApp compact />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** The dashboard's top bar has the button of the menu; here it is in the bottom bar, so the top bar shows none. */
export function MobileNavTrigger() {
  return null;
}
