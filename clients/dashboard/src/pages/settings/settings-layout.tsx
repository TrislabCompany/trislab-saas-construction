import type { ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { ParseKeys } from "i18next";
import { useTranslation } from "react-i18next";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/auth/use-auth";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list/entity-shell";
import { API_KEYS_GATE, BRANDING_GATE } from "@/components/layout/nav-data";
import { cn } from "@/lib/cn";

type Tab = { to: string; labelKey: ParseKeys<"settings">; hintKey: ParseKeys<"settings">; perm?: string };

// The dashboard's tabs, with its permissions. No numbers and no icons: the words are enough.
const TABS: Tab[] = [
  { to: "/settings/profile", labelKey: "tab.profile.label", hintKey: "tab.profile.hint" },
  { to: "/settings/security", labelKey: "tab.security.label", hintKey: "tab.security.hint" },
  { to: "/settings/appearance", labelKey: "tab.appearance.label", hintKey: "tab.appearance.hint" },
  { to: "/settings/branding", labelKey: "tab.branding.label", hintKey: "tab.branding.hint", perm: BRANDING_GATE.perm },
  { to: "/settings/notifications", labelKey: "tab.notifications.label", hintKey: "tab.notifications.hint" },
  { to: "/settings/api-keys", labelKey: "tab.apiKeys.label", hintKey: "tab.apiKeys.hint", perm: API_KEYS_GATE.perm },
];

/** The settings: the parts on the left from lg, and in one select on a phone, where six tabs do not fit side by side. */
export function SettingsLayout() {
  const { t } = useTranslation("settings");
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const perms = user?.permissions ?? [];
  const tabs = TABS.filter((tab) => !tab.perm || perms.includes(tab.perm));
  const active = tabs.find((tab) => pathname.startsWith(tab.to)) ?? tabs[0]!;

  return (
    <div className="space-y-6">
      <EntityPageHeader title={t("title")} description={t(active.hintKey)} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
        <div className="lg:hidden">
          <NativeSelect aria-label={t("sectionsNav")} value={active.to} onChange={(event) => void navigate(event.target.value)}>
            {tabs.map((tab) => (
              <option key={tab.to} value={tab.to}>
                {t(tab.labelKey)}
              </option>
            ))}
          </NativeSelect>
        </div>
        <nav aria-label={t("sectionsNav")} className="hidden lg:block">
          <ul className="sticky top-6 space-y-1">
            {tabs.map((tab) => (
              <li key={tab.to}>
                <NavLink
                  to={tab.to}
                  end
                  className={({ isActive }) =>
                    cn("flex min-h-[var(--control-h)] items-center rounded-[var(--radius)] px-3 text-base font-semibold", isActive ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")
                  }
                >
                  {t(tab.labelKey)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 max-w-3xl space-y-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

/** One part of a settings page: a heading, the controls, and what saves them. */
export function SettingsSection({
  title,
  description,
  footer,
  className,
  children,
}: {
  title?: string;
  /** The dashboard's pages pass one; it is not drawn. */
  icon?: LucideIcon;
  description?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("space-y-4 border-t border-border pt-6 first:border-0 first:pt-0", className)}>
      {title && (
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          {description && <p className="max-w-prose text-base text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
      {footer}
    </section>
  );
}
