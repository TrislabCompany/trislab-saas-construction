import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import { getTenantTheme, TENANT_THEME_QUERY_KEY } from "@/api/tenants";
import { PRODUCT_BRAND } from "@/components/layout/nav-data";
import { useTheme } from "@/components/theme/theme-context";

/**
 * The brand row of the sidebar: the logo and the name of the company that owns the tenant (Settings → Branding),
 * and the product's own name until the tenant has chosen one. The mark is the logo, or the first letter of the name.
 */
export function SidebarBrand({ collapsed }: { collapsed: boolean }) {
  const { t } = useTranslation("common");
  const { resolved } = useTheme();
  const theme = useQuery({
    queryKey: TENANT_THEME_QUERY_KEY,
    queryFn: getTenantTheme,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const assets = theme.data?.brandAssets;
  const name = assets?.displayName?.trim() || PRODUCT_BRAND.name;
  const logo = (resolved === "dark" ? assets?.logoDarkUrl || assets?.logoUrl : assets?.logoUrl) || null;

  return (
    <div className={cn("flex min-w-0 items-center", collapsed ? "" : "gap-2.5")}>
      {logo ? (
        <img src={logo} alt="" className="size-8 shrink-0 rounded-lg object-contain" />
      ) : (
        <span
          aria-hidden
          className="brand-mark grid size-8 shrink-0 place-items-center rounded-lg font-display text-[12px] font-bold text-[var(--color-primary-foreground)]"
        >
          {name.charAt(0).toUpperCase()}
        </span>
      )}
      {!collapsed && (
        <div className="flex min-w-0 flex-col">
          <span
            title={name}
            className="truncate font-display text-[15px] font-bold leading-none tracking-tight text-[var(--color-foreground)]"
          >
            {name}
          </span>
          {PRODUCT_BRAND.caption && (
            <span className="mt-1 text-[11px] font-medium text-muted-foreground">{t("brand.dashboard")}</span>
          )}
        </div>
      )}
    </div>
  );
}
