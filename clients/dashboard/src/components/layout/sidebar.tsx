import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "@/auth/use-auth";
<<<<<<< this repository
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { findSectionForPath, topNavBottom, topNavTop, visibleItems, visibleSections, type NavSection, type NavSpec } from "@/components/layout/nav-data";
import { cn } from "@/lib/cn";

// The menu of a wide screen. A module has
// its icon, its pages are words under it, and the page you are on is the only thing with a colour. On a phone and a
// tablet the bottom bar and the full-screen menu take its place (bottom-nav.tsx, mobile-nav.tsx).
=======
import {
  findSectionForPath,
  navText,
  topNavBottom,
  topNavTop,
  visibleItems,
  visibleSections,
  type NavSection,
  type NavSpec,
} from "@/components/layout/nav-data";
>>>>>>> v0.3.1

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
      {visibleItems(topNavTop, permissions).map(({ to, labelKey, icon: Icon }) => (
        <NavLink key={to} to={to} aria-label={t(labelKey)} title={t(labelKey)} className={({ isActive }) => cn(cell, isActive ? ACTIVE : IDLE)}>
          <Icon className="size-5" aria-hidden="true" />
        </NavLink>
      ))}
      {visibleSections(permissions).map(({ id, captionKey, icon: Icon }) => (
        <button key={id} type="button" aria-label={t(captionKey)} title={t(captionKey)} onClick={() => onOpen(id)} className={cn(cell, current === id ? ACTIVE : IDLE)}>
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
<<<<<<< this repository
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
=======
    <div
      className={cn(
        // The "card" treatment for the open state — distinct surface,
        // tone-soft border, gentle inner highlight, comfortable
        // padding. Closed state is borderless and sits flush so the
        // sidebar reads as a list of section labels. Animate every
        // chrome property (bg, border, padding, shadow) so the card
        // materialises rather than snapping in.
        "rounded-lg",
        "transition-[background-color,border-color,box-shadow,padding] duration-[var(--duration-default)] ease-[var(--ease-out-cubic)]",
        isOpen
          ? "border border-[var(--color-border)] bg-[var(--color-muted)] p-1.5"
          : "border border-transparent p-0",
      )}
    >
      {/* Section header. Structured to mirror NavItemLink — same height,
          same gap, same padding, same icon size, same text-sm/medium —
          so the sidebar reads as one consistent typographic system.
          Differentiation from a nav item is carried by the trailing
          chevron + the card-surface treatment when this section is
          active, not by font/size shifts. */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`nav-section-${section.id}`}
        className={cn(
          "flex h-9 w-full cursor-pointer items-center gap-3 rounded-md px-3",
          "text-left text-sm font-medium",
          "transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out-cubic)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
          isOpen
            ? "text-[var(--color-foreground)]"
            : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)] hover:text-[var(--color-foreground)]",
        )}
      >
        <SectionIcon className="h-4 w-4 shrink-0" aria-hidden />
        <span className="flex-1 truncate">{navText(t, section.captionKey, section.ns)}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "h-3.5 w-3.5 shrink-0 transition-transform duration-[var(--duration-default)] ease-[var(--ease-out-cubic)]",
            isOpen ? "rotate-180 text-[var(--color-foreground)]" : "rotate-0 text-[var(--color-muted-foreground)]",
          )}
        />
      </button>

      {/* Items panel — animated open/close via the grid-template-rows
          0fr ↔ 1fr trick. The wrapper is a CSS grid with a single
          implicit row whose track size animates between 0fr (closed,
          panel collapses) and 1fr (open, panel takes its natural
          height). The inner div needs `overflow: hidden` + `min-h-0`
          so the contents are clipped during the transition rather
          than overflowing into the next section. Items also fade in
          with a tiny delay so the slide and the visual reveal stay
          in lockstep. */}
      <div
        id={`nav-section-${section.id}`}
        className={cn(
          "grid",
          "transition-[grid-template-rows,margin-top] duration-[var(--duration-default)] ease-[var(--ease-out-cubic)]",
          isOpen ? "mt-1 grid-rows-[1fr]" : "mt-0 grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            aria-hidden={!isOpen}
            className={cn(
              "space-y-0.5",
              "transition-opacity ease-[var(--ease-out-cubic)]",
              isOpen
                ? "opacity-100 duration-[var(--duration-default)] delay-[80ms]"
                : "opacity-0 duration-[var(--duration-fast)]",
            )}
          >
            {section.items.map((item) => (
              <NavItemLink key={item.to} item={item} collapsed={false} indent onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      </div>
    </div>
>>>>>>> v0.3.1
  );
}

function TopLink({ item, onNavigate }: { item: NavSpec; onNavigate?: () => void }) {
  const { t } = useTranslation("common");
  const Icon = item.icon;
<<<<<<< this repository
=======
  const label = navText(t, item.labelKey, item.ns);
>>>>>>> v0.3.1
  return (
    <NavLink to={item.to} onClick={onNavigate} className={({ isActive }) => cn(ROW, "font-semibold", isActive ? ACTIVE : IDLE)}>
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      {t(item.labelKey)}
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
        <span className="min-w-0 flex-1">{t(section.captionKey)}</span>
        <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
      </button>
      <ul id={panel} hidden={!isOpen} className="pb-2 pl-8">
        {section.items.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} onClick={onNavigate} className={({ isActive }) => cn(ROW, "min-h-[calc(var(--control-h)-0.25rem)]", isActive ? ACTIVE : IDLE)}>
              {t(item.labelKey)}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
