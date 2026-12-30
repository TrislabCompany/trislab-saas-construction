import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "@/auth/use-auth";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { findSectionForPath, navText, topNavBottom, topNavTop, visibleItems, visibleSections, type NavSection, type NavSpec } from "@/components/layout/nav-data";
import { cn } from "@/lib/cn";

// The menu of a wide screen. A module has
// its icon, its pages are words under it, and the page you are on is the only thing with a colour. On a phone and a
// tablet the bottom bar and the full-screen menu take its place (bottom-nav.tsx, mobile-nav.tsx).

const COLLAPSED_KEY = "tl.sidebar.collapsed";
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
};

const ROW = "flex min-h-[var(--control-h)] w-full items-center gap-3 rounded-[var(--radius)] px-3 text-left text-base";
const IDLE = "text-foreground hover:bg-accent";
const ACTIVE = "bg-primary-soft font-bold text-primary-text";

export function Sidebar() {
  const { t } = useTranslation("common");
  const location = useLocation();
  const [collapsed, setCollapsedState] = useState(readCollapsed);
  const setCollapsed = useCallback((next: boolean) => {
    setCollapsedState(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, String(next));
    } catch {
      // The choice then lasts until the page is closed.
    }
  }, []);

  // One module is open at a time: the one of the page, until the person opens another.
  const [openSection, setOpenSection] = useState<string | null>(() => findSectionForPath(location.pathname));
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    setOpenSection(findSectionForPath(location.pathname));
  }

  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = t(collapsed ? "sidebar.expand" : "sidebar.collapse");

  return (
    <aside data-app-chrome aria-label={t("nav.primary")} className={cn("hidden shrink-0 flex-col border-r border-border bg-background lg:flex", collapsed ? "w-[4.5rem]" : "w-64")}>
      <div className={cn("flex h-16 shrink-0 items-center gap-2", collapsed ? "justify-center" : "justify-between pl-5 pr-3")}>
        {!collapsed && <SidebarBrand collapsed={false} />}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          title={toggleLabel}
          className="grid size-10 shrink-0 place-items-center rounded-[var(--radius)] text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <Toggle className="size-5" aria-hidden="true" />
        </button>
      </div>
      {collapsed ? (
        <CollapsedNav
          current={findSectionForPath(location.pathname)}
          onOpen={(id) => {
            setCollapsed(false);
            setOpenSection(id);
          }}
        />
      ) : (
        <SidebarNavBody openSection={openSection} setOpenSection={setOpenSection} />
      )}
    </aside>
  );
}

/** The narrow menu: an icon for each module, which opens the menu at that module. */
function CollapsedNav({ current, onOpen }: { current: string | null; onOpen: (id: string) => void }) {
  const { t } = useTranslation("common");
  const { user } = useAuth();
  const permissions = user?.permissions ?? [];
  const cell = "grid min-h-[var(--control-h)] w-full place-items-center rounded-[var(--radius)]";
  return (
    <nav aria-label={t("nav.primary")} className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
      {visibleItems(topNavTop, permissions).map(({ to, labelKey, ns, icon: Icon }) => (
        <NavLink key={to} to={to} aria-label={navText(t, labelKey, ns)} title={navText(t, labelKey, ns)} className={({ isActive }) => cn(cell, isActive ? ACTIVE : IDLE)}>
          <Icon className="size-5" aria-hidden="true" />
        </NavLink>
      ))}
      {visibleSections(permissions).map(({ id, captionKey, ns, icon: Icon }) => (
        <button key={id} type="button" aria-label={navText(t, captionKey, ns)} title={navText(t, captionKey, ns)} onClick={() => onOpen(id)} className={cn(cell, current === id ? ACTIVE : IDLE)}>
          <Icon className="size-5" aria-hidden="true" />
        </button>
      ))}
    </nav>
  );
}

/** The menu itself, shared by the sidebar and the full-screen menu of a phone. */
export function SidebarNavBody({ openSection, setOpenSection, onNavigate }: { openSection: string | null; setOpenSection: Dispatch<SetStateAction<string | null>>; onNavigate?: () => void }) {
  const { t } = useTranslation("common");
  const { user } = useAuth();
  const permissions = user?.permissions ?? [];
  return (
    <nav aria-label={t("nav.primary")} className="flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 pb-6">
      {visibleItems(topNavTop, permissions).map((item) => (
        <TopLink key={item.to} item={item} onNavigate={onNavigate} />
      ))}
      {visibleSections(permissions).map((section) => (
        <Section key={section.id} section={section} isOpen={openSection === section.id} onToggle={() => setOpenSection((now) => (now === section.id ? null : section.id))} onNavigate={onNavigate} />
      ))}
      {visibleItems(topNavBottom, permissions).map((item) => (
        <TopLink key={item.to} item={item} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}

function TopLink({ item, onNavigate }: { item: NavSpec; onNavigate?: () => void }) {
  const { t } = useTranslation("common");
  const Icon = item.icon;
  return (
    <NavLink to={item.to} onClick={onNavigate} className={({ isActive }) => cn(ROW, "font-semibold", isActive ? ACTIVE : IDLE)}>
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      {navText(t, item.labelKey, item.ns)}
    </NavLink>
  );
}

function Section({ section, isOpen, onToggle, onNavigate }: { section: NavSection; isOpen: boolean; onToggle: () => void; onNavigate?: () => void }) {
  const { t } = useTranslation("common");
  const Icon = section.icon;
  const panel = `nav-section-${section.id}`;
  return (
    <div>
      <button type="button" onClick={onToggle} aria-expanded={isOpen} aria-controls={panel} className={cn(ROW, IDLE, "font-semibold")}>
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">{navText(t, section.captionKey, section.ns)}</span>
        <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
      </button>
      <ul id={panel} hidden={!isOpen} className="pb-2 pl-8">
        {section.items.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} onClick={onNavigate} className={({ isActive }) => cn(ROW, "min-h-[calc(var(--control-h)-0.25rem)]", isActive ? ACTIVE : IDLE)}>
              {navText(t, item.labelKey, item.ns)}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
