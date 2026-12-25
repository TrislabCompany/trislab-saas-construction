import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { IDENTITY_ROUTES, type IdentityRouteId } from "@trislabcompany/module-identity";
import { AppShell } from "@/components/layout/app-shell";
import { ProtectedRoute } from "@/auth/protected-route";
import { RouteGuard } from "@/auth/route-guard";
import type { RouteGate } from "@/auth/route-gate";
import { allItems, API_KEYS_GATE, BRANDING_GATE, navGate } from "@/components/layout/nav-data";
import { PageFrame } from "@/components/page-frame";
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
    return { default: mod[name] as T[K] extends ComponentType<infer P> ? ComponentType<P> : ComponentType };
  });
}

const LoginPage = lazyNamed(() => import("@/pages/login"), "LoginPage");
const ForgotPasswordPage = lazyNamed(() => import("@/pages/auth/forgot-password"), "ForgotPasswordPage");
const ResetPasswordPage = lazyNamed(() => import("@/pages/auth/reset-password"), "ResetPasswordPage");
const NotFoundPage = lazyNamed(() => import("@/pages/not-found"), "NotFoundPage");

// Every address is /<module>/<feature> (src/components/layout/nav-data.ts). A page loads the catalogs it reads: its own
// and the ones of the modules whose snapshots it shows.
const OverviewPage = lazyNamed(() => import("@/pages/overview"), "OverviewPage", ["overview", "schedule"]);
const PlannedPage = lazyNamed(() => import("@/pages/planned"), "PlannedPage");
const ModuleOverviewPage = lazyNamed(() => import("@/pages/module-overview"), "ModuleOverviewPage", ["overviews", "crm", "projects", "construction", "hrm", "assets", "finance", "schedule"]);
const OVERVIEWS = ["crm", "quotes", "construction", "schedule", "hrm", "assets", "finance"] as const;
// The setup of each module: rules and defaults only. Which pages a person sees follows their permissions.
const SetupPage = lazyNamed(() => import("@/pages/setup"), "SetupPage", ["setup"]);

// crm enquiries
const EnquiriesPage = lazyNamed(() => import("@/pages/crm/enquiries"), "EnquiriesPage", ["crm"]);
const EnquiryFormPage = lazyNamed(() => import("@/pages/crm/enquiry-form"), "EnquiryFormPage", ["crm"]);
const MeasurementsPage = lazyNamed(() => import("@/pages/construction/measurements"), "MeasurementsPage", ["construction"]);
const CashflowPage = lazyNamed(() => import("@/pages/finance/cashflow"), "CashflowPage", ["finance"]);
const TimesheetsPage = lazyNamed(() => import("@/pages/hrm/timesheets"), "TimesheetsPage", ["hrm"]);
const AnnouncementsPage = lazyNamed(() => import("@/pages/hrm/announcements"), "AnnouncementsPage", ["hrm"]);
const AnnouncementFormPage = lazyNamed(() => import("@/pages/hrm/announcements"), "AnnouncementFormPage", ["hrm"]);
const ChatPage = lazyNamed(() => import("@/pages/hrm/chat"), "ChatPage", ["chat", "hrm"]);

// crm contracts, construction tasks and the diary's cover sheet, schedule calendar, hrm leave, pay and forms
const ContractsPage = lazyNamed(() => import("@/pages/crm/contracts"), "ContractsPage", ["crm"]);
const ContractFormPage = lazyNamed(() => import("@/pages/crm/contracts"), "ContractFormPage", ["crm", "attach"]);
const TasksPage = lazyNamed(() => import("@/pages/construction/tasks"), "TasksPage", ["construction"]);
const TaskFormPage = lazyNamed(() => import("@/pages/construction/tasks"), "TaskFormPage", ["construction"]);
const IntroSheetPage = lazyNamed(() => import("@/pages/construction/intro-sheet"), "IntroSheetPage", ["diary", "procurement"]);
const CalendarPage = lazyNamed(() => import("@/pages/schedule/calendar"), "CalendarPage", ["schedule"]);
const ClosureFormPage = lazyNamed(() => import("@/pages/schedule/calendar"), "ClosureFormPage", ["schedule"]);
const LeavePage = lazyNamed(() => import("@/pages/hrm/leave"), "LeavePage", ["hrm"]);
const LeaveFormPage = lazyNamed(() => import("@/pages/hrm/leave"), "LeaveFormPage", ["hrm"]);
const PayrollPage = lazyNamed(() => import("@/pages/hrm/payroll"), "PayrollPage", ["hrm"]);
const FormsPage = lazyNamed(() => import("@/pages/hrm/forms"), "FormsPage", ["hrm"]);
const FilledFormPage = lazyNamed(() => import("@/pages/hrm/forms"), "FilledFormPage", ["hrm"]);

