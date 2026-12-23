import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { BottomNav } from "@/components/layout/bottom-nav";
import { ImpersonationBanner } from "@/components/layout/impersonation-banner";
import { ExpiryBanner } from "@/components/layout/expiry-banner";
import { AccessRequestsNotice } from "@/components/layout/access-requests-notice";
import { MobileNavProvider, MobileNavRoot } from "@/components/layout/mobile-nav";
import { ConnectionBar } from "@/components/install-app";
import { TenantLook } from "@/components/theme/tenant-look";
import { SseProvider } from "@/sse/sse-provider";
import { RealtimeProvider } from "@/realtime/realtime-provider";
import { UserInfoSync } from "@/realtime/user-info-sync";
import { CommandPaletteRoot } from "@/components/command-palette/command-palette";
import { InactivityGuard } from "@/components/auth/inactivity-guard";

// The dashboard's shell, laid out for a phone first: a top bar, the page, and the bar at the thumb. From 1024 px the menu
// stands at the side and the bottom bar is gone. What it adds to the dashboard's: BottomNav, ConnectionBar (no signal, a
// new version) and TenantLook (the firm's colour, font and corners).
export function AppShell() {
  const { t } = useTranslation("common");
  return (
    <SseProvider>
      <RealtimeProvider>
        <UserInfoSync />
        <TenantLook />
        <MobileNavProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-[var(--radius)] focus:bg-primary focus:px-4 focus:py-3 focus:text-base focus:font-semibold focus:text-primary-foreground"
          >
            {t("skipToContent")}
          </a>
          <div className="flex h-dvh flex-col overflow-clip bg-background text-foreground">
            <ImpersonationBanner />
            <ExpiryBanner />
            <AccessRequestsNotice />
            <div className="flex min-h-0 flex-1">
              <Sidebar />
              <div className="flex min-w-0 flex-1 flex-col">
                <Topbar />
                <ConnectionBar />
                <main id="main" tabIndex={-1} className="flex-1 overflow-y-auto overflow-x-clip px-4 pb-10 pt-5 focus:outline-none sm:px-6 lg:px-10 lg:pt-4">
                  <div className="mx-auto w-full max-w-7xl">
                    <Outlet />
                  </div>
                </main>
                <BottomNav />
              </div>
            </div>
          </div>
          <MobileNavRoot />
        </MobileNavProvider>
        {/* Inside the router, so useNavigate inside the palette resolves. */}
        <CommandPaletteRoot />
        <InactivityGuard />
      </RealtimeProvider>
    </SseProvider>
  );
}
