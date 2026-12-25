import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getTenantTheme, TENANT_THEME_QUERY_KEY } from "@/api/tenants";
import { useTheme } from "@/components/theme/theme-context";
import { applyTenantTheme } from "@/lib/tenant-theme";
import { useReading } from "@/lib/reading";

/** Follows the firm's saved theme and puts it on the page, and keeps the phone's status bar in the colour of the page. */
export function TenantLook() {
  const { data } = useQuery({ queryKey: TENANT_THEME_QUERY_KEY, queryFn: getTenantTheme, staleTime: 5 * 60_000, retry: false });
  const { resolved } = useTheme();
  const reading = useReading();
  useEffect(() => applyTenantTheme(data), [data]);
  // Signed out, the sign-in page is the product's again, not the last firm's.
  useEffect(() => () => applyTenantTheme(undefined), []);
  useEffect(() => {
    const background = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", background);
  }, [data, resolved, reading]);
  return null;
}