// crm
const CustomersPage = lazyNamed(() => import("@/pages/crm/customers"), "CustomersPage", ["crm"]);
const CustomerPage = lazyNamed(() => import("@/pages/crm/customer"), "CustomerPage", ["crm", "construction", "projects", "finance"]);
const CustomerFormPage = lazyNamed(() => import("@/pages/crm/customer-form"), "CustomerFormPage", ["crm"]);

// quotes
const ProjectsPage = lazyNamed(() => import("@/pages/projects"), "ProjectsPage", ["projects"]);
const NewProjectPage = lazyNamed(() => import("@/pages/quotes/new-project"), "NewProjectPage", ["projects"]);
const ProjectPage = lazyNamed(() => import("@/pages/project"), "ProjectPage", ["projects", "construction", "attach", "chat"]);
const AddFilePage = lazyNamed(() => import("@/pages/quotes/add-file"), "AddFilePage", ["projects"]);
const ReviewPage = lazyNamed(() => import("@/pages/review"), "ReviewPage", ["review"]);
const QuotePage = lazyNamed(() => import("@/pages/quote"), "QuotePage", ["quote", "projects"]);
const PricesPage = lazyNamed(() => import("@/pages/prices"), "PricesPage", ["prices"]);
const PriceFormPage = lazyNamed(() => import("@/pages/quotes/price-form"), "PriceFormPage", ["prices"]);

// construction
const SitesPage = lazyNamed(() => import("@/pages/construction/sites"), "SitesPage", ["construction"]);
const SiteFormPage = lazyNamed(() => import("@/pages/construction/site-form"), "SiteFormPage", ["construction"]);
const SitePage = lazyNamed(() => import("@/pages/construction/site"), "SitePage", ["construction", "diary", "attach", "chat", "procurement"]);
const DiaryPage = lazyNamed(() => import("@/pages/construction/diary"), "DiaryPage", ["diary"]);
const DiaryFormPage = lazyNamed(() => import("@/pages/construction/diary-form"), "DiaryFormPage", ["diary", "attach"]);
const DeliveriesPage = lazyNamed(() => import("@/pages/construction/deliveries"), "DeliveriesPage", ["construction"]);
const DeliveryFormPage = lazyNamed(() => import("@/pages/construction/delivery-form"), "DeliveryFormPage", ["construction"]);
const ExtrasPage = lazyNamed(() => import("@/pages/construction/extras"), "ExtrasPage", ["extras", "construction"]);
const ExtraFormPage = lazyNamed(() => import("@/pages/construction/extras"), "ExtraFormPage", ["extras", "construction"]);
const ExtraPage = lazyNamed(() => import("@/pages/construction/extras"), "ExtraPage", ["extras", "construction"]);
const DefectsPage = lazyNamed(() => import("@/pages/construction/defects"), "DefectsPage", ["construction"]);
const SiteFilesPage = lazyNamed(() => import("@/pages/construction/site-files"), "SiteFilesPage", ["construction", "attach"]);
const OrdersPage = lazyNamed(() => import("@/pages/construction/orders"), "OrdersPage", ["procurement", "construction"]);
const OrderFormPage = lazyNamed(() => import("@/pages/construction/orders"), "OrderFormPage", ["procurement", "construction", "attach"]);
const TripsPage = lazyNamed(() => import("@/pages/construction/trips"), "TripsPage", ["procurement", "construction"]);
const TripFormPage = lazyNamed(() => import("@/pages/construction/trips"), "TripFormPage", ["procurement", "construction"]);
const MerchantsPage = lazyNamed(() => import("@/pages/crm/merchants"), "MerchantsPage", ["procurement", "construction"]);
const MerchantFormPage = lazyNamed(() => import("@/pages/crm/merchants"), "MerchantFormPage", ["procurement", "construction", "attach", "chat"]);
const EngineersPage = lazyNamed(() => import("@/pages/construction/engineers"), "EngineersPage", ["procurement", "construction"]);
const DefectFormPage = lazyNamed(() => import("@/pages/construction/defect-form"), "DefectFormPage", ["construction"]);

