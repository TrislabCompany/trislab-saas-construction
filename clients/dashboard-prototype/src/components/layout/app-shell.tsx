import { NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";
import { LanguageSwitch, cn } from "@trislabcompany/framework-ui";
import { changeLanguage } from "@/i18n";
import { NAV_ITEMS } from "./nav";
import { ThemeToggle } from "./theme-toggle";

// framework-ui's switch is an unstyled `<span><label/><select/></span>`: the label stays for screen readers only.
const languageSwitchClass =
  "inline-flex [&_label]:sr-only [&_select]:h-11 [&_select]:rounded-md [&_select]:border [&_select]:border-input [&_select]:bg-card [&_select]:px-2 [&_select]:text-base [&_select]:text-foreground [&_select]:focus-visible:outline-2 [&_select]:focus-visible:outline-offset-2 [&_select]:focus-visible:outline-ring";

export function AppShell() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-full flex-col lg:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        {t("skipToContent")}
      </a>

      {/* Desktop: a slim rail. */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface-1 lg:flex">
        <div className="px-6 pb-6 pt-7 font-display text-2xl font-semibold tracking-tight">{t("brand.name")}</div>
        <nav aria-label={t("nav.label")} className="flex-1 px-3">
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      "relative flex h-11 items-center gap-3 rounded-md px-3 text-base font-medium text-foreground",
                      "hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      isActive &&
                        "bg-primary-soft font-semibold text-primary-text before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-primary",
                    )
                  }
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {t(label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-border p-4">
          <LanguageSwitch changeLanguage={changeLanguage} label={t("language")} className={languageSwitchClass} />
          <ThemeToggle />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Phone: the brand and the two switches; the five places are in the bar at the bottom. */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
          <span className="font-display text-xl font-semibold tracking-tight">{t("brand.name")}</span>
          <div className="flex items-center gap-2">
            <LanguageSwitch changeLanguage={changeLanguage} label={t("language")} className={languageSwitchClass} />
            <ThemeToggle />
          </div>
        </header>

        <p className="flex items-center gap-2 border-b border-border bg-muted px-4 py-2 text-sm text-muted-foreground lg:px-10">
          <Info className="size-4 shrink-0" aria-hidden="true" />
          {t("prototype.banner")}
        </p>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 outline-none lg:px-10 lg:pb-12 lg:pt-10">
          <Outlet />
        </main>
      </div>

      {/* Phone: the five places, each a full-height touch target. */}
      <nav
        aria-label={t("nav.label")}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn(
                    "relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-medium text-muted-foreground",
                    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    isActive &&
                      "font-semibold text-primary-text before:absolute before:inset-x-3 before:top-0 before:h-1 before:rounded-b-full before:bg-primary",
                  )
                }
              >
                <Icon className="size-6" aria-hidden="true" />
                {t(label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
