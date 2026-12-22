import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { IDENTITY_ROUTES, type IdentityRouteId } from "@trislabcompany/module-identity";
import { AppShell } from "@/components/layout/app-shell";
import { ProtectedRoute } from "@/auth/protected-route";
import { RouteGuard } from "@/auth/route-guard";
import type { RouteGate } from "@/auth/route-gate";
import { allItems, API_KEYS_GATE, BRANDING_GATE, navGate } from "@/components/layout/nav-data";
import { RouteError } from "@/components/route-error";
import { RouteFallback } from "@/components/route-fallback";
import { loadNamespaces, type LazyNamespace } from "@/i18n";

// The dashboard's routes (clients/dashboard/src/routes.tsx), with the pages of Construction in place of its
// operations pages: the sign-in, the shell, the guards, the settings and the account pages are the dashboard's own.

function identityPage(id: IdentityRouteId) {
  const route = IDENTITY_ROUTES.find((r) => r.id === id);
  if (!route) throw new Error(`module-identity has no page ${id}`);
  return lazy(async () => {
    const [page] = await Promise.all([route.load(), loadNamespaces([...route.namespaces])]);
    return page;
  });
}

function lazyNamed<T extends Record<string, unknown>, K extends keyof T>(
  importer: () => Promise<T>,
  name: K,
  namespaces: readonly LazyNamespace[] = [],
) {
  return lazy(async () => {
    const [mod] = await Promise.all([importer(), loadNamespaces(namespaces)]);
    return { default: mod[name] as ComponentType<unknown> };
  });
}

const LoginPage = lazyNamed(() => import("@/pages/login"), "LoginPage");
const ForgotPasswordPage = lazyNamed(() => import("@/pages/auth/forgot-password"), "ForgotPasswordPage");
const ResetPasswordPage = lazyNamed(() => import("@/pages/auth/reset-password"), "ResetPasswordPage");
const NotFoundPage = lazyNamed(() => import("@/pages/not-found"), "NotFoundPage");

const ProjectsPage = lazyNamed(() => import("@/pages/projects"), "ProjectsPage", ["projects"]);
const ProjectPage = lazyNamed(() => import("@/pages/project"), "ProjectPage", ["projects"]);
const ReviewPage = lazyNamed(() => import("@/pages/review"), "ReviewPage", ["review"]);
const QuotePage = lazyNamed(() => import("@/pages/quote"), "QuotePage", ["quote"]);
const PricesPage = lazyNamed(() => import("@/pages/prices"), "PricesPage", ["prices"]);
const HoursPage = lazyNamed(() => import("@/pages/hours"), "HoursPage", ["hours"]);
const DiaryPage = lazyNamed(() => import("@/pages/diary"), "DiaryPage", ["diary"]);
const PlannedPage = lazyNamed(() => import("@/pages/planned"), "PlannedPage");

const SettingsLayout = lazyNamed(() => import("@/pages/settings/settings-layout"), "SettingsLayout", ["settings"]);
const ProfileSettings = lazyNamed(() => import("@/pages/settings/profile"), "ProfileSettings", ["settings", "files"]);
const SecuritySettings = identityPage("security");
const AppearanceSettings = lazyNamed(() => import("@/pages/settings/appearance"), "AppearanceSettings", ["settings"]);
const NotificationsSettings = lazyNamed(() => import("@/pages/settings/notifications"), "NotificationsSettings", ["settings", "prefs"]);
const BrandingSettings = lazyNamed(() => import("@/pages/settings/branding"), "BrandingSettings", ["settings", "files"]);
const ApiKeysSettings = lazyNamed(() => import("@/pages/settings/api-keys"), "ApiKeysSettings", ["settings"]);

function withSuspense(node: React.ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{node}</Suspense>;
}

function guarded(gate: RouteGate, node: React.ReactNode) {
  return <RouteGuard {...gate}>{withSuspense(node)}</RouteGuard>;
}

export const router = createBrowserRouter([
  { path: "/login", element: withSuspense(<LoginPage />), errorElement: <RouteError /> },
  { path: "/forgot-password", element: withSuspense(<ForgotPasswordPage />), errorElement: <RouteError /> },
  { path: "/reset-password", element: withSuspense(<ResetPasswordPage />), errorElement: <RouteError /> },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppShell />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="/projects" replace /> },
          { path: "projects", element: guarded(navGate("/projects"), <ProjectsPage />) },
          { path: "projects/:projectId", element: guarded(navGate("/projects"), <ProjectPage />) },
          { path: "projects/:projectId/review", element: guarded(navGate("/projects"), <ReviewPage />) },
          { path: "projects/:projectId/quote", element: guarded(navGate("/projects"), <QuotePage />) },
          { path: "prices", element: guarded(navGate("/prices"), <PricesPage />) },
          { path: "hours", element: guarded(navGate("/hours"), <HoursPage />) },
          { path: "diary", element: guarded(navGate("/diary"), <DiaryPage />) },
          // Every planned place of the menu: one page that says it is not built yet and what it will do.
          ...allItems.filter((item) => item.planned).map((item) => ({ path: item.to.slice(1), element: guarded(navGate(item.to), <PlannedPage />) })),
          { path: "identity/security", element: <Navigate to="/settings/security" replace /> },
          {
            path: "settings",
            element: withSuspense(<SettingsLayout />),
            children: [
              { index: true, element: <Navigate to="profile" replace /> },
              { path: "profile", element: withSuspense(<ProfileSettings />) },
              { path: "security", element: withSuspense(<SecuritySettings />) },
              { path: "appearance", element: withSuspense(<AppearanceSettings />) },
              { path: "branding", element: guarded(BRANDING_GATE, <BrandingSettings />) },
              { path: "notifications", element: withSuspense(<NotificationsSettings />) },
              { path: "api-keys", element: guarded(API_KEYS_GATE, <ApiKeysSettings />) },
            ],
          },
        ],
      },
    ],
  },
  { path: "*", element: withSuspense(<NotFoundPage />) },
]);