// schedule
const PlannerPage = lazyNamed(() => import("@/pages/schedule/planner"), "PlannerPage", ["schedule", "construction"]);
const StepFormPage = lazyNamed(() => import("@/pages/schedule/step-form"), "StepFormPage", ["schedule"]);

// hrm
const PeoplePage = lazyNamed(() => import("@/pages/hrm/people"), "PeoplePage", ["hrm"]);
const PersonPage = lazyNamed(() => import("@/pages/hrm/person"), "PersonPage", ["hrm", "attach", "construction"]);
const PersonFormPage = lazyNamed(() => import("@/pages/hrm/person-form"), "PersonFormPage", ["hrm"]);
const HoursPage = lazyNamed(() => import("@/pages/hrm/hours"), "HoursPage", ["hours"]);

// assets
const AssetsPage = lazyNamed(() => import("@/pages/assets/assets"), "AssetsPage", ["assets"]);
const AssetFormPage = lazyNamed(() => import("@/pages/assets/asset-form"), "AssetFormPage", ["assets", "attach"]);

// finance
const InvoicesPage = lazyNamed(() => import("@/pages/finance/invoices"), "InvoicesPage", ["finance"]);
const InvoiceFormPage = lazyNamed(() => import("@/pages/finance/invoice-form"), "InvoiceFormPage", ["finance"]);
const InvoicePage = lazyNamed(() => import("@/pages/finance/invoice"), "InvoicePage", ["finance"]);
const BalanceSheetPage = lazyNamed(() => import("@/pages/finance/balance-sheet"), "BalanceSheetPage", ["finance"]);

const KIND_ROUTES = [
  { slug: "employees", kind: "employee" },
  { slug: "subcontractors", kind: "subcontractor" },
  { slug: "students", kind: "student" },
] as const;

const SettingsLayout = lazyNamed(() => import("@/pages/settings/settings-layout"), "SettingsLayout", ["settings"]);
const ProfileSettings = lazyNamed(() => import("@/pages/settings/profile"), "ProfileSettings", ["settings", "files"]);
const SecuritySettings = identityPage("security");
// The people and groups pages are module-identity's own, behind the menu's gates (nav-data.ts, section "business"). The
// roles pages are the product's own: a role is chosen from the tree of permissions (module, feature, component, read or
// write), which module-identity's flat list cannot show. The event log and the data-protection page are the product's too.
const UsersPage = identityPage("users");
const UserDetailPage = identityPage("user");
const GroupsPage = identityPage("groups");
const GroupDetailPage = identityPage("group");
const RolesPage = lazyNamed(() => import("@/pages/access/roles"), "RolesPage", ["access"]);
const RoleFormPage = lazyNamed(() => import("@/pages/access/roles"), "RoleFormPage", ["access"]);
const RoleDetailPage = lazyNamed(() => import("@/pages/access/roles"), "RoleDetailPage", ["access"]);
const ExternalPage = lazyNamed(() => import("@/pages/business/external"), "ExternalPage", ["access"]);
const ExternalFormPage = lazyNamed(() => import("@/pages/business/external"), "ExternalFormPage", ["access"]);
const AuditPage = lazyNamed(() => import("@/pages/business/audit"), "AuditPage", ["access"]);
const GdprPage = lazyNamed(() => import("@/pages/business/gdpr"), "GdprPage", ["access"]);
const AppearanceSettings = lazyNamed(() => import("@/pages/settings/appearance"), "AppearanceSettings", ["settings"]);
const NotificationsSettings = lazyNamed(() => import("@/pages/settings/notifications"), "NotificationsSettings", ["settings", "prefs"]);
const BrandingSettings = lazyNamed(() => import("@/pages/settings/branding"), "BrandingSettings", ["settings", "files", "look"]);
const ApiKeysSettings = lazyNamed(() => import("@/pages/settings/api-keys"), "ApiKeysSettings", ["settings"]);

