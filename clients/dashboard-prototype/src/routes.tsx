import { Suspense, lazy, type ComponentType } from "react";
import { Navigate, createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { loadNamespaces, type LazyNamespace } from "@/i18n";

// A page is a named export, loaded with its translation namespaces in parallel, so it never renders before its text is
// there (the same helper as clients/dashboard).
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

const ProjectsPage = lazyNamed(() => import("@/pages/projects"), "ProjectsPage", ["projects"]);
const ProjectPage = lazyNamed(() => import("@/pages/project"), "ProjectPage", ["projects"]);
const ReviewPage = lazyNamed(() => import("@/pages/review"), "ReviewPage", ["review"]);
const NotDrawnPage = lazyNamed(() => import("@/pages/not-drawn"), "NotDrawnPage");
const NotFoundPage = lazyNamed(() => import("@/pages/not-found"), "NotFoundPage");

const page = (element: React.ReactNode) => <Suspense fallback={null}>{element}</Suspense>;

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/projects" replace /> },
      { path: "projects", element: page(<ProjectsPage />) },
      { path: "projects/:projectId", element: page(<ProjectPage />) },
      { path: "projects/:projectId/review", element: page(<ReviewPage />) },
      { path: "price-list", element: page(<NotDrawnPage />) },
      { path: "hours", element: page(<NotDrawnPage />) },
      { path: "diary", element: page(<NotDrawnPage />) },
      { path: "settings", element: page(<NotDrawnPage />) },
      { path: "*", element: page(<NotFoundPage />) },
    ],
  },
]);