function withSuspense(node: React.ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{node}</Suspense>;
}

function guarded(gate: RouteGate, node: React.ReactNode) {
  return (
    <RouteGuard {...gate}>
      <PageFrame>{withSuspense(node)}</PageFrame>
    </RouteGuard>
  );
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
          { index: true, element: <Navigate to="/overview" replace /> },
          { path: "overview", element: guarded(navGate("/overview"), <OverviewPage />) },

          ...OVERVIEWS.map((module) => ({ path: `${module}/overview`, element: guarded(navGate(`/${module}/overview`), <ModuleOverviewPage module={module} />) })),
          ...OVERVIEWS.map((module) => ({ path: `${module}/settings`, element: guarded(navGate(`/${module}/settings`), <SetupPage module={module} />) })),
          { path: "crm/contracts", element: guarded(navGate("/crm/contracts"), <ContractsPage />) },
          { path: "crm/contracts/new", element: guarded(navGate("/crm/contracts"), <ContractFormPage />) },
          { path: "crm/contracts/:contractId", element: guarded(navGate("/crm/contracts"), <ContractFormPage />) },
          { path: "construction/tasks", element: guarded(navGate("/construction/tasks"), <TasksPage />) },
          { path: "construction/tasks/new", element: guarded(navGate("/construction/tasks"), <TaskFormPage />) },
          { path: "construction/tasks/:taskId", element: guarded(navGate("/construction/tasks"), <TaskFormPage />) },
          { path: "construction/diary/intro", element: guarded(navGate("/construction/diary"), <IntroSheetPage />) },
          { path: "schedule/calendar", element: guarded(navGate("/schedule/calendar"), <CalendarPage />) },
          { path: "schedule/calendar/new", element: guarded(navGate("/schedule/calendar"), <ClosureFormPage />) },
          { path: "hrm/leave", element: guarded(navGate("/hrm/leave"), <LeavePage />) },
          { path: "hrm/leave/new", element: guarded(navGate("/hrm/leave"), <LeaveFormPage />) },
          { path: "hrm/payroll", element: guarded(navGate("/hrm/payroll"), <PayrollPage />) },
          { path: "hrm/forms", element: guarded(navGate("/hrm/forms"), <FormsPage />) },
          { path: "hrm/forms/new", element: guarded(navGate("/hrm/forms"), <FilledFormPage />) },
          { path: "hrm/forms/:formId", element: guarded(navGate("/hrm/forms"), <FilledFormPage />) },
          { path: "crm/enquiries", element: guarded(navGate("/crm/enquiries"), <EnquiriesPage />) },
          { path: "crm/enquiries/new", element: guarded(navGate("/crm/enquiries"), <EnquiryFormPage />) },
          { path: "crm/enquiries/:enquiryId", element: guarded(navGate("/crm/enquiries"), <EnquiryFormPage />) },
          { path: "construction/measurements", element: guarded(navGate("/construction/measurements"), <MeasurementsPage />) },
          { path: "finance/cashflow", element: guarded(navGate("/finance/cashflow"), <CashflowPage />) },
          { path: "hrm/timesheets", element: guarded(navGate("/hrm/timesheets"), <TimesheetsPage />) },
          { path: "hrm/announcements", element: guarded(navGate("/hrm/announcements"), <AnnouncementsPage />) },
          { path: "hrm/announcements/new", element: guarded(navGate("/hrm/announcements"), <AnnouncementFormPage />) },
          { path: "hrm/chat", element: guarded(navGate("/hrm/chat"), <ChatPage />) },

          { path: "crm/customers", element: guarded(navGate("/crm/customers"), <CustomersPage />) },
          { path: "crm/customers/new", element: guarded(navGate("/crm/customers"), <CustomerFormPage />) },
          { path: "crm/customers/:customerId", element: guarded(navGate("/crm/customers"), <CustomerPage />) },
          { path: "crm/customers/:customerId/edit", element: guarded(navGate("/crm/customers"), <CustomerFormPage />) },

          { path: "quotes/projects", element: guarded(navGate("/quotes/projects"), <ProjectsPage />) },
          { path: "quotes/projects/new", element: guarded(navGate("/quotes/projects"), <NewProjectPage />) },
          { path: "quotes/projects/:projectId", element: guarded(navGate("/quotes/projects"), <ProjectPage />) },
          { path: "quotes/projects/:projectId/files/new", element: guarded(navGate("/quotes/projects"), <AddFilePage />) },
          { path: "quotes/projects/:projectId/review", element: guarded(navGate("/quotes/projects"), <ReviewPage />) },
          { path: "quotes/projects/:projectId/quote", element: guarded(navGate("/quotes/projects"), <QuotePage />) },
          { path: "quotes/prices", element: guarded(navGate("/quotes/prices"), <PricesPage />) },
          { path: "quotes/prices/new", element: guarded(navGate("/quotes/prices"), <PriceFormPage />) },
          { path: "quotes/prices/:priceId", element: guarded(navGate("/quotes/prices"), <PriceFormPage />) },

          { path: "construction/sites", element: guarded(navGate("/construction/sites"), <SitesPage />) },
          { path: "construction/sites/new", element: guarded(navGate("/construction/sites"), <SiteFormPage />) },
          { path: "construction/sites/:siteId", element: guarded(navGate("/construction/sites"), <SitePage />) },
          { path: "construction/sites/:siteId/edit", element: guarded(navGate("/construction/sites"), <SiteFormPage />) },
          { path: "construction/sites/:siteId/files", element: guarded(navGate("/construction/sites"), <SiteFilesPage />) },
          { path: "construction/orders", element: guarded(navGate("/construction/orders"), <OrdersPage />) },
          { path: "construction/orders/new", element: guarded(navGate("/construction/orders"), <OrderFormPage />) },
          { path: "construction/orders/:orderId", element: guarded(navGate("/construction/orders"), <OrderFormPage />) },
          { path: "construction/trips", element: guarded(navGate("/construction/trips"), <TripsPage />) },
          { path: "construction/trips/new", element: guarded(navGate("/construction/trips"), <TripFormPage />) },
          { path: "construction/trips/:tripId", element: guarded(navGate("/construction/trips"), <TripFormPage />) },
          { path: "construction/extras", element: guarded(navGate("/construction/extras"), <ExtrasPage />) },
          { path: "construction/extras/new", element: guarded(navGate("/construction/extras"), <ExtraFormPage />) },
          { path: "construction/extras/:extraId", element: guarded(navGate("/construction/extras"), <ExtraPage />) },
          { path: "construction/extras/:extraId/edit", element: guarded(navGate("/construction/extras"), <ExtraFormPage />) },
          { path: "crm/merchants", element: guarded(navGate("/crm/merchants"), <MerchantsPage />) },
          { path: "crm/merchants/new", element: guarded(navGate("/crm/merchants"), <MerchantFormPage />) },
          { path: "crm/merchants/:merchantId", element: guarded(navGate("/crm/merchants"), <MerchantFormPage />) },
          { path: "construction/engineers", element: guarded(navGate("/construction/engineers"), <EngineersPage />) },
          { path: "construction/diary", element: guarded(navGate("/construction/diary"), <DiaryPage />) },
          { path: "construction/diary/new", element: guarded(navGate("/construction/diary"), <DiaryFormPage />) },
          { path: "construction/diary/:entryId/edit", element: guarded(navGate("/construction/diary"), <DiaryFormPage />) },
          { path: "construction/deliveries", element: guarded(navGate("/construction/deliveries"), <DeliveriesPage />) },
          { path: "construction/deliveries/new", element: guarded(navGate("/construction/deliveries"), <DeliveryFormPage />) },
          { path: "construction/deliveries/:deliveryId", element: guarded(navGate("/construction/deliveries"), <DeliveryFormPage />) },
          { path: "construction/defects", element: guarded(navGate("/construction/defects"), <DefectsPage />) },
          { path: "construction/defects/new", element: guarded(navGate("/construction/defects"), <DefectFormPage />) },
          { path: "construction/defects/:defectId", element: guarded(navGate("/construction/defects"), <DefectFormPage />) },

          { path: "schedule/planner", element: guarded(navGate("/schedule/planner"), <PlannerPage />) },
          { path: "schedule/planner/new", element: guarded(navGate("/schedule/planner"), <StepFormPage />) },
          { path: "schedule/planner/:stepId", element: guarded(navGate("/schedule/planner"), <StepFormPage />) },

          ...KIND_ROUTES.flatMap(({ slug, kind }) => [
            { path: `hrm/${slug}`, element: guarded(navGate(`/hrm/${slug}`), <PeoplePage kind={kind} />) },
            { path: `hrm/${slug}/new`, element: guarded(navGate(`/hrm/${slug}`), <PersonFormPage kind={kind} />) },
            { path: `hrm/${slug}/:workerId`, element: guarded(navGate(`/hrm/${slug}`), <PersonPage />) },
            { path: `hrm/${slug}/:workerId/edit`, element: guarded(navGate(`/hrm/${slug}`), <PersonFormPage kind={kind} />) },
          ]),
          { path: "hrm/hours", element: guarded(navGate("/hrm/hours"), <HoursPage />) },

          { path: "assets/fleet", element: guarded(navGate("/assets/fleet"), <AssetsPage group="fleet" />) },
          { path: "assets/fleet/new", element: guarded(navGate("/assets/fleet"), <AssetFormPage group="fleet" />) },
          { path: "assets/fleet/:assetId", element: guarded(navGate("/assets/fleet"), <AssetFormPage group="fleet" />) },
          { path: "assets/tools", element: guarded(navGate("/assets/tools"), <AssetsPage group="tools" />) },
          { path: "assets/tools/new", element: guarded(navGate("/assets/tools"), <AssetFormPage group="tools" />) },
          { path: "assets/tools/:assetId", element: guarded(navGate("/assets/tools"), <AssetFormPage group="tools" />) },

          { path: "finance/invoices", element: guarded(navGate("/finance/invoices"), <InvoicesPage />) },
          { path: "finance/invoices/new", element: guarded(navGate("/finance/invoices"), <InvoiceFormPage />) },
          { path: "finance/invoices/:invoiceId", element: guarded(navGate("/finance/invoices"), <InvoicePage />) },
          { path: "finance/balance-sheet", element: guarded(navGate("/finance/balance-sheet"), <BalanceSheetPage />) },

          // Every planned place of the menu: one page that says it is not built yet and what it will do.
          ...allItems.filter((item) => item.planned).map((item) => ({ path: item.to.slice(1), element: guarded(navGate(item.to), <PlannedPage />) })),
          { path: "identity/security", element: <Navigate to="/settings/security" replace /> },
          { path: "identity", element: <Navigate to="/identity/users" replace /> },
          { path: "identity/users", element: guarded(navGate("/identity/users"), <UsersPage />) },
          { path: "identity/users/:userId", element: guarded(navGate("/identity/users"), <UserDetailPage />) },
          { path: "identity/groups", element: guarded(navGate("/identity/groups"), <GroupsPage />) },
          { path: "identity/groups/:groupId", element: guarded(navGate("/identity/groups"), <GroupDetailPage />) },
          { path: "identity/roles", element: guarded(navGate("/identity/roles"), <RolesPage />) },
          { path: "identity/roles/new", element: guarded(navGate("/identity/roles"), <RoleFormPage />) },
          { path: "identity/roles/:roleId", element: guarded(navGate("/identity/roles"), <RoleDetailPage />) },
          { path: "business", element: <Navigate to="/business/audit" replace /> },
          { path: "business/external", element: guarded(navGate("/business/external"), <ExternalPage />) },
          { path: "business/external/new", element: guarded(navGate("/business/external"), <ExternalFormPage />) },
          { path: "business/external/:personId", element: guarded(navGate("/business/external"), <ExternalFormPage />) },
          { path: "business/audit", element: guarded(navGate("/business/audit"), <AuditPage />) },
          { path: "business/gdpr", element: guarded(navGate("/business/gdpr"), <GdprPage />) },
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
